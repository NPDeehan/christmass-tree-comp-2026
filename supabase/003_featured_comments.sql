-- Migration 003: let the organiser star ballots whose comments get a big card on election night.
-- Run once in Supabase: SQL Editor > New query > paste > Run.

alter table public.votes
  add column if not exists featured boolean not null default false;

-- Only the secret key (local admin dashboard) may change it. The public key's insert grant is
-- column-specific (tree, name, email, comment), so voters can't feature themselves.
grant update (featured) on public.votes to service_role;
