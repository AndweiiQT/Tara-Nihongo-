-- Tara, Nihongo! private sync. Run once in a new Supabase project.
-- After signing in for the first time, add your own user id (see docs/DEPLOY.md):
--   insert into public.allowed_users (user_id) values ('YOUR-USER-ID');

create table public.allowed_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.allowed_users enable row level security;
-- No policies: nobody can read or change this table through the app.

create function public.is_allowed() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.allowed_users where user_id = (select auth.uid())) $$;
revoke all on function public.is_allowed() from public;
grant execute on function public.is_allowed() to authenticated;

-- Everything the learner does is an event that is added and never edited.
-- Devices can study offline and merge later without overwriting each other.
create table public.events (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  device_id uuid not null,
  type text not null check (char_length(type) between 1 and 60),
  item_id text not null check (char_length(item_id) between 1 and 120),
  payload jsonb not null default '{}'::jsonb check (pg_column_size(payload) < 65536),
  happened_at timestamptz not null,
  server_seq bigint generated always as identity
);
create index events_pull on public.events (user_id, server_seq);
alter table public.events enable row level security;
create policy "read own events" on public.events for select to authenticated
  using (user_id = (select auth.uid()) and public.is_allowed());
create policy "add own events" on public.events for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_allowed());
revoke all on public.events from anon, authenticated;
grant select, insert on public.events to authenticated;

-- Settings: the newest change wins.
create table public.settings (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 60),
  value jsonb not null,
  updated_at timestamptz not null,
  primary key (user_id, key)
);
alter table public.settings enable row level security;
create policy "own settings" on public.settings for all to authenticated
  using (user_id = (select auth.uid()) and public.is_allowed())
  with check (user_id = (select auth.uid()) and public.is_allowed());
revoke all on public.settings from anon, authenticated;
grant select, insert, update on public.settings to authenticated;

create function public.keep_newest_setting() returns trigger
language plpgsql set search_path = ''
as $$ begin if new.updated_at <= old.updated_at then return null; end if; return new; end $$;
create trigger keep_newest_setting before update on public.settings
  for each row execute function public.keep_newest_setting();

-- Private lesson files (lesson JSON and generated audio). Never book PDFs or publisher audio.
insert into storage.buckets (id, name, public) values ('lessons', 'lessons', false)
  on conflict (id) do nothing;
create policy "read lesson files" on storage.objects for select to authenticated
  using (bucket_id = 'lessons' and public.is_allowed());
