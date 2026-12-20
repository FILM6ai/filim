import mongoose from 'mongoose';

// A film presented through the Creator Space ("Present your film"), reviewed
// by FILM6 for the streaming catalogue.
// 'preselected' since 20 Dec 2026 (Francois). 'accepted' stays for the films
// that were already accepted before; new decisions use Pre-selected.
export const FILM_STATUSES = ['under_review', 'preselected', 'accepted', 'not_selected'];

const CreatorFilmSchema = new mongoose.Schema(
  {
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'Creator', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: String, default: '', trim: true, maxlength: 20 },
    logline: { type: String, default: '', trim: true, maxlength: 500 },
    reviewLink: { type: String, required: true, trim: true, maxlength: 500 },
    reviewPassword: { type: String, default: '', maxlength: 100 },
    releaseDate: { type: String, default: '', maxlength: 20 },
    status: { type: String, enum: FILM_STATUSES, default: 'under_review', index: true },
    // Written by FILM6, shown to the creator with the status.
    message: { type: String, default: '', maxlength: 1500 },
    decidedAt: { type: Date, default: null },
    // When the creator ticked "I agree to the Terms of Use" (Terms 1.4).
    acceptedTermsAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.models.CreatorFilm || mongoose.model('CreatorFilm', CreatorFilmSchema);
