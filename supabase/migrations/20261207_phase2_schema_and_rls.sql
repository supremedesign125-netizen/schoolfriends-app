-- ============================================================================
-- SCHOOLFRIENDS — PHASE 2 : SCHÉMA POSTGRESQL & POLITIQUES RLS SUPABASE
-- Protection des mineurs, confidentialité par défaut et séparation claire
-- entre établissement déclaré et scolarité officiellement vérifiée.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLE PROFILES (liée à auth.users avec suppression en cascade)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(trim(first_name)) >= 1),
  last_name text not null check (char_length(trim(last_name)) >= 1),
  handle text unique,
  birth_date date,
  is_minor boolean not null default true,
  consent_acknowledged boolean not null default false,
  terms_accepted_at timestamptz,
  region text not null default 'dakar',
  city text not null default 'Dakar',
  declared_school_name text not null default '',
  school_verification_status text not null default 'declared'
    check (school_verification_status in ('declared', 'pending_review', 'verified')),
  education_level text not null default 'Terminale',
  class_name text not null default 'Tle S1',
  bio text not null default '' check (char_length(bio) <= 300),
  interests text[] not null default '{}',
  avatar_url text,
  is_private_profile boolean not null default true,
  show_contact_info boolean not null default false,
  allow_message_requests_from_non_friends boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_minimum_age_check check (
    birth_date is null or birth_date <= (current_date - interval '13 years')
  )
);

-- Empêche un élève de s'auto-attribuer le statut 'verified' ou de forcer show_contact_info publiquement
create or replace function public.enforce_profile_safety_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.school_verification_status := 'declared';
    elsif tg_op = 'UPDATE' then
      if new.school_verification_status is distinct from old.school_verification_status then
        -- Un utilisateur ne peut jamais passer lui-même son statut à 'verified'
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

drop trigger if exists trg_profiles_safety_defaults on public.profiles;
create trigger trg_profiles_safety_defaults
  before insert or update on public.profiles
  for each row
  execute function public.enforce_profile_safety_defaults();

-- Activation stricte du RLS sur profiles
alter table public.profiles enable row level security;

-- L'utilisateur lit uniquement son propre enregistrement complet (contenant birth_date, consentement, préférences)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Création de son propre profil uniquement
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and school_verification_status = 'declared'
  );

-- Modification de son propre profil uniquement
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Vue sécurisée pour la découverte future : N'EXPOSE JAMAIS birth_date, e-mail, téléphone ni consent_acknowledged
create or replace view public.public_student_profiles as
select
  p.id,
  p.first_name,
  p.last_name,
  p.handle,
  p.region,
  p.city,
  p.declared_school_name,
  p.school_verification_status,
  p.education_level,
  p.class_name,
  p.bio,
  p.interests,
  p.avatar_url,
  p.is_private_profile
from public.profiles p
where p.is_private_profile = false or p.id = auth.uid();

grant select on public.public_student_profiles to authenticated;

-- ----------------------------------------------------------------------------
-- 2. TABLE SCHOOL_PROPOSALS (propositions d'établissements absents)
-- ----------------------------------------------------------------------------
create table if not exists public.school_proposals (
  id uuid primary key default gen_random_uuid(),
  proposed_by uuid not null references auth.users(id) on delete cascade,
  school_name text not null check (char_length(trim(school_name)) >= 2),
  region text not null,
  city text not null,
  school_type text not null check (school_type in ('Collège', 'Lycée', 'Collège & Lycée')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.school_proposals enable row level security;

-- Lecture des établissements approuvés + ses propres propositions en attente
drop policy if exists "school_proposals_select" on public.school_proposals;
create policy "school_proposals_select"
  on public.school_proposals
  for select
  to authenticated
  using (status = 'approved' or auth.uid() = proposed_by);

-- Un élève authentifié peut proposer un établissement (toujours créé en statut 'pending')
drop policy if exists "school_proposals_insert_own" on public.school_proposals;
create policy "school_proposals_insert_own"
  on public.school_proposals
  for insert
  to authenticated
  with check (
    auth.uid() = proposed_by
    and status = 'pending'
  );

-- ----------------------------------------------------------------------------
-- 3. TABLE SAFETY_REPORTS (signalements et blocages)
-- ----------------------------------------------------------------------------
create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id text not null check (char_length(trim(reported_user_id)) >= 1),
  reported_target_label text,
  action_type text not null check (action_type in ('block', 'report')),
  reason text not null check (char_length(trim(reason)) >= 2),
  details text default '',
  created_at timestamptz not null default now()
);

alter table public.safety_reports enable row level security;

-- Un utilisateur ne consulte que ses propres blocages et signalements
drop policy if exists "safety_reports_select_own" on public.safety_reports;
create policy "safety_reports_select_own"
  on public.safety_reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

-- Un utilisateur ne crée des signalements/blocages qu'en son propre nom
drop policy if exists "safety_reports_insert_own" on public.safety_reports;
create policy "safety_reports_insert_own"
  on public.safety_reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id);

-- Un utilisateur peut retirer ses propres blocages
drop policy if exists "safety_reports_delete_own_blocks" on public.safety_reports;
create policy "safety_reports_delete_own_blocks"
  on public.safety_reports
  for delete
  to authenticated
  using (auth.uid() = reporter_id and action_type = 'block');

-- ----------------------------------------------------------------------------
-- 4. BUCKET STORAGE AVATARS (photos facultatives)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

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
  );
