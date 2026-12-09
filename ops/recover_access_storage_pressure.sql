-- Incident 2026-12-03, THE-CHEF (nrtmmepynzczfdddvohh).
-- USER APPROVED: purge only cron execution history and pause the completed
-- editorial image worker. Recipes, images, accounts and access policies remain.
-- Run inside a single transaction. The platform's disk safeguard remains enabled.
SET TRANSACTION READ WRITE;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
DO $maintenance$
BEGIN
  IF current_database() <> 'postgres' THEN
    RAISE EXCEPTION 'Unexpected database: refusing maintenance';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobid = 3 AND jobname = 'mesa-library-step-images') THEN
    RAISE EXCEPTION 'Expected editorial job not found: refusing maintenance';
  END IF;
  IF EXISTS (SELECT 1 FROM public.library_step_jobs WHERE state <> 'ready') THEN
    RAISE EXCEPTION 'Editorial queue has unfinished items: refusing maintenance';
  END IF;
END;
$maintenance$;
SELECT cron.alter_job(3, active => false);
TRUNCATE TABLE cron.job_run_details CONTINUE IDENTITY;
-- No CASCADE, no sequence reset, no ALTER DATABASE/ROLE to disable safeguards.
