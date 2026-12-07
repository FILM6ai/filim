import mongoose from 'mongoose';

// Who gets an email when a creator presents a film or a project, and the
// Resend account used to send it. One document. The API key is write-only:
// never sent back to the admin (RESEND_API_KEY in the environment wins).
const NotifySettingsSchema = new mongoose.Schema(
  {
    notifyEmails: { type: String, default: '', maxlength: 500 }, // comma separated
    fromAddress: { type: String, default: 'FILM6 <noreply@film6.ai>', maxlength: 200 },
    resendApiKey: { type: String, default: '', select: false },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.models.NotifySettings || mongoose.model('NotifySettings', NotifySettingsSchema);
