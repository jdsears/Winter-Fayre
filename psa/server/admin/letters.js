// The two emails the admin sends, each with a link that lets someone in.

const LASTS = 'It works once, and for fifteen minutes.'

export const signInLink = ({ who, link, origin }) => ({
  subject: 'Your link to sign in',
  text: `Hello ${who.name},

Here is your link to sign in and look after the PSA sport website:

${link}

${LASTS} If it has run out, ask for another at ${origin}/admin

If you did not ask for this, there is nothing you need to do.
`,
})

export const invitation = ({ who, link, origin, by }) => ({
  subject: 'Help to look after the PSA sport website',
  text: `Hello ${who.name},

${by.name} has asked you to help look after the PSA sport website. There is no password to remember. Open this link and press Sign in:

${link}

${LASTS} After that, go to ${origin}/admin, type this email address, and you will be sent a new one.

If you were not expecting this, there is nothing you need to do.
`,
})
