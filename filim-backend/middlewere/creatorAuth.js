// Creator Space sign-in check. Always on (it does not follow AUTH_ENFORCE):
// these routes are only for the creator's own records.
import Creator from '../modles/creator.js';
import { readCreatorToken } from '../utils/creatorTokens.js';

export const requireCreator = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const payload = readCreatorToken(header.startsWith('Bearer ') ? header.slice(7).trim() : '');
  const signedOut = () => res.status(401).json({ success: false, message: 'Please log in again.' });
  if (!payload) return signedOut();
  try {
    const creator = await Creator.findById(payload.sub);
    if (!creator || creator.disabled || (creator.tokenVersion || 0) !== (payload.ver || 0)) return signedOut();
    req.creator = creator;
    return next();
  } catch {
    return signedOut();
  }
};
