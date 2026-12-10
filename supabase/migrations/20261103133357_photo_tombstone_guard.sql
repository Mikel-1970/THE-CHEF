-- A stale device must not upload bytes for a recipe already purged in the cloud.
alter policy recipe_photo_storage_insert on storage.objects with check (
 bucket_id='recipe-photos'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and name ~ '^[a-f0-9-]{36}/[a-f0-9]{64}/(generated|source|result|thumbnail)/[a-f0-9]{64}$'
 and not exists(
  select 1 from public.user_states s,
  lateral jsonb_array_elements_text(coalesce(s.state->'purgedRecipeIds','[]'::jsonb)) p(recipe_id)
  where s.user_id=(select auth.uid())
  and encode(extensions.digest(p.recipe_id,'sha256'),'hex')=(storage.foldername(name))[2]
 )
);
