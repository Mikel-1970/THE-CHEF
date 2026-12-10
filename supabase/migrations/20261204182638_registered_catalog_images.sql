create table public.registered_catalog_image_jobs(
 recipe_id text not null references public.registered_catalog_recipes(recipe_id),
 slot int not null check(slot between 0 and 999),
 instruction text not null,
 state text not null default 'held' check(state in ('held','queued','processing','ready','failed')),
 lease uuid unique, started_at timestamptz, path text, failure text, used_micros int,
 primary key(recipe_id,slot),
 check((state='ready')=(path is not null))
);
alter table public.registered_catalog_image_jobs enable row level security;
revoke all on public.registered_catalog_image_jobs from public, anon, authenticated;
grant select(recipe_id, slot, path) on public.registered_catalog_image_jobs to authenticated;
grant all on public.registered_catalog_image_jobs to service_role;
create policy registered_catalog_image_manifest on public.registered_catalog_image_jobs
 for select to authenticated using(state='ready' and (select auth.uid()) is not null
 and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('registered-recipe-images','registered-recipe-images',false,6291456,array['image/webp']);
create policy registered_recipe_image_scope_guard on storage.objects as restrictive
 for select to authenticated using(
 bucket_id<>'registered-recipe-images' or ((select auth.uid()) is not null
 and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
 and exists(select 1 from public.registered_catalog_image_jobs j where j.path=objects.name)));
create policy registered_recipe_image_read on storage.objects
 for select to authenticated using(bucket_id='registered-recipe-images');
create table public.registered_catalog_image_budget(
 id boolean primary key default true check(id),
 reserved_micros int not null default 0,
 limit_micros int not null default 12000000 check(limit_micros=12000000)
);
alter table public.registered_catalog_image_budget enable row level security;
revoke all on public.registered_catalog_image_budget from public,anon,authenticated;
insert into public.registered_catalog_image_budget default values;
create function public.claim_registered_catalog_image() returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.registered_catalog_image_jobs; r jsonb; reserve int; b public.registered_catalog_image_budget; newlease uuid;
begin
 select * into b from public.registered_catalog_image_budget where id for update;
 update public.registered_catalog_image_jobs set state='failed',failure='STALE_UNCERTAIN'
 where state='processing' and started_at < now()-interval '4 minutes';
 if exists(select from public.registered_catalog_image_jobs where state='processing')
 or (select count(*) from public.registered_catalog_image_jobs where state='failed')>=3
 or exists(select from public.registered_catalog_image_jobs where used_micros>case when slot=0 then 62000 else 12000 end)
 then return null; end if;
 select * into j from public.registered_catalog_image_jobs where state='queued'
 order by recipe_id,slot limit 1 for update skip locked;
 if not found then return null; end if;
 reserve:=case when j.slot=0 then 62000 else 12000 end;
 if b.reserved_micros+reserve>b.limit_micros then return null; end if;
 select payload into r from public.registered_catalog_recipes where recipe_id=j.recipe_id;
 newlease:=gen_random_uuid();
 update public.registered_catalog_image_budget set reserved_micros=reserved_micros+reserve where id;
 update public.registered_catalog_image_jobs set state='processing',started_at=now(),lease=newlease
 where recipe_id=j.recipe_id and slot=j.slot;
 return jsonb_build_object('recipe_id',j.recipe_id,'slot',j.slot,'title',r->>'title',
 'instruction',j.instruction,'lease',newlease,'reserve_micros',reserve,
 'ingredients',(select string_agg(i->>'name',', ' order by n) from jsonb_array_elements(r->'ingredients') with ordinality as x(i,n)));
end$$;
create function public.finish_registered_catalog_image(p_lease uuid,p_path text,p_used int,p_error text) returns void
language sql security definer set search_path='' as $$
 update public.registered_catalog_image_jobs set
 state=case when p_path is null then 'failed' else 'ready' end,
 path=p_path, used_micros=p_used, failure=p_error
 where lease=p_lease and state='processing'
 and (p_path is null or p_path=recipe_id||'/'||slot::text||'-'||lease::text||'.webp');
$$;
create function public.dispatch_registered_catalog_image() returns void
language plpgsql security definer set search_path='' as $$
declare scan_id bigint; tok uuid;
begin
 update public.registered_catalog_image_jobs set state='failed',failure='STALE_UNCERTAIN'
 where state='processing' and started_at<now()-interval '4 minutes';
 if exists(select from public.registered_catalog_image_jobs where state='processing') then return; end if;
 if not exists(select from public.registered_catalog_image_jobs where state='queued')
 or (select count(*) from public.registered_catalog_image_jobs where state='failed')>=3
 or exists(select from public.registered_catalog_image_jobs where used_micros>case when slot=0 then 62000 else 12000 end)
 or exists(select from public.registered_catalog_image_budget where reserved_micros+(select case when slot=0 then 62000 else 12000 end from public.registered_catalog_image_jobs where state='queued' order by recipe_id,slot limit 1)>limit_micros)
 then
  select jobid into scan_id from cron.job where jobname='mesa-registered-image-backfill';
  if found then perform cron.alter_job(job_id:=scan_id,active:=false); end if;
  return;
 end if;
 select worker_token into tok from public.library_step_config where id;
 perform net.http_post(
 url:='https://nrtmmepynzczfdddvohh.supabase.co/functions/v1/registered-catalog-images',
 body:='{}'::jsonb,
 headers:=jsonb_build_object('content-type','application/json','x-worker-secret',tok::text),
 timeout_milliseconds:=135000);
end$$;
revoke all on function public.claim_registered_catalog_image(),public.finish_registered_catalog_image(uuid,text,int,text),public.dispatch_registered_catalog_image() from public,anon,authenticated;
grant execute on function public.claim_registered_catalog_image(),public.finish_registered_catalog_image(uuid,text,int,text) to service_role;
