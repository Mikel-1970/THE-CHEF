-- REV-D01-001: reject JSON null, strings and out-of-range ratings.
-- CREATE OR REPLACE preserves the existing function owner and EXECUTE grants.
begin;
CREATE OR REPLACE FUNCTION public.submit_beta_feedback(p_answers jsonb)
 RETURNS TABLE(beta_expires_at timestamp with time zone, ai_generation_limit integer, ai_generation_count integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid:=auth.uid(); profile public.user_profiles; fid uuid;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>20000 or not (p_answers ?& array['rating','favorite','ease','device','wouldUse','wouldPay','planModel']) or not coalesce((p_answers->'rating') in ('1'::jsonb,'2'::jsonb,'3'::jsonb,'4'::jsonb,'5'::jsonb),false) or exists(select 1 from unnest(array['favorite','ease','device','wouldUse','wouldPay','planModel']) k where length(trim(coalesce(p_answers->>k,'')))=0) then raise exception 'invalid_feedback'; end if;
 select * into profile from public.ensure_user_profile('','dachshund');
 perform 1 from public.user_profiles where user_id=uid for update;
 if not exists(select 1 from public.survey_receipts where user_id=uid) then
  insert into public.beta_feedback(user_id,answers) values(uid,p_answers) returning id into fid;
  insert into public.survey_receipts(user_id,feedback_id) values(uid,fid);
  update public.user_profiles set survey_completed_at=now(),updated_at=now() where user_id=uid;
 end if;
 return query select p.beta_expires_at,p.ai_generation_limit,p.ai_generation_count from public.user_profiles p where p.user_id=uid;
end; $function$;
commit;
