-- =====================================================================
-- Forge — database schema for Supabase
-- Run this whole file once in Supabase: SQL Editor → New query → Run.
-- It is safe to re-run: every object is created with IF NOT EXISTS or
-- replaced.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Profiles (one per auth user). New sign-ups are "pending" until an
-- admin approves their application. The very first user becomes admin.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name     text check (char_length(full_name) <= 80),
  headline      text check (char_length(headline) <= 120),
  bio           text check (char_length(bio) <= 1000),
  building      text check (char_length(building) <= 200),
  dream         text check (char_length(dream) <= 500),
  location      text check (char_length(location) <= 80),
  linkedin_url  text check (linkedin_url is null or linkedin_url ~* '^https://'),
  website       text check (website is null or website ~* '^https://'),
  avatar_url    text,
  cover_url     text,
  tags          text[] not null default '{}',
  application   text check (char_length(application) <= 2000),
  status        text not null default 'pending' check (status in ('pending','member','rejected')),
  is_admin      boolean not null default false,
  onboarded     boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Added after launch (safe to re-run).
alter table public.profiles add column if not exists cover_url text;
-- OG badge: every accepted member gets a permanent member number, in the order they were accepted.
-- The first 100 (member_number <= 100) are OG. Numbers are never reused or reassigned.
alter table public.profiles add column if not exists member_number int;
create unique index if not exists profiles_member_number_key on public.profiles (member_number);


create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'member');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and is_admin);
$$;

-- Create a profile row whenever someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean;
begin
  select not exists (select 1 from profiles) into first_user;
  insert into profiles (id, full_name, avatar_url, status, is_admin)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url',
    case when first_user then 'member' else 'pending' end,
    first_user
  ) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Members cannot promote themselves, approve their own application, or change their member number.
-- (Requests without a signed-in user, such as the SQL editor, are trusted.)
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status        := old.status;
    new.is_admin      := old.is_admin;
    new.member_number := old.member_number;
  end if;
  return new;
end $$;

drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create or replace function public.assign_member_number() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'member' and new.member_number is null then
    perform pg_advisory_xact_lock(hashtext('forge_member_number'));
    select coalesce(max(member_number), 0) + 1 into new.member_number from profiles;
  end if;
  return new;
end $$;

-- Named to run after guard_profile (triggers fire in name order).
drop trigger if exists zz_assign_member_number on public.profiles;
create trigger zz_assign_member_number before insert or update of status on public.profiles
  for each row execute function public.assign_member_number();

-- Number existing members by when they joined.
with ranked as (
  select id, row_number() over (order by created_at, id) + coalesce((select max(member_number) from public.profiles), 0) as n
  from public.profiles where status = 'member' and member_number is null
)
update public.profiles p set member_number = r.n from ranked r where p.id = r.id;

alter table public.profiles enable row level security;
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (
  id = auth.uid() or public.is_admin() or (public.is_member() and status = 'member')
);
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------
-- Posts: text posts, reels, videos and project showcases.
-- ---------------------------------------------------------------------
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles(id) on delete cascade,
  kind        text not null default 'post' check (kind in ('post','reel','video','project')),
  body        text check (char_length(body) <= 5000),
  title       text check (char_length(title) <= 120),
  stage       text check (stage in ('Idea','Building','Launched','Revenue','Raising')),
  link        text check (link is null or link ~* '^https://'),
  media_url   text,
  media_type  text check (media_type in ('image','video')),
  created_at  timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_kind_idx on public.posts (kind, created_at desc);

create table if not exists public.likes (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

alter table public.posts    enable row level security;
alter table public.likes    enable row level security;
alter table public.comments enable row level security;

drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select using (public.is_member());
drop policy if exists "posts insert" on public.posts;
create policy "posts insert" on public.posts for insert with check (public.is_member() and author_id = auth.uid());
drop policy if exists "posts update" on public.posts;
create policy "posts update" on public.posts for update using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists "posts delete" on public.posts;
create policy "posts delete" on public.posts for delete using (author_id = auth.uid() or public.is_admin());

drop policy if exists "likes read" on public.likes;
create policy "likes read" on public.likes for select using (public.is_member());
drop policy if exists "likes insert" on public.likes;
create policy "likes insert" on public.likes for insert with check (public.is_member() and user_id = auth.uid());
drop policy if exists "likes delete" on public.likes;
create policy "likes delete" on public.likes for delete using (user_id = auth.uid());

drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments for select using (public.is_member());
drop policy if exists "comments insert" on public.comments;
create policy "comments insert" on public.comments for insert with check (public.is_member() and author_id = auth.uid());
drop policy if exists "comments delete" on public.comments;
create policy "comments delete" on public.comments for delete using (author_id = auth.uid() or public.is_admin());

-- Feed view with counts (respects RLS of the underlying tables).
create or replace view public.post_feed with (security_invoker = true) as
select p.*,
  (select count(*) from public.likes l where l.post_id = p.id)::int    as like_count,
  (select count(*) from public.comments c where c.post_id = p.id)::int as comment_count,
  exists (select 1 from public.likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked
from public.posts p;

-- ---------------------------------------------------------------------
-- Connections between members (request → accept).
-- ---------------------------------------------------------------------
create table if not exists public.connections (
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted')),
  created_at   timestamptz not null default now(),
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
alter table public.connections enable row level security;
drop policy if exists "connections read" on public.connections;
create policy "connections read" on public.connections for select using (auth.uid() in (requester_id, addressee_id));
drop policy if exists "connections insert" on public.connections;
create policy "connections insert" on public.connections for insert with check (public.is_member() and requester_id = auth.uid() and status = 'pending');
drop policy if exists "connections accept" on public.connections;
create policy "connections accept" on public.connections for update using (addressee_id = auth.uid()) with check (addressee_id = auth.uid());
drop policy if exists "connections delete" on public.connections;
create policy "connections delete" on public.connections for delete using (auth.uid() in (requester_id, addressee_id));

-- ---------------------------------------------------------------------
-- Private messaging: direct messages and group chats.
-- Only members of a conversation can read or write its messages.
-- ---------------------------------------------------------------------
create table if not exists public.conversations (
  id              uuid primary key default gen_random_uuid(),
  is_group        boolean not null default false,
  name            text check (char_length(name) <= 80),
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  role            text not null default 'member' check (role in ('owner','member')),
  joined_at       timestamptz not null default now(),
  last_read_at    timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index if not exists cm_user_idx on public.conversation_members (user_id);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references public.profiles(id) on delete cascade,
  body            text check (char_length(body) <= 4000),
  media_url       text,
  media_type      text check (media_type in ('image','video')),
  created_at      timestamptz not null default now(),
  check (body is not null or media_url is not null)
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at desc);

create or replace function public.is_conv_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = cid and user_id = auth.uid());
$$;

alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;

drop policy if exists "conv read" on public.conversations;
create policy "conv read" on public.conversations for select using (public.is_conv_member(id));
drop policy if exists "conv rename" on public.conversations;
create policy "conv rename" on public.conversations for update using (public.is_conv_member(id) and is_group) with check (public.is_conv_member(id));

drop policy if exists "cm read" on public.conversation_members;
create policy "cm read" on public.conversation_members for select using (public.is_conv_member(conversation_id));
drop policy if exists "cm update own" on public.conversation_members;
create policy "cm update own" on public.conversation_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "cm leave" on public.conversation_members;
create policy "cm leave" on public.conversation_members for delete using (user_id = auth.uid());

drop policy if exists "msg read" on public.messages;
create policy "msg read" on public.messages for select using (public.is_conv_member(conversation_id));
drop policy if exists "msg send" on public.messages;
create policy "msg send" on public.messages for insert with check (
  sender_id = auth.uid() and public.is_member() and public.is_conv_member(conversation_id)
);
drop policy if exists "msg delete own" on public.messages;
create policy "msg delete own" on public.messages for delete using (sender_id = auth.uid());

create or replace function public.touch_conversation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update conversations set last_message_at = new.created_at where id = new.conversation_id;
  update conversation_members set last_read_at = new.created_at
    where conversation_id = new.conversation_id and user_id = new.sender_id;
  return new;
end $$;
drop trigger if exists touch_conversation on public.messages;
create trigger touch_conversation after insert on public.messages
  for each row execute function public.touch_conversation();

-- Open (or create) the direct-message conversation with another member.
create or replace function public.get_or_create_dm(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if not is_member() then raise exception 'Only approved members can message'; end if;
  if other = auth.uid() then raise exception 'You cannot message yourself'; end if;
  if not exists (select 1 from profiles where id = other and status = 'member') then
    raise exception 'That member does not exist';
  end if;
  select c.id into cid from conversations c
    join conversation_members a on a.conversation_id = c.id and a.user_id = auth.uid()
    join conversation_members b on b.conversation_id = c.id and b.user_id = other
    where not c.is_group limit 1;
  if cid is null then
    insert into conversations (is_group, created_by) values (false, auth.uid()) returning id into cid;
    insert into conversation_members (conversation_id, user_id, role)
      values (cid, auth.uid(), 'owner'), (cid, other, 'member');
  end if;
  return cid;
end $$;

-- Create a group chat with a name and a list of members.
create or replace function public.create_group(group_name text, member_ids uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if not is_member() then raise exception 'Only approved members can create groups'; end if;
  if coalesce(trim(group_name), '') = '' then raise exception 'Give the group a name'; end if;
  insert into conversations (is_group, name, created_by) values (true, trim(group_name), auth.uid()) returning id into cid;
  insert into conversation_members (conversation_id, user_id, role) values (cid, auth.uid(), 'owner');
  insert into conversation_members (conversation_id, user_id)
    select cid, p.id from profiles p
    where p.id = any(member_ids) and p.status = 'member' and p.id <> auth.uid()
    on conflict do nothing;
  return cid;
end $$;

-- Add people to a group you are in.
create or replace function public.add_group_members(cid uuid, member_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_conv_member(cid) then raise exception 'Not a member of this chat'; end if;
  if not exists (select 1 from conversations where id = cid and is_group) then raise exception 'Not a group'; end if;
  insert into conversation_members (conversation_id, user_id)
    select cid, p.id from profiles p where p.id = any(member_ids) and p.status = 'member'
    on conflict do nothing;
end $$;

-- Inbox: my conversations with last message, unread count and members.
create or replace function public.my_conversations()
returns table (
  id uuid, is_group boolean, name text, last_message_at timestamptz,
  last_body text, last_sender uuid, unread int, members jsonb
)
language sql stable security definer set search_path = public as $$
  select c.id, c.is_group, c.name, c.last_message_at,
    lm.body, lm.sender_id,
    (select count(*) from messages m where m.conversation_id = c.id
       and m.created_at > me.last_read_at and m.sender_id <> auth.uid())::int,
    (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'full_name', p.full_name, 'username', p.username,
        'avatar_url', p.avatar_url, 'headline', p.headline)), '[]'::jsonb)
       from conversation_members cm join profiles p on p.id = cm.user_id
       where cm.conversation_id = c.id)
  from conversation_members me
  join conversations c on c.id = me.conversation_id
  left join lateral (
    select body, sender_id from messages m where m.conversation_id = c.id
    order by created_at desc limit 1
  ) lm on true
  where me.user_id = auth.uid()
  order by c.last_message_at desc;
$$;

-- ---------------------------------------------------------------------
-- Storage: avatars and post/message media. Files live under a folder
-- named after the uploader's user id.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880,  array['image/png','image/jpeg','image/webp','image/gif']),
  ('media',   'media',   true, 52428800, array['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "forge upload own" on storage.objects;
create policy "forge upload own" on storage.objects for insert to authenticated with check (
  bucket_id in ('avatars','media') and (storage.foldername(name))[1] = auth.uid()::text
);
-- Members can list their own uploaded files (for data export and account deletion).
drop policy if exists "forge read own" on storage.objects;
create policy "forge read own" on storage.objects for select to authenticated using (
  bucket_id in ('avatars','media') and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "forge update own" on storage.objects;
create policy "forge update own" on storage.objects for update to authenticated using (
  bucket_id in ('avatars','media') and (storage.foldername(name))[1] = auth.uid()::text
);
drop policy if exists "forge delete own" on storage.objects;
create policy "forge delete own" on storage.objects for delete to authenticated using (
  bucket_id in ('avatars','media') and (storage.foldername(name))[1] = auth.uid()::text
);

-- ---------------------------------------------------------------------
-- Realtime: live messages, posts, likes and comments.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['messages','posts','likes','comments','conversation_members'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- API access: newer Supabase projects don't expose new tables to the API
-- automatically. Signed-in users get table access (row-level security
-- above still decides which rows); anonymous visitors get none.
-- ---------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke all on all tables in schema public from anon;
revoke execute on function public.my_conversations(), public.get_or_create_dm(uuid),
  public.create_group(text, uuid[]), public.add_group_members(uuid, uuid[]) from anon, public;
-- Let a signed-in member permanently delete their own account.
-- Deleting the auth user cascades to their profile, posts, comments, likes, connections,
-- group memberships and messages. (Their uploaded files are removed by the app first.)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------
-- Reports: members flag posts, comments or other members for admins to review.
-- The database fills in who was reported and a copy of the content, so the
-- evidence survives even if the author deletes it.
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid not null references public.profiles(id) on delete cascade,
  target_type    text not null check (target_type in ('post','comment','member')),
  target_id      uuid not null,
  target_user    uuid references public.profiles(id) on delete cascade,
  reason         text not null check (reason in ('spam','scam','harassment','inappropriate','fake','other')),
  details        text check (char_length(details) <= 1000),
  snapshot       text,
  snapshot_media text,
  status         text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at     timestamptz not null default now(),
  resolved_at    timestamptz,
  resolved_by    uuid references public.profiles(id) on delete set null
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
-- One open report per person per thing.
create unique index if not exists reports_one_open on public.reports (reporter_id, target_type, target_id) where status = 'open';

create or replace function public.fill_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.reporter_id := auth.uid();
  new.status := 'open'; new.created_at := now(); new.resolved_at := null; new.resolved_by := null;
  new.snapshot := null; new.snapshot_media := null; new.target_user := null;
  if new.target_type = 'post' then
    select author_id, left(concat_ws(E'\n', title, body), 2000), media_url
      into new.target_user, new.snapshot, new.snapshot_media from posts where id = new.target_id;
  elsif new.target_type = 'comment' then
    select author_id, left(body, 2000) into new.target_user, new.snapshot from comments where id = new.target_id;
  else
    select id into new.target_user from profiles where id = new.target_id;
  end if;
  if new.target_user is null then raise exception 'That no longer exists.'; end if;
  if new.target_user = auth.uid() then raise exception 'You can''t report yourself.'; end if;
  return new;
end $$;
drop trigger if exists fill_report on public.reports;
create trigger fill_report before insert on public.reports for each row execute function public.fill_report();

alter table public.reports enable row level security;
drop policy if exists "reports insert" on public.reports;
create policy "reports insert" on public.reports for insert with check (public.is_member() and reporter_id = auth.uid());
drop policy if exists "reports read" on public.reports;
create policy "reports read" on public.reports for select using (public.is_admin() or reporter_id = auth.uid());
drop policy if exists "reports review" on public.reports;
create policy "reports review" on public.reports for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "reports delete" on public.reports;
create policy "reports delete" on public.reports for delete using (public.is_admin());
grant select, insert, update, delete on public.reports to authenticated;
revoke all on public.reports from anon;
