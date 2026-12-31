import crypto from 'node:crypto';
import { Subscriber, Notice, Tender, liveFilter } from '../models/index.js';
import { mailEnabled, sendMail } from './mail.js';

export const newToken = () => crypto.randomBytes(24).toString('hex');
const site = () => (process.env.SITE_URL || '').replace(/\/$/, '');
const unsubUrl = (token) => `${site()}/api/subscribers/unsubscribe?token=${token}`;
const fmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '');

export async function sendConfirmation(sub) {
  const s = sub.token ? sub : await Subscriber.findById(sub._id).select('+token');
  const text = [
    'Please confirm your subscription to Phoenix Enterprise notices and tender alerts.',
    '', `Confirm: ${site()}/api/subscribers/confirm?token=${s.token}`, '',
    'If you did not ask for this, ignore this email and you will not be contacted again.',
  ].join('\n');
  await sendMail({ to: s.email, subject: 'Confirm your subscription', text, unsubscribeUrl: unsubUrl(s.token) });
  await Subscriber.updateOne({ _id: s._id }, { confirmSentAt: new Date() });
}

/** Sends one-time alerts for live notices and tenders whose "email subscribers" box was ticked. */
let running = false;
export async function runAlerts() {
  if (running || !mailEnabled() || !site()) return { sent: 0 };
  running = true;
  let sent = 0;
  try {
    const jobs = [
      ['notices', Notice, (n) => ({ subject: `New notice: ${n.title}`, lines: [n.title, n.summary, `Date: ${fmt(n.noticeDate)}`], path: `/notices/${n.slug}` })],
      ['tenders', Tender, (t) => ({ subject: `New tender: ${t.title}`, lines: [t.title, t.tenderNo && `Reference: ${t.tenderNo}`, t.summary, t.closingDate && `Closing: ${fmt(t.closingDate)}`], path: `/tenders/${t.slug}` })],
    ];
    for (const [topic, M, build] of jobs) {
      const items = await M.find({ sendAlert: true, alertSentAt: null, ...liveFilter() }).limit(10).lean();
      for (const item of items) {
        // Claim the item first so overlapping runs or a crash never send it twice.
        const claimed = await M.updateOne({ _id: item._id, alertSentAt: null }, { alertSentAt: new Date() });
        if (!claimed.modifiedCount) continue;
        const { subject, lines, path } = build(item);
        const subs = await Subscriber.find({ confirmed: true, topics: topic }).select('+token email').lean();
        for (const s of subs) {
          const text = [...lines.filter(Boolean), '', `Read more: ${site()}${path}`, '', `Unsubscribe: ${unsubUrl(s.token)}`].join('\n');
          try { await sendMail({ to: s.email, subject, text, unsubscribeUrl: unsubUrl(s.token) }); sent += 1; }
          catch (e) { console.error(`Alert email to a subscriber failed: ${e.message}`); }
        }
      }
    }
  } finally { running = false; }
  return { sent };
}
