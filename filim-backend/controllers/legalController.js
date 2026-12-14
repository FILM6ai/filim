import LegalDoc from '../modles/legalDoc.js';
import { parseLegalText, legalDocToText } from '../utils/legalText.js';
import * as defaults from '../content/legal/index.js';

export const LEGAL_KEYS = ['terms', 'privacy', 'copyright'];

const keyOf = (req, res) => {
  const key = String(req.params.key || '').toLowerCase();
  if (!LEGAL_KEYS.includes(key)) {
    res.status(404).json({ success: false, message: 'Unknown page' });
    return null;
  }
  return key;
};

// GET /api/legal/:key -> { doc, text, saved, updatedAt }
export const getLegal = async (req, res) => {
  const key = keyOf(req, res);
  if (!key) return;
  try {
    const row = await LegalDoc.findOne({ key }).lean();
    if (row?.doc) {
      return res.json({ success: true, key, saved: true, doc: row.doc, text: row.text, updatedAt: row.updatedAt });
    }
  } catch (error) {
    console.error('legal get', error);
  }
  const doc = defaults[key];
  return res.json({ success: true, key, saved: false, doc, text: legalDocToText(doc) });
};

// PUT /api/legal/:key { text } (admin only - the global write gate)
export const updateLegal = async (req, res) => {
  const key = keyOf(req, res);
  if (!key) return;
  try {
    const text = String(req.body?.text ?? '');
    const doc = parseLegalText(text);
    if (!doc.title) return res.status(400).json({ success: false, message: 'The first line must be the page title, starting with "# " (e.g. # TERMS OF USE).' });
    if (!doc.sections.length && !doc.intro.length) return res.status(400).json({ success: false, message: 'The page has no text.' });
    if (text.length > 300000) return res.status(400).json({ success: false, message: 'The text is too long.' });
    const row = await LegalDoc.findOneAndUpdate({ key }, { $set: { text, doc } }, { new: true, upsert: true }).lean();
    return res.json({ success: true, key, saved: true, doc: row.doc, text: row.text, updatedAt: row.updatedAt, sections: doc.sections.length });
  } catch (error) {
    console.error('legal update', error);
    return res.status(500).json({ success: false, message: 'Could not save the page' });
  }
};

// DELETE /api/legal/:key -> back to the 3 Dec 2026 text
export const resetLegal = async (req, res) => {
  const key = keyOf(req, res);
  if (!key) return;
  try {
    await LegalDoc.deleteOne({ key });
    const doc = defaults[key];
    return res.json({ success: true, key, saved: false, doc, text: legalDocToText(doc) });
  } catch (error) {
    console.error('legal reset', error);
    return res.status(500).json({ success: false, message: 'Could not reset the page' });
  }
};
