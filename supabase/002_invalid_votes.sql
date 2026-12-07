-- Migration 002: let the organiser mark ballots as invalid from the local admin dashboard.
-- Run once in Supabase: SQL Editor > New query > paste > Run.

alter table public.votes
  add column if not exists invalid        boolean not null default false,
  add column if not exists invalid_reason text check (char_length(invalid_reason) <= 200);

-- Public (anon) key: may only fill in the four ballot fields, never the invalid flag.
revoke insert on public.votes from anon;
grant insert (tree, name, email, comment) on public.votes to anon;

-- Secret key (local admin dashboard only): may flip the flag and reason, nothing else.
grant update (invalid, invalid_reason) on public.votes to service_role;
