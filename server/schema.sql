-- Database schema for attendance app (PostgreSQL)

create table if not exists teams (
  id uuid primary key,
  name text not null
);

create table if not exists workers (
  id uuid primary key,
  team_id uuid not null references teams(id) on delete cascade,
  name text not null,
  emp_number text not null,
  role text not null check (role in ('DR','Assistant','Delivery')),
  unique (team_id, emp_number)
);

create table if not exists sessions (
  id uuid primary key,
  team_id uuid not null references teams(id) on delete cascade,
  worker_id uuid not null references workers(id) on delete cascade,
  date_iso date not null,
  check_in timestamptz not null,
  check_out timestamptz null,
  created_at timestamptz not null default now()
);

create index if not exists idx_sessions_team_date on sessions(team_id, date_iso);
create index if not exists idx_sessions_worker_date on sessions(worker_id, date_iso);
create index if not exists idx_sessions_open on sessions(team_id, worker_id, date_iso) where check_out is null;
