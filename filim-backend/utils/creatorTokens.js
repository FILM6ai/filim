// Creator Space sessions (FILM6 V2). Same token format as the admin's
// (utils/authTokens.js) but signed with a key of its own, so the two kinds of
// account are sealed off from each other: a creator token is rejected by
// every admin route and an admin token by every creator route.

import crypto from 'crypto';
import { deriveKey } from './authTokens.js';

const sign = (data) => crypto.createHmac('sha256', deriveKey('film6-creator-v1')).update(data).digest();

// A month: creators come back now and then to check a status, and the session
// can still be ended at once by changing the password (tokenVersion).
export const CREATOR_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export const createCreatorToken = (creator) => {
  const now = Math.floor(Date.now() / 1000);
  const body = Buffer.from(
    JSON.stringify({ sub: String(creator._id), kind: 'creator', ver: creator.tokenVersion || 0, iat: now, exp: now + CREATOR_TOKEN_TTL_SECONDS }),
  ).toString('base64url');
  return `${body}.${sign(body).toString('base64url')}`;
};

export const readCreatorToken = (token) => {
  try {
    const [body, signature] = String(token || '').split('.');
    if (!body || !signature) return null;
    const given = Buffer.from(signature, 'base64url');
    const expected = sign(body);
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload?.kind !== 'creator') return null;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
};
