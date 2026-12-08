-- Authorized full-library batch: keep ready images, one global provider lease.
-- Retry a failed step once only, with a shared extra-attempt budget of
-- max_images - total catalogue steps (31 at 1069 / 1100).
select cron.schedule('mesa-library-step-images','15 seconds',$job$
with candidates as (
 select j.recipe_id,j.step_number from public.library_step_jobs j
 where j.state='failed'
 and not exists(select 1 from public.admin_change_log a where a.action='retry_step_once_20261103' and a.target=j.recipe_id||':'||j.step_number)
 and not exists(select 1 from storage.objects o where o.bucket_id='library-steps' and o.name=j.recipe_id||'/'||j.step_number||'-'||j.lease||'.webp')
 and exists(select 1 from public.library_step_config where id and enabled)
 order by j.recipe_id,j.step_number
 limit greatest(0,(select max_images from public.library_step_config where id)-(select count(*) from public.library_step_jobs)-(select count(*) from public.admin_change_log where action='retry_step_once_20261103'))
 for update skip locked
), retried as (
 update public.library_step_jobs j set state='queued',lease=null,started_at=null,completed_at=null,error=null
 from candidates c where j.recipe_id=c.recipe_id and j.step_number=c.step_number and j.state='failed'
 returning j.recipe_id,j.step_number
)
insert into public.admin_change_log(actor,action,target)
select '00000000-0000-0000-0000-000000000000'::uuid,'retry_step_once_20261103',recipe_id||':'||step_number from retried;
select net.http_post(
 url:='https://nrtmmepynzczfdddvohh.supabase.co/functions/v1/library-steps',
 headers:=jsonb_build_object('Content-Type','application/json','x-worker-secret',(select worker_token::text from public.library_step_config where id)),
 body:='{}'::jsonb,timeout_milliseconds:=180000
) where exists(select 1 from public.library_step_config where id and enabled)
 and exists(select 1 from public.library_step_jobs where state in('queued','processing'));
$job$);
update public.library_step_config set feature_ready=true,enabled=true where id;
