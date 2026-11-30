create table datasets (
  id integer primary key,
  name text not null,
  description text,
  unit text,
  created_at text not null default (datetime('now'))
);

create table observations (
  id integer primary key,
  dataset_id integer not null references datasets (id) on delete cascade,
  value real not null,
  created_at text not null default (datetime('now'))
);

create index observations_dataset_id on observations (dataset_id);
