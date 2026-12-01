import mongoose from 'mongoose';

// A filmmaker's Creator Space account (FILM6 V2). Separate from AdminUser on
// purpose: a creator can never reach the admin, whatever is in this record.
const CreatorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    passwordHash: { type: String, required: true, select: false },
    photo: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 800 },
    country: { type: String, default: '', maxlength: 80 },
    links: {
      website: { type: String, default: '' },
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      x: { type: String, default: '' },
      tiktok: { type: String, default: '' },
    },
    disabled: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.models.Creator || mongoose.model('Creator', CreatorSchema);
