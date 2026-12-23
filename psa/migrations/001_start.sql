-- The start of the site: which pages are published, the passages an
-- admin may edit, the projects, and anonymous daily totals.
-- Money is whole pence.

create table pages (
  key text primary key,
  published boolean not null,
  changed_at timestamptz not null default now()
);

create table texts (
  key text primary key,
  value text not null,
  changed_at timestamptz not null default now()
);

create table projects (
  id bigint generated always as identity primary key,
  -- Its name in an address: /give/cricket-covers
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 120),
  place text not null default '',
  summary text not null default '',
  status text not null check (status in ('funded', 'raising', 'wish')),
  amount_pence bigint not null check (amount_pence >= 0),
  -- For a fund counted by the thing, such as "a tie"; otherwise empty.
  amount_unit text not null default '',
  raised_pence bigint check (raised_pence >= 0),
  raised_on date,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  -- An amount raised is never shown without the day it was true.
  check ((raised_pence is null) = (raised_on is null))
);
create index projects_in_order on projects (status, position, id);

-- How many times something happened in a day, under a name fixed in the
-- code. Nothing about who.
create table counts (
  day date not null,
  name text not null,
  total bigint not null default 0,
  primary key (day, name)
);

-- What the site started with, so that it is added once.
create table seeds (
  name text primary key,
  at timestamptz not null default now()
);
