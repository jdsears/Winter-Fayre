-- The lists the pages are drawn from, beside the projects. Each has an
-- order, and an entry can be hidden without being deleted. Only what is
-- published is ever read by a page (server/content.js).

alter table projects
  -- What the pages about it say of it, a paragraph to a line.
  add column details text not null default '',
  -- The words on its Give button, where "Give to" and its name will not do.
  add column button text not null default '',
  -- Figures about it: [{"figure": "80+", "words": "matches played"}]
  add column facts jsonb not null default '[]' check (jsonb_typeof(facts) = 'array'),
  add column published boolean not null default true;

create table sports (
  id bigint generated always as identity primary key,
  name text not null unique check (length(name) between 1 and 60),
  team_count integer check (team_count between 1 and 200),
  honours text not null default '',
  -- Its teams, one to a line.
  teams text not null default '',
  -- What is said over its alumni.
  alumni_words text not null default '',
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

create table alumni (
  id bigint generated always as identity primary key,
  sport_id bigint not null references sports (id),
  name text not null check (length(name) between 1 and 120),
  note text not null default '',
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

-- No one who has won an award is added from the code. John loads them.
create table awards (
  id bigint generated always as identity primary key,
  year integer not null check (year between 1950 and 2100),
  -- Which of the evening's awards, such as "Players of the Year".
  award text not null check (length(award) between 1 and 120),
  -- The trophy, or the year group, and what it is for.
  category text not null default '',
  detail text not null default '',
  -- A pupil's first name and initial, or a team.
  winner text not null check (length(winner) between 1 and 120),
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  unique (year, award, category, detail)
);

create table committee (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 120),
  role text not null default '',
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

create table quotes (
  id bigint generated always as identity primary key,
  -- Who is speaking, as in "1st Team captain", and their name.
  speaker text not null check (length(speaker) between 1 and 120),
  name text not null default '',
  words text not null check (length(words) between 1 and 2000),
  published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

create table events (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 160),
  -- When, in words: "Most Saturdays". A single day goes in on_day, and the
  -- event leaves the page once that day has passed.
  happens text not null default '',
  on_day date,
  words text not null default '',
  label text not null default '',
  link text not null default '' check (link = '' or link like 'https://%'),
  -- The page it is about, by key, if any. It leaves with that page when
  -- the page is hidden.
  leads_to text not null default '',
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

create table stories (
  id bigint generated always as identity primary key,
  -- Its address: /news/<slug>
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 1 and 160),
  -- A few words over the title, such as "Thank you".
  label text not null default '',
  summary text not null default '',
  -- What its own page says (server/words.js). With nothing here it has no
  -- page of its own, and leads to one of the site's pages instead, by key.
  body text not null default '',
  leads_to text not null default '',
  -- When it was published. Nothing here, or a day to come, is a draft.
  published_at timestamptz,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
create index stories_newest on stories (published_at desc, id);

create table supporters (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 160),
  link text not null default '' check (link = '' or link like 'https://%'),
  -- About the gift, for the admin alone. No page ever reads it.
  private_note text not null default '',
  -- Listed only once the College has approved it.
  approved boolean not null default false,
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

-- The pavilion's terrace. How many slabs there are, and their rows and
-- columns, is however many are here.
create table slab_levels (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 80),
  recognition text not null default '',
  -- No price until the PSA has set one, and none is shown.
  price_pence bigint check (price_pence > 0),
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);

create table slabs (
  id bigint generated always as identity primary key,
  row_number integer not null check (row_number between 1 and 50),
  column_number integer not null check (column_number between 1 and 50),
  level_id bigint references slab_levels (id),
  -- The name to show, and whether it is paid for. It is gold only then.
  shown_name text not null default '',
  paid boolean not null default false,
  changed_at timestamptz not null default now(),
  unique (row_number, column_number)
);
