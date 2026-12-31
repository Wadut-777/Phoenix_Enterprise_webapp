// Optional outgoing email. Sending is switched on by setting SMTP_HOST and SMTP_FROM in the environment.
// The "nodemailer" package is loaded on demand so the site still runs if email is not set up.
export const mailEnabled = () => !!(process.env.SMTP_HOST && process.env.SMTP_FROM);

let transport;
async function getTransport() {
  if (!transport) {
    transport = import('nodemailer')
      .then((m) => m.default.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
      }))
      .catch(() => null);
  }
  return transport;
}

/** Plain-text email. Throws if email is not configured or the SMTP server refuses. */
export async function sendMail({ to, subject, text, unsubscribeUrl }) {
  if (!mailEnabled()) throw new Error('Email is not configured.');
  const t = await getTransport();
  if (!t) throw new Error('The nodemailer package is not installed.');
  await t.sendMail({
    from: process.env.SMTP_FROM, to, subject, text,
    headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>` } : undefined,
  });
}
