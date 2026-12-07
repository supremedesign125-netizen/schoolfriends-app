-- ============================================================================
-- SCHOOLFRIENDS — PHASE 3 : DÉCOUVERTE, AMITIÉS, FIL, GROUPES & MESSAGERIE
-- Migration incrémentale (s'ajoute à 20261207_phase2_schema_and_rls.sql)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. FONCTIONS UTILITAIRES DE SÉCURITÉ (BLOCAGES & AMITIÉS)
-- ----------------------------------------------------------------------------
create or replace function public.is_blocked_between(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.safety_reports sr
    where sr.action_type = 'block'
      and (
        (sr.reporter_id = user_a and sr.reported_user_id = user_b::text)
        or (sr.reporter_id = user_b and sr.reported_user_id = user_a::text)
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 1. TABLE FRIENDSHIPS (relations et demandes d'amitié)
-- ----------------------------------------------------------------------------
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_no_self check (requester_id <> addressee_id)
);

create unique index if not exists idx_friendships_unique_pair
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create index if not exists idx_friendships_requester on public.friendships (requester_id);
create index if not exists idx_friendships_addressee on public.friendships (addressee_id);

create or replace function public.touch_friendships_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_friendships_updated_at on public.friendships;
create trigger trg_friendships_updated_at
  before update on public.friendships
  for each row
  execute function public.touch_friendships_updated_at();

alter table public.friendships enable row level security;

drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own"
  on public.friendships
  for select
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "friendships_insert_own" on public.friendships;
create policy "friendships_insert_own"
  on public.friendships
  for insert
  to authenticated
  with check (
    auth.uid() = requester_id
    and status = 'pending'
    and not public.is_blocked_between(requester_id, addressee_id)
  );

drop policy if exists "friendships_update_participant" on public.friendships;
create policy "friendships_update_participant"
  on public.friendships
  for update
  to authenticated
  using (auth.uid() = addressee_id or auth.uid() = requester_id)
  with check (
    (auth.uid() = addressee_id or auth.uid() = requester_id)
    and not public.is_blocked_between(requester_id, addressee_id)
  );

drop policy if exists "friendships_delete_participant" on public.friendships;
create policy "friendships_delete_participant"
  on public.friendships
  for delete
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create or replace function public.are_friends(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and (
        (f.requester_id = user_a and f.addressee_id = user_b)
        or (f.requester_id = user_b and f.addressee_id = user_a)
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. TABLE POSTS & POST_LIKES (fil d'actualité scolaire)
-- ----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 1000),
  image_url text,
  region text,
  created_at timestamptz not null default now()
);

create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_posts_author on public.posts (author_id);

alter table public.posts enable row level security;

drop policy if exists "posts_select_visible" on public.posts;
create policy "posts_select_visible"
  on public.posts
  for select
  to authenticated
  using (not public.is_blocked_between(auth.uid(), author_id));

drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own"
  on public.posts
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own"
  on public.posts
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own"
  on public.posts
  for delete
  to authenticated
  using (auth.uid() = author_id);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_likes enable row level security;

drop policy if exists "post_likes_select_all" on public.post_likes;
create policy "post_likes_select_all"
  on public.post_likes
  for select
  to authenticated
  using (true);

drop policy if exists "post_likes_insert_own" on public.post_likes;
create policy "post_likes_insert_own"
  on public.post_likes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "post_likes_delete_own" on public.post_likes;
create policy "post_likes_delete_own"
  on public.post_likes
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. TABLES STUDY_GROUPS & GROUP_MEMBERS (communautés & futurs établissements)
-- ----------------------------------------------------------------------------
create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 120),
  description text not null default '' check (char_length(description) <= 400),
  region text not null default 'dakar',
  category text not null default 'Révision'
    check (category in ('Classe', 'Sport', 'Révision', 'Orientation')),
  future_school_name text,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.study_groups enable row level security;

drop policy if exists "study_groups_select_all" on public.study_groups;
create policy "study_groups_select_all"
  on public.study_groups
  for select
  to authenticated
  using (true);

drop policy if exists "study_groups_insert_own" on public.study_groups;
create policy "study_groups_insert_own"
  on public.study_groups
  for insert
  to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "study_groups_update_own" on public.study_groups;
create policy "study_groups_update_own"
  on public.study_groups
  for update
  to authenticated
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

drop policy if exists "study_groups_delete_own" on public.study_groups;
create policy "study_groups_delete_own"
  on public.study_groups
  for delete
  to authenticated
  using (auth.uid() = created_by);

create table if not exists public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.group_members enable row level security;

drop policy if exists "group_members_select_all" on public.group_members;
create policy "group_members_select_all"
  on public.group_members
  for select
  to authenticated
  using (true);

drop policy if exists "group_members_insert_own" on public.group_members;
create policy "group_members_insert_own"
  on public.group_members
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "group_members_delete_own" on public.group_members;
create policy "group_members_delete_own"
  on public.group_members
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. TABLE MESSAGES (messagerie privée + demandes filtrées + Realtime)
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 2000),
  is_message_request boolean not null default true,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint messages_no_self check (sender_id <> recipient_id)
);

create index if not exists idx_messages_participants
  on public.messages (sender_id, recipient_id, created_at desc);

-- Calcul côté serveur du statut "demande de message" selon la relation d'amitié
create or replace function public.enforce_message_request_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.is_message_request := not public.are_friends(new.sender_id, new.recipient_id);
  return new;
end;
$$;

drop trigger if exists trg_messages_request_flag on public.messages;
create trigger trg_messages_request_flag
  before insert on public.messages
  for each row
  execute function public.enforce_message_request_flag();

alter table public.messages enable row level security;

drop policy if exists "messages_select_participant" on public.messages;
create policy "messages_select_participant"
  on public.messages
  for select
  to authenticated
  using (
    (auth.uid() = sender_id or auth.uid() = recipient_id)
    and not public.is_blocked_between(sender_id, recipient_id)
  );

drop policy if exists "messages_insert_sender" on public.messages;
create policy "messages_insert_sender"
  on public.messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and not public.is_blocked_between(sender_id, recipient_id)
  );

drop policy if exists "messages_update_recipient" on public.messages;
create policy "messages_update_recipient"
  on public.messages
  for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

drop policy if exists "messages_delete_participant" on public.messages;
create policy "messages_delete_participant"
  on public.messages
  for delete
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

-- Activation idempotente de Supabase Realtime sur public.messages
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
