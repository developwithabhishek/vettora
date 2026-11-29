-- =============================================================================
-- Vettora schema
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.profiles (
  id        uuid primary key references auth.users on delete cascade,
  role      text not null default 'candidate' check (role in ('candidate', 'hr', 'admin')),
  full_name text
);

create table public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  domain      text,
  status      text default 'pending',
  verified_at timestamptz
);

create table public.org_members (
  org_id  uuid references public.organizations,
  user_id uuid references auth.users
);

create table public.offers (
  id                 uuid primary key default gen_random_uuid(),
  offer_code         text unique,
  candidate_id       uuid references auth.users,
  org_id             uuid references public.organizations,
  source             text check (source in ('issued', 'uploaded')),
  role_title         text,
  ctc                numeric,
  fixed              numeric,
  variable           numeric,
  status             text default 'offered',
  verification_level text default 'unverified',
  doc_path           text,
  doc_sha256         text,
  normalized_text    text,
  extracted          jsonb,
  signature          text,
  created_at         timestamptz default now()
);

create table public.offer_events (
  id          uuid primary key default gen_random_uuid(),
  offer_id    uuid references public.offers,
  from_status text,
  to_status   text,
  created_at  timestamptz default now()
);

create table public.verification_checks (
  id         uuid primary key default gen_random_uuid(),
  offer_id   uuid references public.offers,
  check_type text,
  result     text check (result in ('pass', 'fail', 'indicator')),
  detail     jsonb,
  created_at timestamptz default now()
);

create table public.issuer_confirmations (
  id             uuid primary key default gen_random_uuid(),
  offer_id       uuid references public.offers,
  token_hash     text,
  sent_to        text,
  status         text default 'pending',
  field_snapshot jsonb,
  confirmed_at   timestamptz
);

create table public.consent_requests (
  id             uuid primary key default gen_random_uuid(),
  offer_id       uuid references public.offers,
  requester_id   uuid references auth.users,
  fields         text[],
  purpose        text,
  duration_hours int,
  status         text default 'pending',
  created_at     timestamptz default now()
);

create table public.consent_grants (
  id         uuid primary key default gen_random_uuid(),
  offer_id   uuid references public.offers,
  grantee_id uuid references auth.users,
  fields     text[],
  purpose    text,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz default now()
);

create table public.access_log (
  id          uuid primary key default gen_random_uuid(),
  offer_id    uuid references public.offers,
  grant_id    uuid,
  accessor_id uuid,
  fields      text[],
  created_at  timestamptz default now()
);

create table public.fraud_reports (
  id           uuid primary key default gen_random_uuid(),
  reporter_id  uuid references auth.users,
  subject_type text,
  subject_id   text,
  description  text,
  status       text default 'open',
  created_at   timestamptz default now()
);

create table public.evidence (
  id        uuid primary key default gen_random_uuid(),
  report_id uuid references public.fraud_reports,
  path      text,
  sha256    text
);

create table public.case_decisions (
  id         uuid primary key default gen_random_uuid(),
  report_id  uuid references public.fraud_reports,
  decision   text,
  reasoning  text,
  decided_by uuid,
  created_at timestamptz default now()
);

create table public.appeals (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid references public.fraud_reports,
  explanation text,
  created_at  timestamptz default now()
);

create table public.blacklist_entries (
  id           uuid primary key default gen_random_uuid(),
  subject_type text,
  subject_id   text,
  case_id      uuid,
  status       text,
  created_at   timestamptz default now()
);

create table public.audit_log (
  id         bigserial primary key,
  actor      uuid,
  action     text,
  entity     text,
  payload    jsonb,
  prev_hash  text,
  hash       text,
  created_at timestamptz default now()
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users,
  message    text,
  read       boolean default false,
  created_at timestamptz default now()
);

-- -----------------------------------------------------------------------------
-- Row level security: enable on every table.
-- Tables with RLS enabled and no policy are inaccessible to anon/authenticated
-- clients (only the service role, which bypasses RLS, can touch them).
-- -----------------------------------------------------------------------------

alter table public.profiles             enable row level security;
alter table public.organizations        enable row level security;
alter table public.org_members          enable row level security;
alter table public.offers               enable row level security;
alter table public.offer_events         enable row level security;
alter table public.verification_checks  enable row level security;
alter table public.issuer_confirmations enable row level security;
alter table public.consent_requests     enable row level security;
alter table public.consent_grants       enable row level security;
alter table public.access_log           enable row level security;
alter table public.fraud_reports        enable row level security;
alter table public.evidence             enable row level security;
alter table public.case_decisions       enable row level security;
alter table public.appeals              enable row level security;
alter table public.blacklist_entries    enable row level security;
alter table public.audit_log            enable row level security;
alter table public.notifications        enable row level security;

-- -----------------------------------------------------------------------------
-- Helper functions
-- SECURITY DEFINER so that policy checks can consult profiles / org_members /
-- offers without being blocked by those tables' own RLS (org_members has no
-- policies at all, so a plain subquery from the offers policy would see
-- nothing). search_path is pinned to '' and every name is schema-qualified.
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.org_members
    where org_id = p_org_id and user_id = auth.uid()
  );
$$;

create or replace function public.owns_offer(p_offer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.offers
    where id = p_offer_id and candidate_id = auth.uid()
  );
$$;

revoke execute on function public.is_admin()            from public, anon;
revoke execute on function public.is_org_member(uuid)   from public, anon;
revoke execute on function public.owns_offer(uuid)      from public, anon;
grant  execute on function public.is_admin()            to authenticated;
grant  execute on function public.is_org_member(uuid)   to authenticated;
grant  execute on function public.owns_offer(uuid)      to authenticated;

-- -----------------------------------------------------------------------------
-- Policies (all scoped to the authenticated role; nothing is public)
-- -----------------------------------------------------------------------------

-- profiles: owner can read. Deliberately NO update policy (prevents users from
-- changing their own role).
create policy "profiles: owner can read"
  on public.profiles for select to authenticated
  using (id = auth.uid());

-- offers: candidate or member of the offer's org can read.
create policy "offers: candidate or org member can read"
  on public.offers for select to authenticated
  using (
    candidate_id = auth.uid()
    or public.is_org_member(org_id)
  );

-- notifications: owner can read.
create policy "notifications: owner can read"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());

-- consent_grants: candidate who owns the offer can read.
create policy "consent_grants: offer owner can read"
  on public.consent_grants for select to authenticated
  using (public.owns_offer(offer_id));

-- access_log: candidate who owns the offer can read.
create policy "access_log: offer owner can read"
  on public.access_log for select to authenticated
  using (public.owns_offer(offer_id));

-- fraud_reports: reporter can read; admins can read all.
create policy "fraud_reports: reporter can read"
  on public.fraud_reports for select to authenticated
  using (reporter_id = auth.uid());

create policy "fraud_reports: admin can read"
  on public.fraud_reports for select to authenticated
  using (public.is_admin());

-- Admin-only read access.
create policy "evidence: admin can read"
  on public.evidence for select to authenticated
  using (public.is_admin());

create policy "case_decisions: admin can read"
  on public.case_decisions for select to authenticated
  using (public.is_admin());

create policy "appeals: admin can read"
  on public.appeals for select to authenticated
  using (public.is_admin());

create policy "blacklist_entries: admin can read"
  on public.blacklist_entries for select to authenticated
  using (public.is_admin());

-- audit_log: admin can read. Deliberately NO update or delete policy.
create policy "audit_log: admin can read"
  on public.audit_log for select to authenticated
  using (public.is_admin());
