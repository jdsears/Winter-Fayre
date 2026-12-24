-- Photographs and film. The files are in the storage bucket, under names
-- nobody could guess (server/media/). What is here is what a page has to
-- know to show one, and who said that everyone in it had agreed.

create table photographs (
  id bigint generated always as identity primary key,
  -- What its files' names begin with: <name>-480.webp
  name text not null unique check (name ~ '^[a-z0-9]{20,40}$'),
  -- What it shows, for someone who cannot see it.
  words text not null check (length(words) between 1 and 300),
  -- Of the largest that is kept, and how wide each of them is.
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  widths integer[] not null check (cardinality(widths) > 0),
  -- The part of it that must still be there when its edges are cut off.
  focus text not null default 'middle' check (focus in ('middle', 'top', 'bottom', 'left', 'right')),
  -- Who said that the College's photo consent covers everyone shown.
  agreed_by text not null,
  agreed_at timestamptz not null default now(),
  -- A film that this is the still of, if there is one, by the name of its
  -- file: <film>.mp4
  film text unique check (film ~ '^[a-z0-9]{20,40}$'),
  film_seconds numeric(4, 1) check (film_seconds > 0),
  film_agreed_by text,
  film_agreed_at timestamptz,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  -- No film without its length, and without who said the same of it.
  check ((film is null) = (film_seconds is null) and (film is null) = (film_agreed_by is null) and (film is null) = (film_agreed_at is null))
);

-- Taking a photograph away takes it off whatever it was beside.
alter table stories add column photograph_id bigint references photographs (id) on delete set null;
alter table projects add column photograph_id bigint references photographs (id) on delete set null;
alter table quotes add column photograph_id bigint references photographs (id) on delete set null;
alter table committee add column photograph_id bigint references photographs (id) on delete set null;

-- The places on the pages themselves (server/places.js) that have one.
create table places (
  key text primary key,
  photograph_id bigint not null references photographs (id) on delete cascade,
  changed_at timestamptz not null default now()
);

-- Files that nothing above claims: on their way into the bucket, or on
-- their way out of it. Each is deleted once its time has come, and is
-- here until it has been, so that none is ever left behind.
create table loose_files (
  name text primary key,
  clear_after timestamptz not null default now()
);
