begin;

-- No legacy beta flag or survey grants paid access. Only the trusted billing
-- integration can write verified, paid entitlements. Existing records stay intact.
create table if not exists public.billing_entitlements (
 user_id uuid primary key references auth.users(id),
 plan_code text not null check(plan_code in ('cocina','plus')),
 status text not null default 'pending' check(status in ('pending','active','past_due','canceled')),
 period_start timestamptz not null,
 paid_through timestamptz not null,
 credits_limit integer not null check(credits_limit between 0 and 10000),
 credits_used integer not null default 0 check(credits_used>=0),
 provider_reference text not null unique,
 last_paid_event text not null unique,
 amount_paid_cents integer not null check(amount_paid_cents>0),
 currency text not null default 'eur' check(currency='eur'),
 updated_at timestamptz not null default now(),
 check(paid_through>period_start)
);
alter table public.billing_entitlements enable row level security;
revoke all on public.billing_entitlements from public,anon,authenticated;
grant select on public.billing_entitlements to authenticated;
grant all on public.billing_entitlements to service_role;
drop policy if exists "Read own paid entitlement" on public.billing_entitlements;
create policy "Read own paid entitlement" on public.billing_entitlements for select to authenticated using((select auth.uid())=user_id);

create table if not exists public.ai_request_ledger (
 request_id uuid primary key,
 user_id uuid not null references auth.users(id),
 operation text not null,
 credits integer not null check(credits>0),
 period_start timestamptz not null,
 status text not null default 'reserved' check(status in ('reserved','succeeded','failed')),
 created_at timestamptz not null default now(),
 completed_at timestamptz
);
create index if not exists ai_ledger_user_time on public.ai_request_ledger(user_id,created_at desc);
alter table public.ai_request_ledger enable row level security;
revoke all on public.ai_request_ledger from public,anon,authenticated;
grant all on public.ai_request_ledger to service_role;

create or replace function public.get_access_status() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object(
  'paid',coalesce(e.status='active' and e.period_start<=now() and e.paid_through>now() and e.amount_paid_cents>0,false),
  'plan',coalesce(e.plan_code,'free'),
  'paidThrough',e.paid_through,
  'creditsRemaining',case when e.status='active' and e.period_start<=now() and e.paid_through>now() then greatest(0,e.credits_limit-e.credits_used) else 0 end,
  'trialEndsAt',p.beta_expires_at,
  'billingEnabled',false)
 from (select auth.uid() as uid) u left join public.user_profiles p on p.user_id=u.uid left join public.billing_entitlements e on e.user_id=u.uid where u.uid is not null;
$$;
revoke all on function public.get_access_status() from public,anon;
grant execute on function public.get_access_status() to authenticated;

-- Trusted edge guard only. User identity must have been verified with Auth.
create or replace function public.reserve_paid_ai(p_user uuid,p_request uuid,p_operation text) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.billing_entitlements; cost integer; attempts integer;
begin
 cost:=case p_operation when 'suggest' then 1 when 'generate' then 3 when 'revise' then 3 when 'recommend' then 3 when 'search' then 3 when 'image' then 5 when 'transcribe' then 1 when 'evaluate-dish' then 3 else null end;
 if cost is null then return jsonb_build_object('allowed',false,'reason','UNKNOWN_OPERATION'); end if;
 select * into e from public.billing_entitlements where user_id=p_user for update;
 if not found or e.status<>'active' or e.period_start>now() or e.paid_through<=now() or e.amount_paid_cents<=0 then
  return jsonb_build_object('allowed',false,'reason','PAYMENT_REQUIRED');
 end if;
 if exists(select 1 from public.ai_request_ledger where request_id=p_request) then return jsonb_build_object('allowed',false,'reason','DUPLICATE_REQUEST'); end if;
 select count(*) into attempts from public.ai_request_ledger where user_id=p_user and created_at>now()-interval '1 minute';
 if attempts>=12 then return jsonb_build_object('allowed',false,'reason','RATE_LIMITED'); end if;
 if e.credits_used+cost>e.credits_limit then return jsonb_build_object('allowed',false,'reason','CREDITS_EXHAUSTED'); end if;
 insert into public.ai_request_ledger(request_id,user_id,operation,credits,period_start) values(p_request,p_user,p_operation,cost,e.period_start);
 update public.billing_entitlements set credits_used=credits_used+cost,updated_at=now() where user_id=p_user;
 return jsonb_build_object('allowed',true,'credits',cost,'remaining',e.credits_limit-e.credits_used-cost);
end; $$;
revoke all on function public.reserve_paid_ai(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.reserve_paid_ai(uuid,uuid,text) to service_role;

create or replace function public.finish_paid_ai(p_request uuid,p_success boolean) returns void language plpgsql security definer set search_path='' as $$
declare r public.ai_request_ledger;
begin
 select * into r from public.ai_request_ledger where request_id=p_request for update;
 if not found or r.status<>'reserved' then return; end if;
 update public.ai_request_ledger set status=case when p_success then 'succeeded' else 'failed' end,completed_at=now() where request_id=p_request;
 if not p_success then update public.billing_entitlements set credits_used=greatest(0,credits_used-r.credits),updated_at=now() where user_id=r.user_id and period_start=r.period_start; end if;
end; $$;
revoke all on function public.finish_paid_ai(uuid,boolean) from public,anon,authenticated;
grant execute on function public.finish_paid_ai(uuid,boolean) to service_role;

-- Disable legacy client-side quota as an authorization mechanism.
create or replace function public.consume_beta_generation() returns table(allowed boolean,used_count integer,limit_count integer,beta_expires_at timestamptz,reason text) language sql security invoker set search_path='' as $$
 select false,0,0,null::timestamptz,'PAYMENT_REQUIRED'::text;
$$;

create table if not exists public.survey_receipts (
 user_id uuid primary key references auth.users(id),
 feedback_id uuid not null references public.beta_feedback(id),
 created_at timestamptz not null default now()
);
alter table public.survey_receipts enable row level security;
revoke all on public.survey_receipts from public,anon,authenticated;
grant all on public.survey_receipts to service_role;
insert into public.survey_receipts(user_id,feedback_id) select distinct on(user_id) user_id,id from public.beta_feedback order by user_id,submitted_at on conflict do nothing;
create or replace function public.submit_beta_feedback(p_answers jsonb) returns table(beta_expires_at timestamptz,ai_generation_limit integer,ai_generation_count integer) language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); profile public.user_profiles; fid uuid;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>20000 or not (p_answers ?& array['rating','favorite','ease','device','wouldUse','wouldPay','planModel']) or (p_answers->>'rating') not in ('1','2','3','4','5') or exists(select 1 from unnest(array['favorite','ease','device','wouldUse','wouldPay','planModel']) k where length(trim(coalesce(p_answers->>k,'')))=0) then raise exception 'invalid_feedback'; end if;
 select * into profile from public.ensure_user_profile('','dachshund');
 perform 1 from public.user_profiles where user_id=uid for update;
 if not exists(select 1 from public.survey_receipts where user_id=uid) then
  insert into public.beta_feedback(user_id,answers) values(uid,p_answers) returning id into fid;
  insert into public.survey_receipts(user_id,feedback_id) values(uid,fid);
  update public.user_profiles set survey_completed_at=now(),updated_at=now() where user_id=uid;
 end if;
 return query select p.beta_expires_at,p.ai_generation_limit,p.ai_generation_count from public.user_profiles p where p.user_id=uid;
end; $$;
revoke all on function public.submit_beta_feedback(jsonb) from public,anon;
grant execute on function public.submit_beta_feedback(jsonb) to authenticated;

alter table public.user_states add column if not exists revision bigint not null default 1;
revoke all on public.user_states from public,anon,authenticated;
grant select on public.user_states to authenticated;
-- RLS does not restrict TRUNCATE. Remove default broad grants everywhere.
revoke truncate,references,trigger on public.user_profiles,public.beta_feedback from public,anon,authenticated;
create or replace function public.save_user_state(p_state jsonb,p_revision bigint) returns bigint language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result bigint;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if p_state is null or p_revision is null or p_revision<0 or jsonb_typeof(p_state)<>'object' or octet_length(p_state::text)>2000000 then raise exception 'invalid_state'; end if;
 p_state:=p_state #- '{settings,loginPassword}';
 if p_revision=0 then
  insert into public.user_states(user_id,state,revision) values(uid,p_state,1) on conflict do nothing returning revision into result;
 else
  update public.user_states set state=p_state,revision=revision+1,updated_at=now() where user_id=uid and revision=p_revision returning revision into result;
 end if;
 if result is null then raise exception 'STATE_CONFLICT' using errcode='40001'; end if;
 return result;
end; $$;
revoke all on function public.save_user_state(jsonb,bigint) from public,anon;
grant execute on function public.save_user_state(jsonb,bigint) to authenticated;
notify pgrst,'reload schema';
commit;
