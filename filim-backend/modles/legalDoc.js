import mongoose from 'mongoose';

// Terms / Privacy / Copyright as edited in the admin (Pages > Legal pages).
// `text` is what the admin edits, `doc` the parsed version the site renders.
// Until a page is saved once, the text FILM6 provided on 3 Dec 2026
// (content/legal/*.json) is used.
const legalDocSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    text: { type: String, default: '' },
    doc: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

const LegalDoc = mongoose.models.legalDoc || mongoose.model('legalDoc', legalDocSchema);
export default LegalDoc;
