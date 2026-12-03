'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowIcon } from '../ui';
import { creatorApi, errorMessage, uploadCreatorImage } from '@/utils/creatorApi';
import { Field, Notice, SubmitButton, TermsCheck, inputClass } from './fields';

// "Project funding" in the Creator Space: projects presented to FILM6 for
// funding - a more detailed form than "Present your film", and a status FILM6
// sets from the admin (under review / shortlisted / funded / not selected).

const FORMATS = [
  ['feature', 'Feature film'],
  ['short', 'Short film'],
  ['series', 'Series'],
  ['documentary', 'Documentary'],
  ['music_video', 'Music video'],
  ['other', 'Other'],
];
const STAGES = [
  ['development', 'Development'],
  ['pre_production', 'Pre-production'],
  ['production', 'Production'],
  ['post_production', 'Post-production'],
];
const CURRENCIES = ['EUR', 'USD', 'GBP'];
const ORIENTATIONS = [
  ['horizontal', 'Horizontal (16:9)'],
  ['vertical', 'Vertical (9:16)'],
];
const label = (list, key) => list.find(([k]) => k === key)?.[1] || key;

const STATUS = {
  under_review: ['Under review', 'border-amber-300/30 bg-amber-300/10 text-amber-200'],
  shortlisted: ['Shortlisted', 'border-ice/40 bg-ice/10 text-ice'],
  funded: ['Funded', 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200'],
  not_selected: ['Not selected', 'border-white/15 bg-white/5 text-white/60'],
};
const Badge = ({ status }) => {
  const [text, cls] = STATUS[status] || STATUS.under_review;
  return <span className={`inline-flex rounded-full border px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.14em] ${cls}`}>{text}</span>;
};

const money = (n, currency) => {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n || 0);
  } catch {
    return `${n || 0} ${currency}`;
  }
};

const EMPTY = {
  title: '',
  logline: '',
  synopsis: '',
  poster: '',
  trailerUrl: '',
  genre: '',
  format: 'feature',
  stage: 'development',
  orientation: 'horizontal',
  productionDuration: '',
  currency: 'EUR',
  totalBudget: '',
  amountSought: '',
  fundingUse: '',
  team: '',
  pitchDeckUrl: '',
};

/* --------------------------------------------------------------- form -- */

const ProjectForm = ({ initial, onSaved, onCancel }) => {
  const editing = Boolean(initial?.id);
  const [p, setP] = useState({ ...EMPTY, ...(initial || {}) });
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setP({ ...p, [key]: e.target.value });

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadCreatorImage(file);
      setP((prev) => ({ ...prev, poster: url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? '']));
      if (editing) await creatorApi('put', `/projects/${initial.id}`, payload);
      else await creatorApi('post', '/projects', { ...payload, acceptedTerms: accepted });
      onSaved(editing ? 'Your changes are saved.' : 'Thank you! Your project is now under review. We will let you know here.');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const select = (key, options) => (
    <select className={`${inputClass} [color-scheme:dark]`} value={p[key]} onChange={set(key)}>
      {options.map(([k, l]) => (
        <option key={k} value={k}>
          {l}
        </option>
      ))}
    </select>
  );

  return (
    <form onSubmit={submit} className='space-y-6 rounded-[24px] border border-white/10 bg-panel p-6 sm:p-8'>
      <div>
        <h2 className='font-display text-[26px] font-semibold'>{editing ? 'Edit your project' : 'Present a project for funding'}</h2>
        <p className='mt-2 font-body text-[14px] leading-[1.7] text-white/55'>
          Tell us about the film you want to make. FILM6 reviews every project and gets back to you here.
        </p>
      </div>

      <div className='grid gap-5 sm:grid-cols-[1fr_180px]'>
        <div className='space-y-5'>
          <Field label='Project title *'>
            <input className={inputClass} value={p.title} onChange={set('title')} required maxLength={120} />
          </Field>
          <Field label='Logline' hint='One sentence that sums up the story.'>
            <input className={inputClass} value={p.logline} onChange={set('logline')} maxLength={300} />
          </Field>
        </div>
        <div>
          <span className='mb-2 block font-body text-[13px] font-semibold text-white/80'>Poster</span>
          <label className='flex aspect-[2/3] cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-ink text-center hover:border-ice'>
            {p.poster ? (
              <img src={p.poster} alt='' className='h-full w-full object-cover' />
            ) : (
              <span className='px-3 font-body text-[12px] text-white/45'>{uploading ? 'Uploading…' : 'Click to upload (JPG, PNG)'}</span>
            )}
            <input type='file' accept='image/jpeg,image/png,image/webp' className='hidden' disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          {p.poster && (
            <button type='button' onClick={() => setP({ ...p, poster: '' })} className='mt-2 font-body text-[12px] text-white/50 hover:text-white'>
              Remove poster
            </button>
          )}
        </div>
      </div>

      <Field label='Synopsis *'>
        <textarea className={inputClass} rows={6} value={p.synopsis} onChange={set('synopsis')} required maxLength={5000} />
      </Field>

      <div className='grid gap-5 sm:grid-cols-3'>
        <Field label='Type'>{select('format', FORMATS)}</Field>
        <Field label='Format'>{select('orientation', ORIENTATIONS)}</Field>
        <Field label='Genre' hint='e.g. Sci-fi, Drama'>
          <input className={inputClass} value={p.genre} onChange={set('genre')} maxLength={80} />
        </Field>
      </div>
      <div className='grid gap-5 sm:grid-cols-2'>
        <Field label='Stage'>{select('stage', STAGES)}</Field>
        <Field label='Production duration' hint='e.g. 3 months, 6 weeks'>
          <input className={inputClass} value={p.productionDuration} onChange={set('productionDuration')} maxLength={60} />
        </Field>
      </div>

      <Field label='Trailer or teaser link' hint='Bunny, YouTube, Vimeo, Drive... Private or unlisted is fine.'>
        <input className={inputClass} value={p.trailerUrl} onChange={set('trailerUrl')} placeholder='https://' maxLength={500} />
      </Field>

      <div className='grid gap-5 sm:grid-cols-[120px_1fr_1fr]'>
        <Field label='Currency'>{select('currency', CURRENCIES.map((c) => [c, c]))}</Field>
        <Field label='Total budget'>
          <input className={inputClass} inputMode='numeric' value={p.totalBudget} onChange={set('totalBudget')} placeholder='e.g. 250000' />
        </Field>
        <Field label='Amount you are looking for'>
          <input className={inputClass} inputMode='numeric' value={p.amountSought} onChange={set('amountSought')} placeholder='e.g. 100000' />
        </Field>
      </div>

      <Field label='What the funding is for' hint='e.g. VFX, cast, shooting days, post-production...'>
        <textarea className={inputClass} rows={3} value={p.fundingUse} onChange={set('fundingUse')} maxLength={2000} />
      </Field>
      <Field label='Team and attached talent' hint='Director, producers, cast, partners already on board.'>
        <textarea className={inputClass} rows={3} value={p.team} onChange={set('team')} maxLength={2000} />
      </Field>
      <Field label='Pitch deck link' hint='Optional - Google Drive, Dropbox, PDF link...'>
        <input className={inputClass} value={p.pitchDeckUrl} onChange={set('pitchDeckUrl')} placeholder='https://' maxLength={500} />
      </Field>

      {!editing && <TermsCheck checked={accepted} onChange={setAccepted} />}
      <Notice>{error}</Notice>
      <div className='flex flex-wrap items-center gap-3'>
        <SubmitButton busy={busy || uploading}>
          {editing ? 'Save changes' : 'Send my project'} <ArrowIcon />
        </SubmitButton>
        {onCancel && (
          <button type='button' onClick={onCancel} className='rounded-full border border-white/20 px-6 py-3.5 font-body text-[14px] font-semibold text-white hover:border-white/60'>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

/* --------------------------------------------------------------- list -- */

const Projects = () => {
  const [projects, setProjects] = useState(null);
  const [mode, setMode] = useState('list'); // list | new | edit
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(
    () =>
      creatorApi('get', '/projects')
        .then(({ data }) => setProjects(data.projects || []))
        .catch(() => setProjects([])),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const saved = async (message) => {
    await load();
    setMode('list');
    setEditing(null);
    setNotice(message);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const withdraw = async (project) => {
    if (!window.confirm(`Withdraw "${project.title}"? It will be removed from our review.`)) return;
    try {
      await creatorApi('delete', `/projects/${project.id}`);
      await load();
      setNotice('The project was withdrawn.');
    } catch (err) {
      window.alert(errorMessage(err));
    }
  };

  if (mode === 'new') return <ProjectForm onSaved={saved} onCancel={() => setMode('list')} />;
  if (mode === 'edit' && editing) return <ProjectForm initial={editing} onSaved={saved} onCancel={() => setMode('list')} />;

  return (
    <div className='space-y-5'>
      <Notice kind='ok'>{notice}</Notice>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <p className='max-w-[52ch] font-body text-[14px] leading-[1.7] text-white/55'>
          Looking for funding for your next film? Present your project to FILM6: synopsis, poster, trailer, budget and production plan.
        </p>
        <button
          type='button'
          onClick={() => {
            setNotice('');
            setMode('new');
          }}
          className='inline-flex items-center gap-2 rounded-full bg-ice px-6 py-3 font-body text-[14px] font-semibold text-ink hover:bg-white'
        >
          New project <ArrowIcon />
        </button>
      </div>

      {projects === null ? (
        <p className='font-body text-white/50'>Loading…</p>
      ) : projects.length === 0 ? (
        <div className='rounded-[24px] border border-dashed border-white/15 bg-panel/60 p-10 text-center'>
          <h2 className='font-display text-[22px] font-semibold'>No project yet</h2>
          <p className='mx-auto mt-2 max-w-[44ch] font-body text-[14px] leading-[1.7] text-white/55'>
            Present your first project and follow its status here.
          </p>
        </div>
      ) : (
        projects.map((p) => (
          <article key={p.id} className='flex flex-col gap-5 rounded-[22px] border border-white/10 bg-panel p-5 sm:flex-row sm:p-6'>
            <div className='aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-ink'>
              {p.poster && <img src={p.poster} alt='' className='h-full w-full object-cover' />}
            </div>
            <div className='min-w-0 flex-1'>
              <div className='flex flex-wrap items-start justify-between gap-3'>
                <div className='min-w-0'>
                  <h3 className='font-display text-[22px] font-semibold leading-tight'>{p.title}</h3>
                  <p className='mt-1 font-body text-[13px] text-white/50'>
                    {[label(FORMATS, p.format), label(ORIENTATIONS, p.orientation).replace(/ \(.*\)/, ''), label(STAGES, p.stage), p.genre, p.productionDuration && `${p.productionDuration} production`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <Badge status={p.status} />
              </div>
              {p.logline && <p className='mt-3 font-body text-[14px] italic leading-[1.6] text-white/70'>{p.logline}</p>}
              <p className='mt-3 font-body text-[13px] text-white/60'>
                Budget {money(p.totalBudget, p.currency)} · Looking for {money(p.amountSought, p.currency)}
              </p>
              {p.message && (
                <div className='mt-4 rounded-xl border border-white/10 bg-ink px-4 py-3'>
                  <div className='font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45'>Message from FILM6</div>
                  <p className='mt-1 whitespace-pre-line font-body text-[14px] leading-[1.7] text-white/80'>{p.message}</p>
                </div>
              )}
              {p.status === 'under_review' && (
                <div className='mt-4 flex gap-4 border-t border-white/10 pt-4 font-body text-[13px]'>
                  <button
                    type='button'
                    onClick={() => {
                      setNotice('');
                      setEditing(p);
                      setMode('edit');
                    }}
                    className='font-semibold text-white hover:text-ice'
                  >
                    Edit
                  </button>
                  <button type='button' onClick={() => withdraw(p)} className='text-white/50 hover:text-red-300'>
                    Withdraw
                  </button>
                </div>
              )}
            </div>
          </article>
        ))
      )}
    </div>
  );
};

export default Projects;
