import mongoose from 'mongoose';

// A project a creator presents for funding through the Creator Space ("My
// projects") - a more detailed sibling of "Present your film".
export const PROJECT_STATUSES = ['under_review', 'shortlisted', 'funded', 'not_selected'];
export const PROJECT_FORMATS = ['short', 'feature', 'series', 'documentary', 'music_video', 'other'];
export const PROJECT_STAGES = ['development', 'pre_production', 'production', 'post_production'];
export const PROJECT_CURRENCIES = ['EUR', 'USD', 'GBP'];
export const PROJECT_ORIENTATIONS = ['horizontal', 'vertical'];

const CreatorProjectSchema = new mongoose.Schema(
  {
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'Creator', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    logline: { type: String, default: '', trim: true, maxlength: 300 },
    synopsis: { type: String, required: true, trim: true, maxlength: 5000 },
    poster: { type: String, default: '' },
    trailerUrl: { type: String, default: '', maxlength: 500 },
    genre: { type: String, default: '', trim: true, maxlength: 80 },
    format: { type: String, enum: PROJECT_FORMATS, default: 'feature' },
    stage: { type: String, enum: PROJECT_STAGES, default: 'development' },
    // Picture format: horizontal (16:9, cinema/TV) or vertical (9:16, mobile).
    orientation: { type: String, enum: PROJECT_ORIENTATIONS, default: 'horizontal' },
    // How long the production takes, as the creator writes it ("3 months").
    productionDuration: { type: String, default: '', trim: true, maxlength: 60 },
    currency: { type: String, enum: PROJECT_CURRENCIES, default: 'EUR' },
    totalBudget: { type: Number, default: 0, min: 0 },
    amountSought: { type: Number, default: 0, min: 0 },
    fundingUse: { type: String, default: '', trim: true, maxlength: 2000 },
    team: { type: String, default: '', trim: true, maxlength: 2000 },
    pitchDeckUrl: { type: String, default: '', maxlength: 500 },
    status: { type: String, enum: PROJECT_STATUSES, default: 'under_review', index: true },
    message: { type: String, default: '', maxlength: 1500 },
    decidedAt: { type: Date, default: null },
    // When the creator ticked "I agree to the Terms of Use".
    acceptedTermsAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.models.CreatorProject || mongoose.model('CreatorProject', CreatorProjectSchema);
