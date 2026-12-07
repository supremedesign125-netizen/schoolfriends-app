-- ============================================================================
-- SCHOOLFRIENDS — PHASE 4 : MODÉRATION, RÔLES RBAC & STOCKAGE MÉDIAS
-- Migration incrémentale (s'ajoute aux migrations des Phases 2 et 3)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLE USER_ROLES & CONTRÔLE D'ACCÈS RBAC
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'moderator', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_user_roles_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_user_roles_updated_at on public.user_roles;
create trigger trg_user_roles_updated_at
  before update on public.user_roles
  for each row
  execute function public.touch_user_roles_updated_at();

-- Attribution automatique du rôle 'student' par défaut lors de la création de profil/compte
create or replace function public.assign_default_student_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, 'student')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_profiles_assign_default_role on public.profiles;
create trigger trg_profiles_assign_default_role
  after insert on public.profiles
  for each row
  execute function public.assign_default_student_role();

-- Trigger complémentaire sur auth.users si les privilèges du projet l'autorisent
do $$
begin
  drop trigger if exists trg_auth_users_assign_default_role on auth.users;
  create trigger trg_auth_users_assign_default_role
    after insert on auth.users
    for each row
    execute function public.assign_default_student_role();
exception
  when insufficient_privilege then
    null;
end $$;

-- Initialiser le rôle 'student' pour les utilisateurs existants sans entrée
insert into public.user_roles (user_id, role)
select p.id, 'student'
from public.profiles p
on conflict (user_id) do nothing;

-- Fonction helper sécurisée pour vérifier si un utilisateur est modérateur ou admin
create or replace function public.is_moderator_or_admin(check_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = check_user_id
      and ur.role in ('moderator', 'admin')
  );
$$;

grant execute on function public.is_moderator_or_admin(uuid) to authenticated;

alter table public.user_roles enable row level security;

-- Chaque utilisateur authentifié peut consulter uniquement son propre rôle
drop policy if exists "user_roles_select_own" on public.user_roles;
create policy "user_roles_select_own"
  on public.user_roles
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Interdiction stricte aux utilisateurs ordinaires de s'insérer, modifier ou supprimer un rôle
drop policy if exists "user_roles_deny_insert" on public.user_roles;
create policy "user_roles_deny_insert"
  on public.user_roles
  for insert
  to authenticated
  with check (false);

drop policy if exists "user_roles_deny_update" on public.user_roles;
create policy "user_roles_deny_update"
  on public.user_roles
  for update
  to authenticated
  using (false)
  with check (false);

drop policy if exists "user_roles_deny_delete" on public.user_roles;
create policy "user_roles_deny_delete"
  on public.user_roles
  for delete
  to authenticated
  using (false);

-- ----------------------------------------------------------------------------
-- 2. MISE À JOUR DES POLITIQUES RLS SUR SCHOOL_PROPOSALS (MODÉRATION)
-- ----------------------------------------------------------------------------
alter table public.school_proposals
  add column if not exists moderator_notes text default '',
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

drop policy if exists "school_proposals_select" on public.school_proposals;
create policy "school_proposals_select"
  on public.school_proposals
  for select
  to authenticated
  using (
    status = 'approved'
    or auth.uid() = proposed_by
    or public.is_moderator_or_admin(auth.uid())
  );

drop policy if exists "school_proposals_update_moderator" on public.school_proposals;
create policy "school_proposals_update_moderator"
  on public.school_proposals
  for update
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (
    public.is_moderator_or_admin(auth.uid())
    and status in ('pending', 'approved', 'rejected')
  );

-- ----------------------------------------------------------------------------
-- 3. MISE À JOUR DES POLITIQUES RLS SUR SAFETY_REPORTS (SUIVI MODÉRATION)
-- ----------------------------------------------------------------------------
alter table public.safety_reports
  add column if not exists status text not null default 'open'
    check (status in ('open', 'reviewed', 'resolved')),
  add column if not exists moderator_notes text default '',
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

-- Force le statut initial à 'open' lors de la création d'un signalement par un élève
create or replace function public.enforce_safety_report_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.status := 'open';
      new.moderator_notes := '';
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_safety_reports_defaults on public.safety_reports;
create trigger trg_safety_reports_defaults
  before insert on public.safety_reports
  for each row
  execute function public.enforce_safety_report_defaults();

drop policy if exists "safety_reports_select_own" on public.safety_reports;
create policy "safety_reports_select_own"
  on public.safety_reports
  for select
  to authenticated
  using (
    auth.uid() = reporter_id
    or public.is_moderator_or_admin(auth.uid())
  );

drop policy if exists "safety_reports_update_moderator" on public.safety_reports;
create policy "safety_reports_update_moderator"
  on public.safety_reports
  for update
  to authenticated
  using (public.is_moderator_or_admin(auth.uid()))
  with check (
    public.is_moderator_or_admin(auth.uid())
    and status in ('open', 'reviewed', 'resolved')
  );

-- ----------------------------------------------------------------------------
-- 4. VÉRIFICATION SCOLAIRE PAR MODÉRATEUR UNIQUEMENT (SANS EXPOSER DE PII)
-- ----------------------------------------------------------------------------
create or replace function public.enforce_profile_safety_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role text;
begin
  caller_role := current_setting('request.jwt.claim.role', true);
  if caller_role is distinct from 'service_role'
     and not public.is_moderator_or_admin(auth.uid()) then
    if tg_op = 'INSERT' then
      new.school_verification_status := 'declared';
    elsif tg_op = 'UPDATE' then
      if new.school_verification_status is distinct from old.school_verification_status then
        if new.school_verification_status = 'verified' then
          new.school_verification_status := old.school_verification_status;
        end if;
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- RPC dédiée aux modérateurs/admins pour valider un statut scolaire sans lire birth_date
create or replace function public.moderate_school_verification(
  target_user_id uuid,
  new_status text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_moderator_or_admin(auth.uid()) then
    raise exception 'Accès refusé : rôle modérateur ou administrateur requis.';
  end if;

  if new_status not in ('declared', 'pending_review', 'verified') then
    raise exception 'Statut de vérification scolaire invalide.';
  end if;

  update public.profiles
  set school_verification_status = new_status,
      updated_at = now()
  where id = target_user_id;

  return found;
end;
$$;

grant execute on function public.moderate_school_verification(uuid, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 5. STORAGE BUCKETS & RLS (AVATARS + POST-IMAGES)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_user_upload_own" on storage.objects;
create policy "avatars_user_upload_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_user_update_own" on storage.objects;
create policy "avatars_user_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_user_delete_own" on storage.objects;
create policy "avatars_user_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-images',
  'post-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post_images_public_read" on storage.objects;
create policy "post_images_public_read"
  on storage.objects
  for select
  using (bucket_id = 'post-images');

drop policy if exists "post_images_user_upload_own" on storage.objects;
create policy "post_images_user_upload_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "post_images_user_update_own" on storage.objects;
create policy "post_images_user_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "post_images_user_delete_own" on storage.objects;
create policy "post_images_user_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
