-- Private storage for the learner's own 3A listening clips. Run after 0001_sync.sql.
-- Only a signed-in, allowed account can open them, and only inside its own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('clips', 'clips', false, 20971520, array['audio/mpeg']) on conflict (id) do nothing;
create policy "read own clips" on storage.objects for select to authenticated
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_allowed());
create policy "add own clips" on storage.objects for insert to authenticated
  with check (bucket_id = 'clips' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_allowed());
