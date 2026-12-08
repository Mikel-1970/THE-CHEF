DO $a1$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='library_step_jobs' AND c.relrowsecurity) OR NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='library_step_jobs' AND policyname='library_steps_ready' AND cmd='SELECT') THEN RAISE EXCEPTION 'A1_RLS_PRECONDITION_FAILED'; END IF; END $a1$;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.recipe_photos, public.recipe_photo_choices FROM anon, authenticated;
GRANT SELECT ON public.library_step_jobs TO authenticated;
