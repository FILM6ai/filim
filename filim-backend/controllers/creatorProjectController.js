// CREATOR SPACE - project funding: creators present a project (synopsis,
// poster, trailer, budget...) and FILM6 reviews it from the admin.
import { sendTeamEmail, sendCreatorEmail } from '../utils/notify.js';
import Creator from '../modles/creator.js';
import { ADMIN_URL } from './notifyController.js';
import CreatorProject, {
  PROJECT_STATUSES, PROJECT_FORMATS, PROJECT_STAGES, PROJECT_CURRENCIES, PROJECT_ORIENTATIONS,
} from '../modles/creatorProject.js';

const MAX_PENDING = 10;
const MAX_PROJECTS = 40;

const text = (value, max) => String(value ?? '').trim().slice(0, max);
const cleanUrl = (value) => {
  let v = String(value ?? '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  if (v.length > 500 || !/^https?:\/\/[^\s<>"'`]+\.[^\s<>"'`]+$/i.test(v)) return null;
  return v;
};
const amount = (value) => {
  const n = Number(String(value ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), 1e12) : 0;
};
const isId = (id) => /^[a-f0-9]{24}$/i.test(String(id));

export const publicProject = (p) => ({
  id: String(p._id),
  title: p.title,
  logline: p.logline,
  synopsis: p.synopsis,
  poster: p.poster,
  trailerUrl: p.trailerUrl,
  genre: p.genre,
  format: p.format,
  stage: p.stage,
  orientation: p.orientation || 'horizontal',
  productionDuration: p.productionDuration || '',
  currency: p.currency,
  totalBudget: p.totalBudget,
  amountSought: p.amountSought,
  fundingUse: p.fundingUse,
  team: p.team,
  pitchDeckUrl: p.pitchDeckUrl,
  status: p.status,
  message: p.message,
  decidedAt: p.decidedAt,
  acceptedTermsAt: p.acceptedTermsAt || null,
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

// Validates the form. The poster must be a picture this creator uploaded
// through the Creator Space (their own Cloudinary folder).
const readProject = (body, creatorId) => {
  const title = text(body.title, 120);
  if (!title) return { error: 'Please enter the title of the project.' };
  const synopsis = text(body.synopsis, 5000);
  if (!synopsis) return { error: 'Please write a short synopsis.' };

  const trailerUrl = cleanUrl(body.trailerUrl);
  if (trailerUrl === null) return { error: 'The trailer link does not look like a web address.' };
  const pitchDeckUrl = cleanUrl(body.pitchDeckUrl);
  if (pitchDeckUrl === null) return { error: 'The pitch deck link does not look like a web address.' };

  const poster = String(body.poster || '').trim();
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (
    poster &&
    !(cloud && poster.length < 600 && poster.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) &&
      poster.includes(`/film6/creators/${creatorId}/`) && !/[\s"'<>`]/.test(poster))
  ) {
    return { error: 'Please upload the poster again.' };
  }

  return {
    project: {
      title,
      logline: text(body.logline, 300),
      synopsis,
      poster,
      trailerUrl,
      genre: text(body.genre, 80),
      format: PROJECT_FORMATS.includes(body.format) ? body.format : 'other',
      stage: PROJECT_STAGES.includes(body.stage) ? body.stage : 'development',
      orientation: PROJECT_ORIENTATIONS.includes(body.orientation) ? body.orientation : 'horizontal',
      productionDuration: text(body.productionDuration, 60),
      currency: PROJECT_CURRENCIES.includes(body.currency) ? body.currency : 'EUR',
      totalBudget: amount(body.totalBudget),
      amountSought: amount(body.amountSought),
      fundingUse: text(body.fundingUse, 2000),
      team: text(body.team, 2000),
      pitchDeckUrl,
    },
  };
};

/* ------------------------------------------------------------ creator -- */

export const myProjects = async (req, res) => {
  const projects = await CreatorProject.find({ creator: req.creator._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json({ success: true, projects: projects.map(publicProject) });
};

export const presentProject = async (req, res) => {
  try {
    const { project, error } = readProject(req.body || {}, req.creator._id);
    if (error) return res.status(400).json({ success: false, message: error });
    if (req.body?.acceptedTerms !== true) {
      return res.status(400).json({ success: false, message: 'Please confirm that you agree to the Terms of Use.' });
    }
    const [pending, total] = await Promise.all([
      CreatorProject.countDocuments({ creator: req.creator._id, status: 'under_review' }),
      CreatorProject.countDocuments({ creator: req.creator._id }),
    ]);
    if (pending >= MAX_PENDING) {
      return res.status(429).json({ success: false, message: `You already have ${MAX_PENDING} projects under review.` });
    }
    if (total >= MAX_PROJECTS) return res.status(429).json({ success: false, message: 'You have reached the maximum number of projects.' });
    const doc = await CreatorProject.create({ ...project, creator: req.creator._id, acceptedTermsAt: new Date() });
    await sendTeamEmail(`New project for funding: ${project.title}`, [
      ['Project', project.title],
      ['By', `${req.creator.name} (${req.creator.email})`],
      ['Logline', project.logline],
      ['Budget', `${project.totalBudget} ${project.currency}`],
      ['Looking for', `${project.amountSought} ${project.currency}`],
    ], { link: `${ADMIN_URL}/creators` });
    return res.status(201).json({ success: true, project: publicProject(doc) });
  } catch (error) {
    console.error('creator presentProject:', error);
    return res.status(500).json({ success: false, message: 'Could not send the project. Please try again.' });
  }
};

const ownPendingProject = async (req, res) => {
  const doc = isId(req.params.id) ? await CreatorProject.findOne({ _id: req.params.id, creator: req.creator._id }) : null;
  if (!doc) {
    res.status(404).json({ success: false, message: 'Project not found.' });
    return null;
  }
  if (doc.status !== 'under_review') {
    res.status(409).json({ success: false, message: 'This project has already been reviewed, so it can no longer be changed.' });
    return null;
  }
  return doc;
};

export const updateProject = async (req, res) => {
  try {
    const doc = await ownPendingProject(req, res);
    if (!doc) return undefined;
    const { project, error } = readProject(req.body || {}, req.creator._id);
    if (error) return res.status(400).json({ success: false, message: error });
    Object.assign(doc, project);
    await doc.save();
    return res.status(200).json({ success: true, project: publicProject(doc) });
  } catch (error) {
    console.error('creator updateProject:', error);
    return res.status(500).json({ success: false, message: 'Could not save the project.' });
  }
};

export const withdrawProject = async (req, res) => {
  try {
    const doc = await ownPendingProject(req, res);
    if (!doc) return undefined;
    await doc.deleteOne();
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('creator withdrawProject:', error);
    return res.status(500).json({ success: false, message: 'Could not withdraw the project.' });
  }
};

/* -------------------------------------------------------------- admin -- */

export const adminListProjects = async (req, res) => {
  try {
    const filter = PROJECT_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
    const projects = await CreatorProject.find(filter).sort({ createdAt: -1 }).limit(500).populate('creator', 'name email photo country').lean();
    const counts = Object.fromEntries(
      await Promise.all(PROJECT_STATUSES.map(async (s) => [s, await CreatorProject.countDocuments({ status: s })])),
    );
    return res.status(200).json({
      success: true,
      counts,
      projects: projects.map((p) => ({
        ...publicProject(p),
        creator: p.creator ? { id: String(p.creator._id), name: p.creator.name, email: p.creator.email, photo: p.creator.photo || '', country: p.creator.country || '' } : null,
      })),
    });
  } catch (error) {
    console.error('admin projects:', error);
    return res.status(500).json({ success: false, message: 'Could not load the projects.' });
  }
};

const PROJECT_STATUS_LABELS = { under_review: 'Under review', shortlisted: 'Shortlisted', funded: 'Funded', not_selected: 'Not selected' };

export const adminUpdateProject = async (req, res) => {
  try {
    const doc = isId(req.params.id) ? await CreatorProject.findById(req.params.id) : null;
    if (!doc) return res.status(404).json({ success: false, message: 'Project not found.' });
    const { status, message } = req.body || {};
    const before = { status: doc.status, message: doc.message || '' };
    if (status !== undefined) {
      if (!PROJECT_STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Unknown status.' });
      if (status !== doc.status) doc.decidedAt = status === 'under_review' ? null : new Date();
      doc.status = status;
    }
    if (message !== undefined) doc.message = text(message, 1500);
    await doc.save();
    let emailed = null;
    if (doc.status !== before.status || (doc.message || '') !== before.message) {
      const creator = await Creator.findById(doc.creator).select('email name').lean();
      const label = PROJECT_STATUS_LABELS[doc.status] || doc.status;
      emailed = await sendCreatorEmail({
        to: creator?.email,
        name: creator?.name,
        subject: `FILM6 - your project "${doc.title}": ${label}`,
        intro: `The status of the project you presented for funding on FILM6, "${doc.title}", has been updated:`,
        status: label,
        message: doc.message,
        link: 'https://www.film6.ai/creators/space',
      });
    }
    return res.status(200).json({ success: true, project: publicProject(doc), emailed });
  } catch (error) {
    console.error('admin update project:', error);
    return res.status(500).json({ success: false, message: 'Could not save.' });
  }
};

export const adminDeleteProject = async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: 'Project not found.' });
    await CreatorProject.deleteOne({ _id: req.params.id });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('admin delete project:', error);
    return res.status(500).json({ success: false, message: 'Could not delete.' });
  }
};
