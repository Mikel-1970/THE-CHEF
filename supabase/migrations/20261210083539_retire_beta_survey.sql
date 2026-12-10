-- Stop new survey submissions and dashboard reads. Historical rows are retained.
begin;
do $migration$
begin
  if to_regprocedure('public.submit_beta_feedback(jsonb)') is not null then
    execute 'revoke all on function public.submit_beta_feedback(jsonb) from public, anon, authenticated';
  end if;
  if to_regprocedure('public.get_beta_feedback_dashboard()') is not null then
    execute 'revoke all on function public.get_beta_feedback_dashboard() from public, anon, authenticated';
  end if;
end;
$migration$;
commit;
