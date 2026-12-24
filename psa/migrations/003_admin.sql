-- The admin: who may sign in, how they are let in, and who has changed
-- what. Only a fingerprint of a link or of a session is kept, so nobody
-- could sign in with what is written here.

create table admins (
  id bigint generated always as identity primary key,
  -- Where their links are sent, in small letters, so that it is found
  -- however it is typed.
  email text not null unique check (email = lower(email) and length(email) between 6 and 254),
  name text not null check (length(name) between 1 and 80),
  -- An owner may change everything. An editor has news, events, quotes,
  -- awards, the committee and photographs.
  role text not null check (role in ('owner', 'editor')),
  invited_at timestamptz not null default now(),
  signed_in_at timestamptz,
  changed_at timestamptz not null default now()
);

create table login_links (
  fingerprint text primary key,
  admin_id bigint not null references admins (id) on delete cascade,
  ends_at timestamptz not null
);

create table sessions (
  fingerprint text primary key,
  admin_id bigint not null references admins (id) on delete cascade,
  ends_at timestamptz not null
);

-- Who changed what and when, for twelve months. It says which entry and
-- which parts of it, and never what they said: that may have been a
-- pupil's name, taken off because someone asked.
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  -- Their name as it was then, so that it is still there when they are not.
  who text not null,
  did text not null,
  -- Whether it is about something that only an owner may see.
  owners boolean not null default false
);
create index audit_log_newest on audit_log (at desc, id desc);
