-- Opt-in cooking timer Push. Existing user data is untouched.
create extension if not exists pg_cron;
create extension if not exists pg_net;
create schema if not exists alm_private;
revoke all on schema alm_private from public,anon,authenticated;
create table public.alm_push_config (
 id smallint primary key check(id=1),
 public_key text not null,
 private_key text not null
);
create table public.alm_timer_jobs (
 id uuid primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null,
 cancel_hash text not null check(cancel_hash ~ '^[0-9a-f]{64}$'),
 dispatch_nonce text not null default encode(extensions.gen_random_bytes(32),'hex'),
 deadline timestamptz not null,
 label text not null check(length(label)<=160),
 subscription jsonb not null,
 state text not null default 'scheduled' check(state in ('scheduled','sending','sent','failed','cancelled')),
 attempts smallint not null default 0 check(attempts between 0 and 3),
 last_dispatched timestamptz,
 created_at timestamptz not null default now()
);
create index alm_timer_due on public.alm_timer_jobs(deadline) where state in ('scheduled','sending');
create index alm_timer_owner_device on public.alm_timer_jobs(user_id,device_id) where state in ('scheduled','sending');
alter table public.alm_push_config enable row level security;
alter table public.alm_timer_jobs enable row level security;
revoke all on public.alm_push_config,public.alm_timer_jobs from public,anon,authenticated;
grant all on public.alm_push_config,public.alm_timer_jobs to service_role;
-- Intentionally no client RLS policy: Edge validates the Auth user and owns all writes.
create function alm_private.dispatch_timers() returns integer language plpgsql security invoker set search_path='' as $$
declare job record; total integer:=0;
begin
 update public.alm_timer_jobs set state='failed'
 where state in ('scheduled','sending') and (deadline<now()-interval '2 minutes' or (attempts>=3 and last_dispatched<now()-interval '20 seconds'));
 update public.alm_timer_jobs set state='scheduled'
 where state='sending' and last_dispatched<now()-interval '20 seconds' and attempts<3;
 for job in select id,dispatch_nonce from public.alm_timer_jobs
  where state='scheduled' and deadline<=now() and attempts<3
   and (last_dispatched is null or last_dispatched<now()-interval '20 seconds')
  order by deadline limit 40 for update skip locked
 loop
  update public.alm_timer_jobs set attempts=attempts+1,last_dispatched=now() where id=job.id;
  perform net.http_post(
   url:='https://nrtmmepynzczfdddvohh.supabase.co/functions/v1/timer-push',
   headers:='{"Content-Type":"application/json","apikey":"sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8"}'::jsonb,
   body:=jsonb_build_object('action','dispatch','id',job.id,'nonce',job.dispatch_nonce),timeout_milliseconds:=15000);
  total:=total+1;
 end loop;
 delete from public.alm_timer_jobs where created_at<now()-interval '1 day' and state in ('sent','failed','cancelled');
 return total;
end $$;
revoke all on function alm_private.dispatch_timers() from public,anon,authenticated;
select cron.schedule('alm-cooking-timers','5 seconds','select alm_private.dispatch_timers()');
-- Limit history growth; only this feature's run records are affected.
select cron.schedule('alm-cooking-timers-history','17 3 * * *',
 $$delete from cron.job_run_details where jobid in (select jobid from cron.job where jobname in ('alm-cooking-timers','alm-cooking-timers-history')) and end_time<now()-interval '1 day'$$);
