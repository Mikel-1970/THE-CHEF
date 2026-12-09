-- Editorial recipes shared with registered account holders, never with visitors.
create table if not exists public.registered_catalog_recipes (
  recipe_id text primary key,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  constraint registered_catalog_recipe_id_matches check (
    jsonb_typeof(payload) = 'object'
    and (payload->>'id') is not null
    and payload->>'id' = recipe_id
  )
);
alter table public.registered_catalog_recipes enable row level security;
revoke all on public.registered_catalog_recipes from public, anon, authenticated;
grant select on public.registered_catalog_recipes to authenticated;
grant all on public.registered_catalog_recipes to service_role;
create policy registered_catalog_read on public.registered_catalog_recipes
  for select to authenticated
  using ((select auth.uid()) is not null
     and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');
