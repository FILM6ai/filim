// Admin: notification settings for Creator Space submissions, a test email,
// and the counts behind the "new" badge in the admin menu.
import NotifySettings from '../modles/notifySettings.js';
import CreatorFilm from '../modles/creatorFilm.js';
import CreatorProject from '../modles/creatorProject.js';
import { recipients, sendTeamEmail } from '../utils/notify.js';

export const ADMIN_URL = (process.env.ADMIN_URL || 'https://filim-t5hy.vercel.app').replace(/\/+$/, '');

export const getNotify = async (req, res) => {
  const doc = await NotifySettings.findOne({}).select('+resendApiKey').lean();
  return res.status(200).json({
    success: true,
    notify: {
      notifyEmails: doc?.notifyEmails || '',
      fromAddress: doc?.fromAddress || 'FILM6 <noreply@film6.ai>',
      enabled: doc?.enabled !== false,
      hasKey: Boolean(process.env.RESEND_API_KEY || doc?.resendApiKey),
    },
  });
};

export const updateNotify = async (req, res) => {
  try {
    const body = req.body || {};
    const set = {};
    if (body.notifyEmails !== undefined) set.notifyEmails = recipients(body.notifyEmails).join(', ');
    if (body.fromAddress !== undefined) {
      const from = String(body.fromAddress).trim().slice(0, 200);
      if (from && !/^[^<>]*<?[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}>?$/i.test(from)) {
        return res.status(400).json({ success: false, message: 'The sender address does not look right (e.g. FILM6 <noreply@film6.ai>).' });
      }
      set.fromAddress = from || 'FILM6 <noreply@film6.ai>';
    }
    if (typeof body.enabled === 'boolean') set.enabled = body.enabled;
    // Write-only: an empty value keeps the saved key.
    if (typeof body.resendApiKey === 'string' && body.resendApiKey.trim()) set.resendApiKey = body.resendApiKey.trim();
    await NotifySettings.findOneAndUpdate({}, { $set: set }, { upsert: true, new: true });
    return getNotify(req, res);
  } catch (error) {
    console.error('updateNotify:', error);
    return res.status(500).json({ success: false, message: 'Could not save.' });
  }
};

export const testNotify = async (req, res) => {
  const result = await sendTeamEmail('FILM6 test notification', [['Message', 'Notifications for new films and projects are working.']], {
    link: `${ADMIN_URL}/creators`,
    force: true,
  });
  const why = {
    no_key: 'No Resend API key saved yet.',
    no_recipient: 'Add at least one email address to notify.',
    error: 'Could not reach the email service.',
  };
  if (result.sent) return res.status(200).json({ success: true, message: 'Test email sent.' });
  const detail = result.detail ? ` (${result.detail.slice(0, 160)})` : '';
  return res.status(400).json({ success: false, message: (why[result.reason] || `The email service refused: ${result.reason}`) + detail });
};

// Pending reviews, for the badge next to "Creator Space" in the admin menu.
export const summary = async (req, res) => {
  const [films, projects] = await Promise.all([
    CreatorFilm.countDocuments({ status: 'under_review' }),
    CreatorProject.countDocuments({ status: 'under_review' }),
  ]);
  return res.status(200).json({ success: true, filmsPending: films, projectsPending: projects, total: films + projects });
};
