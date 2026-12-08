-- Business conflicts must not use PostgreSQL serialization_failure (40001):
-- PostgREST 14 retries that code indefinitely. PT409 returns HTTP 409.
create or replace function public.save_user_state(p_state jsonb,p_revision bigint) returns bigint language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result bigint;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if p_state is null or p_revision is null or p_revision<0 or jsonb_typeof(p_state)<>'object' or octet_length(p_state::text)>2000000 then raise exception 'invalid_state'; end if;
 p_state:=p_state #- '{settings,loginPassword}';
 if p_revision=0 then
  insert into public.user_states(user_id,state,revision) values(uid,p_state,1) on conflict do nothing returning revision into result;
 else
  update public.user_states set state=p_state,revision=revision+1,updated_at=now() where user_id=uid and revision=p_revision returning revision into result;
 end if;
 if result is null then raise exception 'STATE_CONFLICT' using errcode='PT409'; end if;
 return result;
end; $$;
notify pgrst,'reload schema';
