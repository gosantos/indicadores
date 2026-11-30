-- One row per SGS series that the app tracks.
create table series (
  id integer primary key,
  code integer not null unique,
  slug text not null unique,
  name text not null,
  short_name text not null,
  unit text not null,
  kind text not null check (kind in ('monthly_rate', 'annual_rate', 'level')),
  frequency text not null check (frequency in ('daily', 'monthly')),
  color text not null,
  description text not null,
  position integer not null default 0,
  synced_at text
);

-- Observations as published by the Banco Central. date is ISO (YYYY-MM-DD).
create table observations (
  series_id integer not null references series (id) on delete cascade,
  date text not null,
  value real not null,
  primary key (series_id, date)
) without rowid;
