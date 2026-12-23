// The service's settings, from the variables Railway gives it. Each is
// named in .env.example. A setting that is wrong is said so plainly when
// the service starts, by its name and never with its value.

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

  return { production, port, origin, databaseUrl: env.DATABASE_URL || null, previewPassword, secret: env.SESSION_SECRET || '', problems }
}
