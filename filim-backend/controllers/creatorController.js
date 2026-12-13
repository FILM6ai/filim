// CREATOR SPACE (FILM6 V2): filmmakers' accounts, their profile and the films
// they present for the FILM6 streaming catalogue - plus the admin side that
// reviews them.
//
// Creator routes check their own token (middlewere/creatorAuth.js) and only
// ever touch the signed-in creator's own records. Admin routes sit behind the
// admin sign-in like the rest of the panel.

import crypto from 'crypto';
import Creator from '../modles/creator.js';
import CreatorFilm, { FILM_STATUSES } from '../modles/creatorFilm.js';
import { hashPassword, verifyPassword, randomPassword } from '../utils/authTokens.js';
import { createCreatorToken } from '../utils/creatorTokens.js';
import { sendTeamEmail, sendCreatorEmail } from '../utils/notify.js';
import { ADMIN_URL } from './notifyController.js';

const MIN_PASSWORD_LENGTH = 8;
const MAX_FAILED_ATTEMPTS = 8;
const LOCKOUT_MINUTES = 15;
const MAX_UNDER_REVIEW = 10;
const MAX_FILMS = 60;

const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;

const text = (value, max) => String(value ?? '').trim().slice(0, max);

// "instagram.com/me" -> "https://instagram.com/me"; anything that is not a
// plain web address is dropped rather than stored.
const cleanUrl = (value) => {
  let v = String(value ?? '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  if (v.length > 500 || !/^https?:\/\/[^\s<>"'`]+\.[^\s<>"'`]+$/i.test(v)) return null;
  return v;
};

// What a creator (or the admin) sees of an account. Never the hash, never the
// login counters.
const publicCreator = (c) => ({
  id: String(c._id),
  name: c.name,
  email: c.email,
  photo: c.photo || '',
  bio: c.bio || '',
  country: c.country || '',
  links: {
    website: c.links?.website || '',
    instagram: c.links?.instagram || '',
    youtube: c.links?.youtube || '',
    x: c.links?.x || '',
    tiktok: c.links?.tiktok || '',
  },
  createdAt: c.createdAt,
});

const publicFilm = (f) => ({
  id: String(f._id),
  title: f.title,
  duration: f.duration,
  logline: f.logline,
  reviewLink: f.reviewLink,
  reviewPassword: f.reviewPassword,
  releaseDate: f.releaseDate,
  status: f.status,
  message: f.message,
  decidedAt: f.decidedAt,
  acceptedTermsAt: f.acceptedTermsAt || null,
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

const passwordProblem = (password) =>
  String(password || '').length < MIN_PASSWORD_LENGTH
    ? `Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`
    : String(password).length > 200
      ? 'That password is too long.'
      : null;

/* ------------------------------------------------------------ account -- */

export const register = async (req, res) => {
  try {
    const body = req.body || {};
    // Hidden field on the sign-up form: people never fill it, bots do.
    if (text(body.company, 10)) return res.status(400).json({ success: false, message: 'Could not create the account.' });

    const name = text(body.name, 80);
    const email = text(body.email, 200).toLowerCase();
    const password = String(body.password || '');

    if (!name) return res.status(400).json({ success: false, message: 'Please enter your name.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    const problem = passwordProblem(password);
    if (problem) return res.status(400).json({ success: false, message: problem });

    if (await Creator.exists({ email })) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists. Please log in.' });
    }

    const creator = await Creator.create({ name, email, passwordHash: hashPassword(password), lastLoginAt: new Date() });
    return res.status(201).json({ success: true, token: createCreatorToken(creator), creator: publicCreator(creator) });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists. Please log in.' });
    }
    console.error('creator register:', error);
    return res.status(500).json({ success: false, message: 'Could not create the account. Please try again.' });
  }
};

export const login = async (req, res) => {
  try {
    const email = text(req.body?.email, 200).toLowerCase();
    const password = String(req.body?.password || '');
    // Same answer for "no such account" and "wrong password".
    const reject = () => res.status(401).json({ success: false, message: 'Incorrect email or password.' });

    const creator = await Creator.findOne({ email }).select('+passwordHash');
    if (!creator || creator.disabled) return reject();

    if (creator.lockedUntil && creator.lockedUntil > new Date()) {
      const minutes = Math.ceil((creator.lockedUntil - new Date()) / 60000);
      return res.status(429).json({ success: false, message: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` });
    }

    if (!verifyPassword(password, creator.passwordHash)) {
      creator.failedLoginAttempts = (creator.failedLoginAttempts || 0) + 1;
      if (creator.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        creator.lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60000);
        creator.failedLoginAttempts = 0;
      }
      await creator.save();
      return reject();
    }

    creator.failedLoginAttempts = 0;
    creator.lockedUntil = null;
    creator.lastLoginAt = new Date();
    await creator.save();
    return res.status(200).json({ success: true, token: createCreatorToken(creator), creator: publicCreator(creator) });
  } catch (error) {
    console.error('creator login:', error);
    return res.status(500).json({ success: false, message: 'Could not log in. Please try again.' });
  }
};

export const me = async (req, res) => res.status(200).json({ success: true, creator: publicCreator(req.creator) });

export const updateProfile = async (req, res) => {
  try {
    const body = req.body || {};
    const c = req.creator;

    if (body.name !== undefined) {
      const name = text(body.name, 80);
      if (!name) return res.status(400).json({ success: false, message: 'Please enter your name.' });
      c.name = name;
    }
    if (body.bio !== undefined) c.bio = text(body.bio, 800);
    if (body.country !== undefined) c.country = text(body.country, 80);

    if (body.photo !== undefined) {
      const photo = String(body.photo || '').trim();
      // Only a picture uploaded through the Creator Space into this creator's
      // own folder on FILM6's Cloudinary.
      const cloud = process.env.CLOUDINARY_CLOUD_NAME;
      const ok =
        !photo ||
        (cloud &&
          photo.length < 600 &&
          photo.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) &&
          photo.includes(`/film6/creators/${c._id}/`) &&
          !/[\s"'<>`]/.test(photo));
      if (!ok) return res.status(400).json({ success: false, message: 'Please upload the photo again.' });
      c.photo = photo;
    }

    if (body.links && typeof body.links === 'object') {
      for (const key of ['website', 'instagram', 'youtube', 'x', 'tiktok']) {
        if (body.links[key] === undefined) continue;
        const url = cleanUrl(body.links[key]);
        if (url === null) return res.status(400).json({ success: false, message: `The ${key} link does not look like a web address.` });
        c.links[key] = url;
      }
    }

    await c.save();
    return res.status(200).json({ success: true, creator: publicCreator(c) });
  } catch (error) {
    console.error('creator updateProfile:', error);
    return res.status(500).json({ success: false, message: 'Could not save your profile.' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const creator = await Creator.findById(req.creator._id).select('+passwordHash');
    if (!verifyPassword(String(req.body?.currentPassword || ''), creator.passwordHash)) {
      return res.status(400).json({ success: false, message: 'Your current password is not correct.' });
    }
    const problem = passwordProblem(req.body?.newPassword);
    if (problem) return res.status(400).json({ success: false, message: problem });
    creator.passwordHash = hashPassword(String(req.body.newPassword));
    creator.tokenVersion = (creator.tokenVersion || 0) + 1; // signs out other devices
    await creator.save();
    return res.status(200).json({ success: true, token: createCreatorToken(creator) });
  } catch (error) {
    console.error('creator changePassword:', error);
    return res.status(500).json({ success: false, message: 'Could not change the password.' });
  }
};

// Signed parameters for uploading the profile photo straight to Cloudinary:
// pictures only, into this creator's own folder, resized on arrival.
export const photoSignature = async (req, res) => {
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!apiSecret || !apiKey || !cloudName) {
    return res.status(500).json({ success: false, message: 'Uploads are not available right now.' });
  }
  const params = {
    allowed_formats: 'jpg,jpeg,png,webp',
    folder: `film6/creators/${req.creator._id}`,
    timestamp: Math.round(Date.now() / 1000),
    transformation: 'c_limit,w_1200,h_1200',
  };
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  const signature = crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
  return res.status(200).json({ success: true, ...params, signature, apiKey, cloudName });
};

/* -------------------------------------------------------------- films -- */

const readFilm = (body) => {
  const title = text(body.title, 120);
  if (!title) return { error: 'Please enter the title of the film.' };
  const reviewLink = cleanUrl(body.reviewLink);
  if (!reviewLink) return { error: 'Please add a link where we can watch the film (YouTube, Vimeo, Drive...).' };
  const releaseDate = text(body.releaseDate, 20);
  if (releaseDate && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(releaseDate)) return { error: 'Please pick a valid date.' };
  return {
    film: {
      title,
      duration: text(body.duration, 20),
      logline: text(body.logline, 500),
      reviewLink,
      reviewPassword: text(body.reviewPassword, 100),
      releaseDate,
    },
  };
};

export const myFilms = async (req, res) => {
  const films = await CreatorFilm.find({ creator: req.creator._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json({ success: true, films: films.map(publicFilm) });
};

export const presentFilm = async (req, res) => {
  try {
    const { film, error } = readFilm(req.body || {});
    if (error) return res.status(400).json({ success: false, message: error });
    if (req.body?.acceptedTerms !== true) {
      return res.status(400).json({ success: false, message: 'Please confirm that you agree to the Terms of Use.' });
    }

    const [pending, total] = await Promise.all([
      CreatorFilm.countDocuments({ creator: req.creator._id, status: 'under_review' }),
      CreatorFilm.countDocuments({ creator: req.creator._id }),
    ]);
    if (pending >= MAX_UNDER_REVIEW) {
      return res.status(429).json({ success: false, message: `You already have ${MAX_UNDER_REVIEW} films under review. Please wait for our answer on those first.` });
    }
    if (total >= MAX_FILMS) return res.status(429).json({ success: false, message: 'You have reached the maximum number of films.' });

    const doc = await CreatorFilm.create({ ...film, creator: req.creator._id, acceptedTermsAt: new Date() });
    // Tell the FILM6 team (never blocks or fails the submission).
    await sendTeamEmail(`New film presented: ${film.title}`, [
      ['Film', film.title],
      ['By', `${req.creator.name} (${req.creator.email})`],
      ['Duration', film.duration],
      ['Logline', film.logline],
      ['Link to watch', film.reviewLink],
    ], { link: `${ADMIN_URL}/creators` });
    return res.status(201).json({ success: true, film: publicFilm(doc) });
  } catch (error) {
    console.error('creator presentFilm:', error);
    return res.status(500).json({ success: false, message: 'Could not send the film. Please try again.' });
  }
};

// A creator can correct or withdraw a film only while it is under review.
const ownPendingFilm = async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(String(req.params.id))) {
    res.status(404).json({ success: false, message: 'Film not found.' });
    return null;
  }
  const doc = await CreatorFilm.findOne({ _id: req.params.id, creator: req.creator._id });
  if (!doc) {
    res.status(404).json({ success: false, message: 'Film not found.' });
    return null;
  }
  if (doc.status !== 'under_review') {
    res.status(409).json({ success: false, message: 'This film has already been reviewed, so it can no longer be changed.' });
    return null;
  }
  return doc;
};

export const updateFilm = async (req, res) => {
  try {
    const doc = await ownPendingFilm(req, res);
    if (!doc) return undefined;
    const { film, error } = readFilm(req.body || {});
    if (error) return res.status(400).json({ success: false, message: error });
    Object.assign(doc, film);
    await doc.save();
    return res.status(200).json({ success: true, film: publicFilm(doc) });
  } catch (error) {
    console.error('creator updateFilm:', error);
    return res.status(500).json({ success: false, message: 'Could not save the film.' });
  }
};

export const withdrawFilm = async (req, res) => {
  try {
    const doc = await ownPendingFilm(req, res);
    if (!doc) return undefined;
    await doc.deleteOne();
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('creator withdrawFilm:', error);
    return res.status(500).json({ success: false, message: 'Could not withdraw the film.' });
  }
};

/* -------------------------------------------------------------- admin -- */

export const adminListFilms = async (req, res) => {
  try {
    const filter = FILM_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
    const films = await CreatorFilm.find(filter).sort({ createdAt: -1 }).limit(500).populate('creator').lean();
    const counts = Object.fromEntries(
      await Promise.all(FILM_STATUSES.map(async (s) => [s, await CreatorFilm.countDocuments({ status: s })])),
    );
    return res.status(200).json({
      success: true,
      counts,
      films: films.map((f) => ({ ...publicFilm(f), creator: f.creator ? publicCreator(f.creator) : null })),
    });
  } catch (error) {
    console.error('admin films:', error);
    return res.status(500).json({ success: false, message: 'Could not load the films.' });
  }
};

export const adminUpdateFilm = async (req, res) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(String(req.params.id))) return res.status(404).json({ success: false, message: 'Film not found.' });
    const doc = await CreatorFilm.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Film not found.' });
    const { status, message } = req.body || {};
    const before = { status: doc.status, message: doc.message || '' };
    if (status !== undefined) {
      if (!FILM_STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Unknown status.' });
      if (status !== doc.status) doc.decidedAt = status === 'under_review' ? null : new Date();
      doc.status = status;
    }
    if (message !== undefined) doc.message = text(message, 1500);
    await doc.save();
    // Tell the filmmaker when the status (or the team's message) changed.
    let emailed = null;
    if (doc.status !== before.status || (doc.message || '') !== before.message) {
      const creator = await Creator.findById(doc.creator).select('email name').lean();
      emailed = await sendCreatorEmail({
        to: creator?.email,
        name: creator?.name,
        subject: `FILM6 - update on your film "${doc.title}"`,
        intro: `The status of the film you presented on FILM6, "${doc.title}", has been updated. Log in to your Creator Space to see it.`,
        // Status and message are NOT in the email: the filmmaker logs in to
        // see them (Francois, 13 Dec - brings them back to the site).
        linkText: 'See the update in my Creator Space',
        link: 'https://www.film6.ai/creators/space',
      });
    }
    return res.status(200).json({ success: true, film: publicFilm(doc), emailed });
  } catch (error) {
    console.error('admin update film:', error);
    return res.status(500).json({ success: false, message: 'Could not save.' });
  }
};

export const adminDeleteFilm = async (req, res) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(String(req.params.id))) return res.status(404).json({ success: false, message: 'Film not found.' });
    await CreatorFilm.deleteOne({ _id: req.params.id });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('admin delete film:', error);
    return res.status(500).json({ success: false, message: 'Could not delete.' });
  }
};

export const adminListCreators = async (req, res) => {
  try {
    const creators = await Creator.find({}).sort({ createdAt: -1 }).limit(1000).lean();
    const counts = await CreatorFilm.aggregate([{ $group: { _id: '$creator', n: { $sum: 1 } } }]);
    const byCreator = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    return res.status(200).json({
      success: true,
      creators: creators.map((c) => ({
        ...publicCreator(c),
        disabled: Boolean(c.disabled),
        lastLoginAt: c.lastLoginAt,
        films: byCreator[String(c._id)] || 0,
      })),
    });
  } catch (error) {
    console.error('admin creators:', error);
    return res.status(500).json({ success: false, message: 'Could not load the creators.' });
  }
};

export const adminUpdateCreator = async (req, res) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(String(req.params.id))) return res.status(404).json({ success: false, message: 'Creator not found.' });
    const creator = await Creator.findById(req.params.id);
    if (!creator) return res.status(404).json({ success: false, message: 'Creator not found.' });
    if (typeof req.body?.disabled === 'boolean') {
      creator.disabled = req.body.disabled;
      creator.tokenVersion = (creator.tokenVersion || 0) + 1;
    }
    await creator.save();
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('admin update creator:', error);
    return res.status(500).json({ success: false, message: 'Could not save.' });
  }
};

// Until password-reset emails exist: the admin makes a temporary password and
// passes it on to the creator, who changes it in their space.
export const adminResetCreatorPassword = async (req, res) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(String(req.params.id))) return res.status(404).json({ success: false, message: 'Creator not found.' });
    const creator = await Creator.findById(req.params.id);
    if (!creator) return res.status(404).json({ success: false, message: 'Creator not found.' });
    const temporary = randomPassword(9);
    creator.passwordHash = hashPassword(temporary);
    creator.tokenVersion = (creator.tokenVersion || 0) + 1;
    creator.failedLoginAttempts = 0;
    creator.lockedUntil = null;
    await creator.save();
    return res.status(200).json({ success: true, temporaryPassword: temporary });
  } catch (error) {
    console.error('admin reset creator password:', error);
    return res.status(500).json({ success: false, message: 'Could not reset the password.' });
  }
};
