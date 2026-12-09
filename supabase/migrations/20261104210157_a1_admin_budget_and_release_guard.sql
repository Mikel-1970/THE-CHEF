begin;

alter table public.ai_request_ledger add column access_kind text not null default 'subscription' check(access_kind in('subscription','admin_budget'));

-- The owner's existing testing access is an explicit budget, never a paid sale.
create table public.ai_admin_budgets (
 user_id uuid primary key references auth.users(id),
 daily_credits integer not null check(daily_credits between 1 and 10000),
 monthly_credits integer not null check(monthly_credits between 1 and 100000),
 enabled boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.ai_admin_budgets enable row level security;
revoke all on public.ai_admin_budgets from public,anon,authenticated;
grant all on public.ai_admin_budgets to service_role;
insert into public.ai_admin_budgets(user_id,daily_credits,monthly_credits)
values('00000000-0000-0000-0000-000000000000',1000,5000);

create or replace function public.reserve_paid_ai(p_user uuid,p_request uuid,p_operation text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 e public.billing_entitlements; b public.ai_admin_budgets;
 cost integer; attempts integer; month_used bigint; day_used bigint;
 month_start timestamptz:=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC';
 day_start timestamptz:=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC';
begin
 cost:=case p_operation when 'suggest' then 1 when 'generate' then 3 when 'revise' then 3 when 'recommend' then 3 when 'search' then 3 when 'image' then 5 when 'transcribe' then 1 when 'evaluate-dish' then 3 else null end;
 if cost is null then return jsonb_build_object('allowed',false,'reason','UNKNOWN_OPERATION');end if;
 if p_request is null then return jsonb_build_object('allowed',false,'reason','REQUEST_ID_REQUIRED');end if;
 if not exists(select 1 from auth.users u where u.id=p_user and (u.banned_until is null or u.banned_until<=now())) or exists(select 1 from public.membership_accounts a where a.user_id=p_user and a.disabled)then
  return jsonb_build_object('allowed',false,'reason','ACCOUNT_DISABLED');
 end if;

 -- One row lock serializes all budget checks for this user, including parallel requests.
 select * into b from public.ai_admin_budgets where user_id=p_user for update;
 if found then
  if not b.enabled then return jsonb_build_object('allowed',false,'reason','ACCOUNT_DISABLED');end if;
  if exists(select 1 from public.ai_request_ledger where request_id=p_request)then return jsonb_build_object('allowed',false,'reason','DUPLICATE_REQUEST');end if;
  select count(*) into attempts from public.ai_request_ledger where user_id=p_user and created_at>now()-interval '1 minute';
  if attempts>=12 then return jsonb_build_object('allowed',false,'reason','RATE_LIMITED');end if;
  select coalesce(sum(credits)filter(where created_at>=month_start and status in('reserved','succeeded')),0),coalesce(sum(credits)filter(where created_at>=day_start and status in('reserved','succeeded')),0)
  into month_used,day_used from public.ai_request_ledger where user_id=p_user and created_at>=month_start;
  if month_used+cost>b.monthly_credits or day_used+cost>b.daily_credits then return jsonb_build_object('allowed',false,'reason','CREDITS_EXHAUSTED');end if;
  insert into public.ai_request_ledger(request_id,user_id,operation,credits,period_start,access_kind)values(p_request,p_user,p_operation,cost,month_start,'admin_budget');
  return jsonb_build_object('allowed',true,'credits',cost,'remaining',least(b.monthly_credits-month_used-cost,b.daily_credits-day_used-cost),'plan','admin','accessKind','admin_budget');
 end if;

 select * into e from public.billing_entitlements where user_id=p_user for update;
 if not found or e.status<>'active' or e.period_start>now() or e.paid_through<=now() or e.amount_paid_cents<=0 then return jsonb_build_object('allowed',false,'reason','PAYMENT_REQUIRED');end if;
 if exists(select 1 from public.ai_request_ledger where request_id=p_request)then return jsonb_build_object('allowed',false,'reason','DUPLICATE_REQUEST');end if;
 select count(*)into attempts from public.ai_request_ledger where user_id=p_user and created_at>now()-interval '1 minute';
 if attempts>=12 then return jsonb_build_object('allowed',false,'reason','RATE_LIMITED');end if;
 if e.credits_used+cost>e.credits_limit then return jsonb_build_object('allowed',false,'reason','CREDITS_EXHAUSTED');end if;
 insert into public.ai_request_ledger(request_id,user_id,operation,credits,period_start)values(p_request,p_user,p_operation,cost,e.period_start);
 update public.billing_entitlements set credits_used=credits_used+cost,updated_at=now() where user_id=p_user;
 return jsonb_build_object('allowed',true,'credits',cost,'remaining',e.credits_limit-e.credits_used-cost);
exception when unique_violation then
 return jsonb_build_object('allowed',false,'reason','DUPLICATE_REQUEST');
end;$$;
revoke all on function public.reserve_paid_ai(uuid,uuid,text)from public,anon,authenticated;
grant execute on function public.reserve_paid_ai(uuid,uuid,text)to service_role;

create or replace function public.finish_paid_ai(p_request uuid,p_success boolean)returns void language plpgsql security definer set search_path='' as $$
declare r public.ai_request_ledger;begin
 select * into r from public.ai_request_ledger where request_id=p_request for update;
 if not found or r.status<>'reserved'then return;end if;
 update public.ai_request_ledger set status=case when p_success then 'succeeded'else 'failed'end,completed_at=now()where request_id=p_request;
 if not p_success and r.access_kind='subscription'then
  update public.billing_entitlements set credits_used=greatest(0,credits_used-r.credits),updated_at=now()where user_id=r.user_id and period_start=r.period_start;
 end if;
end;$$;
revoke all on function public.finish_paid_ai(uuid,boolean)from public,anon,authenticated;
grant execute on function public.finish_paid_ai(uuid,boolean)to service_role;

-- Contract keeps 'paid' as the legacy capability flag; accessKind distinguishes
-- admin testing from a verified subscription. No fictitious entitlement is made.
create or replace function public.get_access_status()returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object(
 'paid',case when b.user_id is not null then b.enabled else coalesce(e.status='active' and e.period_start<=now() and e.paid_through>now() and e.amount_paid_cents>0,false)end,
 'plan',case when b.user_id is not null then 'admin' else coalesce(e.plan_code,'free')end,
 'accessKind',case when b.user_id is not null then 'admin_budget'else 'subscription'end,
 'paidThrough',case when b.user_id is null then e.paid_through else null end,
 'creditsRemaining',case when b.user_id is not null and b.enabled then greatest(0,least(b.monthly_credits-coalesce((select sum(l.credits)from public.ai_request_ledger l where l.user_id=u.uid and l.created_at>=(date_trunc('month',now()at time zone 'UTC')at time zone 'UTC')and l.status in('reserved','succeeded')),0),b.daily_credits-coalesce((select sum(l.credits)from public.ai_request_ledger l where l.user_id=u.uid and l.created_at>=(date_trunc('day',now()at time zone 'UTC')at time zone 'UTC')and l.status in('reserved','succeeded')),0)))when e.status='active' and e.period_start<=now()and e.paid_through>now()then greatest(0,e.credits_limit-e.credits_used)else 0 end,
 'trialEndsAt',p.beta_expires_at,'billingEnabled',false)
 from(select auth.uid()as uid)u left join public.ai_admin_budgets b on b.user_id=u.uid left join public.user_profiles p on p.user_id=u.uid left join public.billing_entitlements e on e.user_id=u.uid where u.uid is not null;
$$;
revoke all on function public.get_access_status()from public,anon;
grant execute on function public.get_access_status()to authenticated;
commit;

