-- Prepared only. Applying this schema does not start the paid image queue.
begin;
create table public.membership_plans(code text primary key,name text not null,monthly_cents integer,annual_cents integer,recipe_allowance integer,allowance_period text not null,available boolean not null default false);
insert into public.membership_plans values('free','Gratuita',0,0,10,'lifetime',true),('economy','Plan Economy',399,4499,5,'month',true),('pro','Plan Pro',599,6499,30,'month',true),('plus','Plan Plus',null,null,null,'month',false);
alter table public.membership_plans enable row level security;revoke all on public.membership_plans from public,anon,authenticated;grant select on public.membership_plans to authenticated;grant all on public.membership_plans to service_role;
create policy membership_plans_read on public.membership_plans for select to authenticated using(true);
create table public.membership_accounts(user_id uuid primary key references auth.users(id) on delete cascade,plan_code text not null default 'free' references public.membership_plans(code),disabled boolean not null default false,updated_at timestamptz not null default now());
alter table public.membership_accounts enable row level security;revoke all on public.membership_accounts from public,anon,authenticated;grant select on public.membership_accounts to authenticated;grant all on public.membership_accounts to service_role;
create policy membership_account_own on public.membership_accounts for select to authenticated using(user_id=(select auth.uid()));
create table public.library_step_recipes(recipe_id text primary key,category text not null,payload jsonb not null,free_selected boolean not null default false);
alter table public.library_step_recipes enable row level security;revoke all on public.library_step_recipes from public,anon,authenticated;grant all on public.library_step_recipes to service_role;
create table public.library_step_config(id boolean primary key default true check(id),enabled boolean not null default false,feature_ready boolean not null default false,worker_token uuid not null default gen_random_uuid(),max_images integer not null default 1100 check(max_images between 1 and 2000));
insert into public.library_step_config(id)values(true);
alter table public.library_step_config enable row level security;revoke all on public.library_step_config from public,anon,authenticated;grant all on public.library_step_config to service_role;
create table public.library_step_jobs(recipe_id text not null references public.library_step_recipes(recipe_id),step_number integer not null check(step_number between 1 and 999),instruction text not null,state text not null default 'queued' check(state in('queued','processing','ready','failed')),lease uuid,started_at timestamptz,completed_at timestamptz,path text,error text,primary key(recipe_id,step_number));
alter table public.library_step_jobs enable row level security;revoke all on public.library_step_jobs from public,anon,authenticated;grant all on public.library_step_jobs to service_role;grant select(recipe_id,step_number,state,path) on public.library_step_jobs to authenticated;
create policy library_steps_ready on public.library_step_jobs for select to authenticated using(state='ready' and not exists(select 1 from public.membership_accounts a where a.user_id=(select auth.uid()) and a.disabled));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)values('library-steps','library-steps',false,6291456,array['image/webp'])on conflict(id)do nothing;
create policy library_step_photos_read on storage.objects for select to authenticated using(bucket_id='library-steps' and not exists(select 1 from public.membership_accounts a where a.user_id=(select auth.uid()) and a.disabled));
create table public.admin_change_log(id bigint generated always as identity primary key,actor uuid not null,action text not null,target text,created_at timestamptz not null default now());
alter table public.admin_change_log enable row level security;revoke all on public.admin_change_log from public,anon,authenticated;grant all on public.admin_change_log to service_role;
create function public.is_mesa_owner()returns boolean language sql stable security invoker set search_path='' as $$select auth.uid()='00000000-0000-0000-0000-000000000000'::uuid$$;
revoke all on function public.is_mesa_owner()from public,anon;grant execute on function public.is_mesa_owner()to authenticated;
create function public.get_step_feature_status()returns boolean language sql stable security definer set search_path='' as $$select auth.uid()is not null and coalesce((select feature_ready from public.library_step_config where id),false)$$;
revoke all on function public.get_step_feature_status()from public,anon;grant execute on function public.get_step_feature_status()to authenticated;
create function public.admin_dashboard()returns jsonb language plpgsql security definer set search_path='' as $$begin
 if not public.is_mesa_owner()then raise exception 'ADMIN_REQUIRED' using errcode='42501';end if;
 return jsonb_build_object('users',(select jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'name',coalesce(p.display_name,''),'plan',case when u.id=auth.uid()then 'admin' else coalesce(a.plan_code,'free')end,'disabled',coalesce(a.disabled,false),'hasData',exists(select 1 from public.user_states s where s.user_id=u.id)or exists(select 1 from public.recipe_photos s where s.user_id=u.id)or exists(select 1 from public.billing_entitlements s where s.user_id=u.id)or exists(select 1 from public.ai_request_ledger s where s.user_id=u.id)or exists(select 1 from public.beta_feedback s where s.user_id=u.id)or exists(select 1 from public.recipe_photo_choices s where s.user_id=u.id)or exists(select 1 from public.survey_receipts s where s.user_id=u.id)))from auth.users u left join public.user_profiles p on p.user_id=u.id left join public.membership_accounts a on a.user_id=u.id),'jobs',(select jsonb_object_agg(state,n)from(select state,count(*)n from public.library_step_jobs group by state)x),'enabled',(select enabled from public.library_step_config where id),'freeRecipes',(select jsonb_agg(jsonb_build_object('id',recipe_id,'title',payload->>'title','category',category,'selected',free_selected))from public.library_step_recipes));
end$$;
revoke all on function public.admin_dashboard()from public,anon;grant execute on function public.admin_dashboard()to authenticated;
create function public.admin_update_member(p_user uuid,p_name text,p_plan text,p_disabled boolean)returns void language plpgsql security definer set search_path='' as $$begin
 if not public.is_mesa_owner()then raise exception 'ADMIN_REQUIRED' using errcode='42501';end if;
 if p_user=auth.uid()then raise exception 'OWNER_PROTECTED';end if;
 if not exists(select 1 from auth.users where id=p_user)or p_plan not in('free','economy','pro')or length(p_name)>120 then raise exception 'INVALID_MEMBER';end if;
 insert into public.membership_accounts(user_id,plan_code,disabled)values(p_user,p_plan,p_disabled)on conflict(user_id)do update set plan_code=excluded.plan_code,disabled=excluded.disabled,updated_at=now();
 update public.user_profiles set display_name=trim(p_name),updated_at=now()where user_id=p_user;
 insert into public.admin_change_log(actor,action,target)values(auth.uid(),'update_member',p_user::text);
end$$;
revoke all on function public.admin_update_member(uuid,text,text,boolean)from public,anon;grant execute on function public.admin_update_member(uuid,text,text,boolean)to authenticated;
create function public.admin_save_free_recipes(p_ids text[])returns void language plpgsql security definer set search_path='' as $$begin
 if not public.is_mesa_owner()then raise exception 'ADMIN_REQUIRED' using errcode='42501';end if;
 if p_ids is null or cardinality(p_ids)<>(select count(distinct id)from unnest(p_ids)id)or exists(select 1 from unnest(p_ids)id where not exists(select 1 from public.library_step_recipes r where r.recipe_id=id))or exists(select category from public.library_step_recipes group by category having count(*)filter(where recipe_id=any(p_ids))<>least(3,count(*)))then raise exception 'SELECT_THREE_PER_CATEGORY';end if;
 update public.library_step_recipes set free_selected=recipe_id=any(p_ids);
 insert into public.admin_change_log(actor,action)values(auth.uid(),'save_free_selection');
end$$;
revoke all on function public.admin_save_free_recipes(text[])from public,anon;grant execute on function public.admin_save_free_recipes(text[])to authenticated;
create function public.admin_set_step_queue(p_enabled boolean)returns void language plpgsql security definer set search_path='' as $$begin
 if not public.is_mesa_owner()then raise exception 'ADMIN_REQUIRED' using errcode='42501';end if;
 update public.library_step_config set enabled=p_enabled where id;
 insert into public.admin_change_log(actor,action)values(auth.uid(),case when p_enabled then 'resume_images' else 'pause_images'end);
end$$;
revoke all on function public.admin_set_step_queue(boolean)from public,anon;grant execute on function public.admin_set_step_queue(boolean)to authenticated;
create function public.claim_library_step(p_recipe text default null,p_step integer default null)returns jsonb language plpgsql security definer set search_path='' as $$declare j public.library_step_jobs;token uuid;begin
 perform 1 from public.library_step_config where id for update;
 update public.library_step_jobs set state='failed',error='Resultado incierto; revisar antes de reintentar.'where state='processing' and started_at<now()-interval '4 minutes';
 if exists(select 1 from public.library_step_jobs where state='processing')then return null;end if;
 if p_recipe is null and not(select enabled from public.library_step_config where id)then return null;end if;
 if(select count(*)from public.library_step_jobs where state in('ready','failed'))>=(select max_images from public.library_step_config where id)then return null;end if;
 select * into j from public.library_step_jobs where state='queued' and(p_recipe is null or(recipe_id=p_recipe and step_number=p_step))order by recipe_id,step_number for update skip locked limit 1;
 if not found then return null;end if;token:=gen_random_uuid();update public.library_step_jobs set state='processing',lease=token,started_at=now()where recipe_id=j.recipe_id and step_number=j.step_number;
 return jsonb_build_object('recipe',(select payload from public.library_step_recipes where recipe_id=j.recipe_id),'step',jsonb_build_object('number',j.step_number,'instruction',j.instruction),'lease',token);
end$$;
revoke all on function public.claim_library_step(text,integer)from public,anon,authenticated;grant execute on function public.claim_library_step(text,integer)to service_role;
create function public.check_step_worker(p_token uuid)returns boolean language sql security definer set search_path='' as $$select exists(select 1 from public.library_step_config where id and worker_token=p_token)$$;
revoke all on function public.check_step_worker(uuid)from public,anon,authenticated;grant execute on function public.check_step_worker(uuid)to service_role;
commit;
-- Seed from scripts/export-library.mjs after approval. Cron must stay absent until
-- backend smoke tests pass. Billing/AI unit counters are a separate launch gate.
