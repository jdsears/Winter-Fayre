// The service's settings, from the variables Railway gives it. Each is
// named in .env.example. A setting that is wrong is said so plainly when
// the service starts, by its name and never with its value.

import { isFeed } from './instagram.js'

export function readSettings(env = process.env) {
  const problems = []
  // On Railway it is always production, whether or not anyone said so: a
  // setting that was forgotten must not leave the site less safe.
  const production = env.NODE_ENV === 'production' || Boolean(env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PUBLIC_DOMAIN)
  const port = Number(env.PORT) || 3000

  let origin = String(env.SITE_ORIGIN || '').trim().replace(/\/+$/, '')
  if (origin && !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin)) {
    problems.push('SITE_ORIGIN is not a full address (it should look like https://example.org).')
    origin = ''
  }
  if (!origin) origin = /^[a-z0-9.-]+$/i.test(env.RAILWAY_PUBLIC_DOMAIN || '') ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : `http://localhost:${port}`

  if (production && !env.SESSION_SECRET) problems.push('SESSION_SECRET is not set. It should be a long random value.')
  if (!env.DATABASE_URL) problems.push('DATABASE_URL is not set, so there is no database to read the site from.')

  const previewPassword = String(env.PREVIEW_PASSWORD || '').trim() || null
  if (previewPassword && previewPassword.length < 8) problems.push('PREVIEW_PASSWORD is short. Eight letters or more would be better.')

  // The site's email. Until all three are there it has none, and its forms
  // are not shown.
  const address = '[^\\s@<>,;]+@[^\\s@<>,;]+\\.[^\\s@<>,;]+'
  const mailKey = String(env.RESEND_API_KEY || '').trim() || null
  let mailFrom = String(env.MAIL_FROM || '').trim() || null
  if (mailFrom && !new RegExp(`^(${address}|[^<>@]+<${address}>)$`).test(mailFrom)) {
    problems.push('MAIL_FROM is not an email address (it should look like PSA sport <sport@example.org>).')
    mailFrom = null
  }
  const listed = String(env.FORMS_TO || '').split(',').map(a => a.trim()).filter(Boolean)
  const formsTo = listed.filter(a => new RegExp(`^${address}$`).test(a))
  if (formsTo.length < listed.length) problems.push('FORMS_TO has something in it that is not an email address.')
  const missing = [['RESEND_API_KEY', mailKey], ['MAIL_FROM', mailFrom], ['FORMS_TO', formsTo.length]].filter(([, there]) => !there).map(([name]) => name)
  if (missing.length) problems.push(`The site has no email yet, so its forms are not shown. Still to be set: ${missing.join(', ')}.`)

  // Where photographs and film are kept: a storage bucket, which needs all
  // five. Until then the pages have the site's own pictures.
  const given = (value) => String(value || '').trim()
  const parts = { name: given(env.BUCKET_NAME), endpoint: given(env.BUCKET_ENDPOINT), region: given(env.BUCKET_REGION), keyId: given(env.BUCKET_KEY_ID), key: given(env.BUCKET_SECRET) }
  if (parts.endpoint && !/^https:\/\/[a-z0-9.-]+\/?$/i.test(parts.endpoint)) {
    problems.push('BUCKET_ENDPOINT is not a full address (it should look like https://storage.example.org).')
    parts.endpoint = ''
  }
  const unset = [['BUCKET_NAME', parts.name], ['BUCKET_ENDPOINT', parts.endpoint], ['BUCKET_REGION', parts.region], ['BUCKET_KEY_ID', parts.keyId], ['BUCKET_SECRET', parts.key]].filter(([, there]) => !there).map(([name]) => name)
  if (unset.length) problems.push(`There is nowhere to keep photographs yet, so none can be added. Still to be set: ${unset.join(', ')}.`)
  const bucket = unset.length ? null : parts

  // The list of the PE Department's latest posts on Instagram. Until then
  // the pages lead to Instagram, and have none of them.
  const listAt = given(env.BEHOLD_FEED_URL)
  const feed = isFeed(listAt) ? listAt : null
  if (!listAt) problems.push('The latest posts from Instagram are not shown yet. Still to be set: BEHOLD_FEED_URL.')
  else if (!feed) problems.push('BEHOLD_FEED_URL is not the address of a Behold feed (it should look like https://feeds.behold.so/ and then its letters).')

  // Who may sign in to the admin before anyone else has been invited.
  const ownerEmail = String(env.OWNER_EMAIL || '').trim() || null
  if (ownerEmail && !new RegExp(`^${address}$`).test(ownerEmail)) problems.push('OWNER_EMAIL is not an email address.')

  return { production, port, origin, databaseUrl: env.DATABASE_URL || null, previewPassword, secret: env.SESSION_SECRET || '', mailKey, mailFrom, formsTo, bucket, feed, ownerEmail, problems }
}
