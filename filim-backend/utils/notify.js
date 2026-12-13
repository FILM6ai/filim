// Email notifications to the FILM6 team (new film / project presented in the
// Creator Space), sent through Resend's HTTP API - no SMTP, no extra package.
// Silent and short: a failed or slow email never blocks or fails a creator's
// submission.
import NotifySettings from '../modles/notifySettings.js';

const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const recipients = (list) =>
  String(list || '')
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => EMAIL_RE.test(e))
    .slice(0, 10);

const loadSettings = async () => {
  const doc = await NotifySettings.findOne({}).select('+resendApiKey').lean();
  return {
    to: recipients(doc?.notifyEmails),
    from: doc?.fromAddress || 'FILM6 <noreply@film6.ai>',
    key: process.env.RESEND_API_KEY || doc?.resendApiKey || '',
    enabled: doc?.enabled !== false,
  };
};

// Returns { sent, reason }.
export const sendTeamEmail = async (subject, rows, { link, force = false } = {}) => {
  try {
    const s = await loadSettings();
    if (!force && !s.enabled) return { sent: false, reason: 'disabled' };
    if (!s.key) return { sent: false, reason: 'no_key' };
    if (!s.to.length) return { sent: false, reason: 'no_recipient' };
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;color:#111">
        <h2 style="margin:0 0 12px">${esc(subject)}</h2>
        <table style="border-collapse:collapse;width:100%">
          ${rows
            .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
            .map(([k, v]) => `<tr><td style="padding:6px 10px 6px 0;color:#666;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`)
            .join('')}
        </table>
        ${link ? `<p style="margin-top:18px"><a href="${esc(link)}" style="background:#69BDE9;color:#07080C;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:bold">Review it in the admin</a></p>` : ''}
        <p style="color:#999;font-size:12px;margin-top:24px">FILM6 Creator Space notification</p>
      </div>`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${s.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: s.from, to: s.to, subject, html }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      console.error('notify: Resend answered', r.status, body.slice(0, 300));
      return { sent: false, reason: `resend_${r.status}`, detail: body.slice(0, 300) };
    }
    return { sent: true };
  } catch (error) {
    console.error('notify failed:', error?.message);
    return { sent: false, reason: 'error' };
  }
};

// Email to ONE filmmaker when the team changes the status of what they
// presented (Francois, 13 Dec). Same Resend key and sender as the team emails;
// without a key nothing is sent and the status still shows in their space.
// Returns { sent, reason }.
export const sendCreatorEmail = async ({ to, name, subject, intro, status, message, link, linkText }) => {
  try {
    const s = await loadSettings();
    if (!s.key) return { sent: false, reason: 'no_key' };
    const email = String(to || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return { sent: false, reason: 'no_recipient' };
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;color:#111;line-height:1.55">
        <p style="margin:0 0 14px">Hello ${esc(name || '')},</p>
        <p style="margin:0 0 14px">${esc(intro)}</p>
        ${status ? `<p style="margin:0 0 18px"><span style="display:inline-block;background:#07080C;color:#69BDE9;padding:6px 14px;border-radius:999px;font-weight:bold">${esc(status)}</span></p>` : ''}
        ${message ? `<div style="border-left:3px solid #69BDE9;padding:8px 14px;margin:0 0 18px;background:#f4f8fb;white-space:pre-line">${esc(message)}</div>` : ''}
        ${link ? `<p style="margin:22px 0"><a href="${esc(link)}" style="background:#69BDE9;color:#07080C;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(linkText || 'Open my Creator Space')}</a></p>` : ''}
        <p style="color:#999;font-size:12px;margin-top:28px">FILM6 Creator Space - you receive this email because you presented your work on film6.ai.</p>
      </div>`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${s.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: s.from, to: [email], subject, html }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      console.error('creator email: Resend answered', r.status, body.slice(0, 300));
      return { sent: false, reason: `resend_${r.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error('creator email failed:', error?.message);
    return { sent: false, reason: 'error' };
  }
};
