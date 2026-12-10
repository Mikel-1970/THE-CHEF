-- Private, account-owned photos; immutable object names avoid stale CDN versions.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('recipe-photos','recipe-photos',false,8388608,array['image/jpeg','image/png','image/webp']);
create table public.recipe_photos (
 user_id uuid not null references auth.users(id) on delete cascade,
 recipe_id text not null check(length(recipe_id) between 1 and 180),
 kind text not null check(kind in ('generated','source','result','thumbnail')),
 object_path text not null,
 sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'),
 primary key(user_id,recipe_id,kind),
 check(object_path = user_id::text || '/' || encode(extensions.digest(recipe_id,'sha256'),'hex') || '/' || kind || '/' || sha256)
);
create table public.recipe_photo_choices (
 user_id uuid not null references auth.users(id) on delete cascade,
 recipe_id text not null check(length(recipe_id) between 1 and 180),
 choice text not null check(choice in ('original','result')),
 primary key(user_id,recipe_id)
);
alter table public.recipe_photos enable row level security;
alter table public.recipe_photo_choices enable row level security;
revoke all on public.recipe_photos,public.recipe_photo_choices from anon;
grant select,insert,update,delete on public.recipe_photos,public.recipe_photo_choices to authenticated;
create policy photos_read on public.recipe_photos for select to authenticated using ((select auth.uid())=user_id);
create policy photos_insert on public.recipe_photos for insert to authenticated with check (
 (select auth.uid())=user_id and not exists(select 1 from public.user_states s where s.user_id=(select auth.uid()) and coalesce(s.state->'purgedRecipeIds','[]'::jsonb) ? recipe_id));
create policy photos_update on public.recipe_photos for update to authenticated using ((select auth.uid())=user_id) with check (
 (select auth.uid())=user_id and not exists(select 1 from public.user_states s where s.user_id=(select auth.uid()) and coalesce(s.state->'purgedRecipeIds','[]'::jsonb) ? recipe_id));
create policy photos_delete on public.recipe_photos for delete to authenticated using ((select auth.uid())=user_id);
create policy photo_choices_read on public.recipe_photo_choices for select to authenticated using ((select auth.uid())=user_id);
create policy photo_choices_insert on public.recipe_photo_choices for insert to authenticated with check (
 (select auth.uid())=user_id and not exists(select 1 from public.user_states s where s.user_id=(select auth.uid()) and coalesce(s.state->'purgedRecipeIds','[]'::jsonb) ? recipe_id));
create policy photo_choices_update on public.recipe_photo_choices for update to authenticated using ((select auth.uid())=user_id) with check (
 (select auth.uid())=user_id and not exists(select 1 from public.user_states s where s.user_id=(select auth.uid()) and coalesce(s.state->'purgedRecipeIds','[]'::jsonb) ? recipe_id));
create policy photo_choices_delete on public.recipe_photo_choices for delete to authenticated using ((select auth.uid())=user_id);
create policy recipe_photo_storage_read on storage.objects for select to authenticated using (bucket_id='recipe-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy recipe_photo_storage_insert on storage.objects for insert to authenticated with check (bucket_id='recipe-photos' and (storage.foldername(name))[1]=(select auth.uid())::text and name ~ '^[a-f0-9-]{36}/[a-f0-9]{64}/(generated|source|result|thumbnail)/[a-f0-9]{64}$');
create policy recipe_photo_storage_delete on storage.objects for delete to authenticated using (bucket_id='recipe-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
-- No UPDATE policy: blobs are immutable. Pointers can be replaced by their owner.
