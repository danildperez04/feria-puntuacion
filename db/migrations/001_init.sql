-- Initial schema: participants, votes and admin login attempts.

create table participants (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 120),
  type text not null check (type in ('cooperativa', 'emprendimiento')),
  active boolean not null default true,
  sort_order integer not null default 0
);

create table votes (
  id bigint generated always as identity primary key,
  voter_id text not null check (voter_id ~ '^[A-Za-z0-9_-]{22,64}$'),
  participant_id uuid not null references participants (id),
  score smallint not null check (score between 1 and 5),
  created_at timestamptz not null default now(),
  -- One vote per voter and participant, enforced by the database.
  unique (voter_id, participant_id)
);

create index votes_participant_idx on votes (participant_id);
create index votes_created_at_idx on votes (created_at desc);

create table login_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  attempted_at timestamptz not null default now()
);

create index login_attempts_ip_idx on login_attempts (ip, attempted_at);
