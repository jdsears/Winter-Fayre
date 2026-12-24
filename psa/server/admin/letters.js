// The emails the admin sends: two with a link that lets someone in, and
// one to say that a password has been changed. None has a password in it.

const LASTS = 'It works once, and for fifteen minutes.'

export const signInLink = ({ who, link, origin }) => ({
  subject: 'Your link to sign in',
  text: `Hello ${who.name},

Here is your link to sign in and look after the PSA sport website:

${link}

${LASTS} If it has run out, ask for another at ${origin}/admin

You can choose a new password once you are in. If you did not ask for this, there is nothing you need to do.
`,
})

export const invitation = ({ who, link, origin, by }) => ({
  subject: 'Help to look after the PSA sport website',
  text: `Hello ${who.name},

${by.name} has asked you to help look after the PSA sport website. Open this link, press Sign in, and choose a password:

${link}

${LASTS} If it has run out, go to ${origin}/admin, type this email address and press Send me a link.

After that you can sign in at ${origin}/admin with this email address and your password.

If you were not expecting this, there is nothing you need to do.
`,
})

export const passwordChanged = ({ who, origin }) => ({
  subject: 'Your password has been changed',
  text: `Hello ${who.name},

The password you use to look after the PSA sport website has just been changed.

If that was you, there is nothing you need to do.

If it was not, go to ${origin}/admin, type this email address and press Send me a link. Choose a new password once you are in, and then tell an owner of the site.
`,
})
