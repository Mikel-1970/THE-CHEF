-- Mirrors the owner check and feedback validator observed in the pilot under
-- this already-applied migration version. Keep historical feedback intact.
begin;

create or replace function public.is_mesa_owner()
returns boolean
language sql stable security invoker set search_path=''
as $$ select coalesce(auth.uid()='a979854f-c30f-42e3-b85f-deb640f8e62f'::uuid, false) $$;

create or replace function public.submit_beta_feedback(p_answers jsonb)
returns table(beta_expires_at timestamptz, ai_generation_limit integer, ai_generation_count integer)
language plpgsql security definer set search_path=''
as $function$
declare uid uuid:=auth.uid(); profile public.user_profiles; fid uuid;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>20000
 or not (p_answers ?& array['rating','favorite','ease','device','wouldUse','wouldPay','planModel'])
 or coalesce(p_answers->>'rating','') not in ('1','2','3','4','5')
 or exists(select 1 from unnest(array['favorite','ease','device','wouldUse','wouldPay','planModel']) k where length(trim(coalesce(p_answers->>k,'')))=0)
 then raise exception 'invalid_feedback'; end if;
 select * into profile from public.ensure_user_profile('','dachshund');
 perform 1 from public.user_profiles where user_id=uid for update;
 if not exists(select 1 from public.survey_receipts where user_id=uid) then
  insert into public.beta_feedback(user_id,answers)
  values(uid,(select jsonb_object_agg(f.key,f.value) from jsonb_each(p_answers) f where f.key in ('rating','favorite','ease','device','wouldUse','wouldPay','planModel')))
  returning id into fid;
  insert into public.survey_receipts(user_id,feedback_id) values(uid,fid);
  update public.user_profiles set survey_completed_at=now(),updated_at=now() where user_id=uid;
 end if;
 return query select p.beta_expires_at,p.ai_generation_limit,p.ai_generation_count from public.user_profiles p where p.user_id=uid;
end;
$function$;

commit;
