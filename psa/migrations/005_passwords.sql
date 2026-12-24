-- A password for each person who looks after the site. They choose it
-- themselves, and it is never sent to anyone or written down. What is here
-- is what scrypt makes of it (server/admin/passwords.js), which cannot be
-- turned back into it.
create table passwords (
  admin_id bigint primary key references admins (id) on delete cascade,
  kept text not null,
  set_at timestamptz not null default now()
);

-- Whether a session began with a link from an email, and when. For a while
-- after one has, a new password may be chosen without the old one.
alter table sessions add column by_link boolean not null default false;
alter table sessions add column began_at timestamptz not null default now();
