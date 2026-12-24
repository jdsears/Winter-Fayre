// Who changed what and when. A line is written in the same breath as the
// change it is about, so neither is ever there without the other, and is
// kept for twelve months.

export const LOG_LASTS = '12 months'

// did      what they did, as it reads after their name
// owners   whether it is about something only an owner may see
export async function note(q, who, did, { owners = false } = {}) {
  await q.rows('insert into audit_log (who, did, owners) values ($1, $2, $3)', [who.name, did.slice(0, 400), owners])
  await q.rows(`delete from audit_log where at < now() - interval '${LOG_LASTS}'`)
}

// The latest, or those before one of them, and only what the person who is
// asking may see.
export const latest = (db, { owner = false, most = 6, before = null } = {}) => db.rows('select id, at, who, did from audit_log where ($2::bigint is null or id < $2) and ($3 or not owners) order by id desc limit $1', [most, before, owner])
