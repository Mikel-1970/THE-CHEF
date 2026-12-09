-- Private dashboard RPC for the beta owner.
-- The owner UUID belongs to the app administrator account and must not be
-- replaced by a client-supplied value.
create or replace function public.get_beta_feedback_dashboard()
returns table(
  id uuid,
  submitted_at timestamptz,
  display_name text,
  email text,
  answers jsonb
)
language plpgsql
security definer
set search_path = public
as $function$
begin
  if auth.uid() is null or auth.uid() <> '00000000-0000-0000-0000-000000000000'::uuid then
    raise exception 'not_authorized';
  end if;

  return query
  select f.id, f.submitted_at,
    coalesce(nullif(p.display_name, ''), u.email, 'Usuario beta')::text,
    u.email::text, coalesce(f.answers, '{}'::jsonb)
  from public.beta_feedback f
  join auth.users u on u.id = f.user_id
  left join public.user_profiles p on p.user_id = f.user_id
  order by f.submitted_at desc;
end;
$function$;

revoke all on function public.get_beta_feedback_dashboard() from public;
revoke execute on function public.get_beta_feedback_dashboard() from anon;
grant execute on function public.get_beta_feedback_dashboard() to authenticated;

-- Robust survey submission RPC. It creates the profile if a user reached the
-- survey before the profile bootstrap finished, stores the answers, and then
-- unlocks the next beta period in one transaction.
create or replace function public.submit_beta_feedback(p_answers jsonb)
returns table(beta_expires_at timestamptz, ai_generation_limit integer, ai_generation_count integer)
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  profile public.user_profiles;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into profile from public.ensure_user_profile('', 'dachshund');

  insert into public.beta_feedback(user_id, answers)
  values (uid, coalesce(p_answers, '{}'::jsonb));

  update public.user_profiles
  set beta_expires_at = greatest(beta_expires_at, now()) + interval '7 days',
      ai_generation_count = 0,
      survey_completed_at = now(),
      survey_unlocks = survey_unlocks + 1,
      updated_at = now()
  where user_id = uid
  returning user_profiles.beta_expires_at,
            user_profiles.ai_generation_limit,
            user_profiles.ai_generation_count
  into beta_expires_at, ai_generation_limit, ai_generation_count;

  if beta_expires_at is null then
    raise exception 'profile_not_found';
  end if;
  return next;
end;
$function$;

revoke all on function public.submit_beta_feedback(jsonb) from public;
grant execute on function public.submit_beta_feedback(jsonb) to authenticated;
notify pgrst, 'reload schema';
