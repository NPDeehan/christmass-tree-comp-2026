-- Run this once in Supabase: SQL Editor > New query > paste > Run.

create table if not exists public.votes (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tree       text not null check (tree in ('A', 'B')),
  name       text not null check (char_length(name) between 1 and 80),
  email      text not null check (char_length(email) between 3 and 200 and email = lower(email) and email like '%_@_%._%'),
  comment    text not null check (char_length(comment) between 1 and 500),
  invalid        boolean not null default false,           -- set by the organiser in the admin dashboard
  invalid_reason text check (char_length(invalid_reason) <= 200),
  featured       boolean not null default false            -- starred for a big card on election night
);

-- Lock the table down: row level security on, and the ONLY thing the public
-- (anon) key may do is insert. No select/update/delete policies = no reading.
alter table public.votes enable row level security;

revoke all on public.votes from anon, authenticated;
grant insert (tree, name, email, comment) on public.votes to anon;  -- never the invalid flag

-- The secret key (service_role) is used ONLY by the local admin dashboard.
-- Newer Supabase projects don't grant it new tables automatically, so do it explicitly.
grant select, delete on public.votes to service_role;
grant update (invalid, invalid_reason, featured) on public.votes to service_role;

drop policy if exists "anyone can cast a vote" on public.votes;
create policy "anyone can cast a vote"
  on public.votes for insert
  to anon
  with check (true);

-- Handy for you in the SQL Editor (runs as the owner, so it can read):
--   Tally with duplicates removed (keeps each email's FIRST vote):
--
--   select tree, count(*) from (
--     select distinct on (email) email, tree
--     from public.votes where not invalid order by email, created_at
--   ) v group by tree;
--
--   Emails that voted more than once:
--
--   select email, count(*) from public.votes group by email having count(*) > 1;
