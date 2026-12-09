-- REV-D21-001: provider-level counters and dated cost estimates, with no content.
begin;
create table public.ai_provider_attempts (
 scope text not null check (scope in ('paid','editorial')),
 request_id uuid not null,
 attempt smallint not null check (attempt between 1 and 8),
 billing_request_id uuid references public.ai_request_ledger(request_id) on delete cascade,
 editorial_recipe_id text,
 editorial_step_number integer,
 endpoint text not null check (endpoint in ('responses','images/generations','audio/transcriptions')),
 requested_model text not null check (requested_model ~ '^[a-zA-Z0-9._:-]{1,200}$'),
 model text,
 status text not null default 'started' check (status in ('started','succeeded','incomplete','failed','unknown')),
 provider_request_id text,
 provider_response_id text,
 http_status integer check (http_status between 100 and 599),
 duration_ms bigint check (duration_ms >= 0),
 service_tier text,
 input_tokens bigint check (input_tokens >= 0),
 output_tokens bigint check (output_tokens >= 0),
 total_tokens bigint check (total_tokens >= 0),
 cached_input_tokens bigint check (cached_input_tokens >= 0),
 cache_write_tokens bigint check (cache_write_tokens >= 0),
 cache_write_30m_tokens bigint check (cache_write_30m_tokens >= 0),
 cache_write_12h_tokens bigint check (cache_write_12h_tokens >= 0),
 input_text_tokens bigint check (input_text_tokens >= 0),
 input_image_tokens bigint check (input_image_tokens >= 0),
 input_audio_tokens bigint check (input_audio_tokens >= 0),
 output_reasoning_tokens bigint check (output_reasoning_tokens >= 0),
 audio_seconds numeric(18,6) check (audio_seconds >= 0),
 image_count integer check (image_count >= 0),
 estimated_cost_usd numeric(18,9) check (estimated_cost_usd >= 0),
 pricing_version text,
 created_at timestamptz not null default now(),
 completed_at timestamptz,
 primary key (scope, request_id, attempt),
 check ((scope='paid' and billing_request_id is not null and billing_request_id=request_id and editorial_recipe_id is null and editorial_step_number is null)
     or (scope='editorial' and billing_request_id is null and editorial_recipe_id is not null and editorial_step_number is not null and editorial_step_number between 1 and 999))
);
comment on table public.ai_provider_attempts is 'Restricted provider counters only. No prompts, recipe content, image bytes, transcripts or credentials. Unknown usage/cost is NULL. Cost is a dated list-price estimate, not an invoice.';
create index ai_provider_attempts_created_idx on public.ai_provider_attempts (created_at);
create index ai_provider_attempts_billing_idx on public.ai_provider_attempts (billing_request_id) where billing_request_id is not null;
alter table public.ai_provider_attempts enable row level security;
revoke all on public.ai_provider_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.ai_provider_attempts to service_role;

create function public.start_provider_attempt(p_request uuid, p_attempt integer, p_scope text, p_endpoint text, p_model text, p_recipe text default null, p_step integer default null)
returns void language plpgsql security definer set search_path='' as $function$
begin
 if p_request is null or p_attempt is null or p_attempt not between 1 and 8
 or p_scope is null or p_scope not in ('paid','editorial')
 or p_endpoint is null or p_endpoint not in ('responses','images/generations','audio/transcriptions')
 or p_model is null or p_model !~ '^[a-zA-Z0-9._:-]{1,200}$' then raise exception 'INVALID_PROVIDER_ATTEMPT'; end if;
 if p_scope='paid' then
  if p_recipe is not null or p_step is not null or not exists(select 1 from public.ai_request_ledger where request_id=p_request and status='reserved') then raise exception 'PROVIDER_RESERVATION_REQUIRED'; end if;
 else
  if p_recipe is null or p_step is null or not exists(select 1 from public.library_step_jobs where recipe_id=p_recipe and step_number=p_step and lease=p_request and state='processing') then raise exception 'EDITORIAL_LEASE_REQUIRED'; end if;
 end if;
 insert into public.ai_provider_attempts(scope,request_id,attempt,billing_request_id,editorial_recipe_id,editorial_step_number,endpoint,requested_model)
 values(p_scope,p_request,p_attempt,case when p_scope='paid' then p_request end,p_recipe,p_step,p_endpoint,p_model);
end; $function$;
revoke all on function public.start_provider_attempt(uuid,integer,text,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.start_provider_attempt(uuid,integer,text,text,text,text,integer) to service_role;

create function public.finish_provider_attempt(p_request uuid, p_attempt integer, p_scope text, p_metadata jsonb)
returns void language plpgsql security definer set search_path='' as $function$
declare k text; current_status text;
begin
 if p_metadata is null or jsonb_typeof(p_metadata) is distinct from 'object' or octet_length(p_metadata::text)>6000
 or (p_metadata - array['status','model','provider_request_id','provider_response_id','http_status','duration_ms','service_tier','input_tokens','output_tokens','total_tokens','cached_input_tokens','cache_write_tokens','cache_write_30m_tokens','cache_write_12h_tokens','input_text_tokens','input_image_tokens','input_audio_tokens','output_reasoning_tokens','audio_seconds','image_count','estimated_cost_usd','pricing_version'])<>'{}'::jsonb
 or not coalesce(p_metadata->>'status' in ('succeeded','incomplete','failed','unknown'),false) then raise exception 'INVALID_PROVIDER_METADATA'; end if;
 foreach k in array array['http_status','duration_ms','input_tokens','output_tokens','total_tokens','cached_input_tokens','cache_write_tokens','cache_write_30m_tokens','cache_write_12h_tokens','input_text_tokens','input_image_tokens','input_audio_tokens','output_reasoning_tokens','image_count'] loop
  if p_metadata ? k and p_metadata->k<>'null'::jsonb and (jsonb_typeof(p_metadata->k)<>'number' or (p_metadata->>k)!~ '^[0-9]{1,15}$') then raise exception 'INVALID_PROVIDER_COUNTER'; end if;
 end loop;
 foreach k in array array['audio_seconds','estimated_cost_usd'] loop
  if p_metadata ? k and p_metadata->k<>'null'::jsonb and (jsonb_typeof(p_metadata->k)<>'number' or (p_metadata->>k)!~ '^[0-9]{1,9}(\.[0-9]{1,9})?$') then raise exception 'INVALID_PROVIDER_COUNTER'; end if;
 end loop;
 foreach k in array array['model','provider_request_id','provider_response_id','service_tier','pricing_version'] loop
  if p_metadata ? k and p_metadata->k<>'null'::jsonb and (jsonb_typeof(p_metadata->k)<>'string' or (p_metadata->>k)!~ '^[a-zA-Z0-9._:-]{1,200}$') then raise exception 'INVALID_PROVIDER_IDENTIFIER'; end if;
 end loop;
 select status into current_status from public.ai_provider_attempts where scope=p_scope and request_id=p_request and attempt=p_attempt for update;
 if not found then raise exception 'PROVIDER_ATTEMPT_NOT_STARTED'; end if;
 -- A retry of the metadata write is idempotent and cannot replace a finished record.
 if current_status<>'started' then return; end if;
 update public.ai_provider_attempts set
  status=p_metadata->>'status', model=p_metadata->>'model', provider_request_id=p_metadata->>'provider_request_id', provider_response_id=p_metadata->>'provider_response_id',
  http_status=(p_metadata->>'http_status')::integer, duration_ms=(p_metadata->>'duration_ms')::bigint, service_tier=p_metadata->>'service_tier',
  input_tokens=(p_metadata->>'input_tokens')::bigint, output_tokens=(p_metadata->>'output_tokens')::bigint, total_tokens=(p_metadata->>'total_tokens')::bigint,
  cached_input_tokens=(p_metadata->>'cached_input_tokens')::bigint, cache_write_tokens=(p_metadata->>'cache_write_tokens')::bigint,
  cache_write_30m_tokens=(p_metadata->>'cache_write_30m_tokens')::bigint, cache_write_12h_tokens=(p_metadata->>'cache_write_12h_tokens')::bigint,
  input_text_tokens=(p_metadata->>'input_text_tokens')::bigint, input_image_tokens=(p_metadata->>'input_image_tokens')::bigint, input_audio_tokens=(p_metadata->>'input_audio_tokens')::bigint,
  output_reasoning_tokens=(p_metadata->>'output_reasoning_tokens')::bigint, audio_seconds=(p_metadata->>'audio_seconds')::numeric, image_count=(p_metadata->>'image_count')::integer,
  estimated_cost_usd=(p_metadata->>'estimated_cost_usd')::numeric, pricing_version=p_metadata->>'pricing_version', completed_at=now()
 where scope=p_scope and request_id=p_request and attempt=p_attempt;
end; $function$;
revoke all on function public.finish_provider_attempt(uuid,integer,text,jsonb) from public,anon,authenticated;
grant execute on function public.finish_provider_attempt(uuid,integer,text,jsonb) to service_role;
commit;
