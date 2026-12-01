'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Container, Eyebrow, ArrowIcon } from '../ui';
import { creatorApi, errorMessage, getToken, logout, setToken } from '@/utils/creatorApi';
import { Field, Notice, SubmitButton, StatusBadge, inputClass } from './fields';

// The creator's own space once logged in: their films and where each one
// stands, the "Present your film" form, their profile and password.

// Order and first tab as Francois asked (1 Dec): Profile first.
const TABS = [
  ['profile', 'Profile'],
  ['films', 'My films'],
  ['present', 'Present a film'],
  ['password', 'Password'],
];

// "9" -> "9 min"; anything already written out stays as typed.
const showDuration = (d) => (/^\d+$/.test(String(d || '').trim()) ? `${String(d).trim()} min` : d);

const EMPTY_FILM = { title: '', duration: '', releaseDate: '', logline: '', reviewLink: '', reviewPassword: '' };

/* ---------------------------------------------------------- film form -- */

const FilmForm = ({ initial, onSaved, onCancel }) => {
  const editing = Boolean(initial?.id);
  const [film, setFilm] = useState({ ...EMPTY_FILM, ...(initial || {}) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setFilm({ ...film, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = Object.fromEntries(Object.keys(EMPTY_FILM).map((k) => [k, film[k] || '']));
      if (editing) await creatorApi('put', `/films/${initial.id}`, payload);
      else await creatorApi('post', '/films', payload);
      onSaved(editing ? 'Your changes are saved.' : 'Thank you! Your film is now under review. We will let you know here.');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className='space-y-5 rounded-[24px] border border-white/10 bg-panel p-6 sm:p-8'>
      <div>
        <h2 className='font-display text-[26px] font-semibold'>{editing ? 'Edit your film' : 'Present your film'}</h2>
        <p className='mt-2 font-body text-[14px] leading-[1.7] text-white/55'>
          Selected films join the FILM6 streaming catalogue. All we need is a few details and a link to watch it.
        </p>
      </div>
      <Field label='Title of the film *'>
        <input className={inputClass} value={film.title} onChange={set('title')} required maxLength={120} />
      </Field>
      <div className='grid gap-5 sm:grid-cols-2'>
        <Field label='Duration' hint='e.g. 12 min'>
          <input className={inputClass} value={film.duration} onChange={set('duration')} maxLength={20} />
        </Field>
        <Field label='Release date'>
          <input className={`${inputClass} [color-scheme:dark]`} type='date' value={film.releaseDate} onChange={set('releaseDate')} />
        </Field>
      </div>
      <Field label='Logline' hint='One or two sentences about the story.'>
        <textarea className={inputClass} rows={3} value={film.logline} onChange={set('logline')} maxLength={500} />
      </Field>
      <Field label='Link to watch the film *' hint='YouTube, Vimeo, Google Drive, Dropbox... Private or unlisted is fine.'>
        <input className={inputClass} value={film.reviewLink} onChange={set('reviewLink')} required placeholder='https://' maxLength={500} />
      </Field>
      <Field label='Password for the link' hint='Only if the link is password-protected.'>
        <input className={inputClass} value={film.reviewPassword} onChange={set('reviewPassword')} maxLength={100} autoComplete='off' />
      </Field>
      <Notice>{error}</Notice>
      <div className='flex flex-wrap items-center gap-3'>
        <SubmitButton busy={busy}>
          {editing ? 'Save changes' : 'Send my film'} <ArrowIcon />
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

/* -------------------------------------------------------------- films -- */

const FilmList = ({ films, onEdit, onWithdraw, onPresent }) => {
  if (!films.length) {
    return (
      <div className='rounded-[24px] border border-dashed border-white/15 bg-panel/60 p-10 text-center'>
        <h2 className='font-display text-[24px] font-semibold'>No film yet</h2>
        <p className='mx-auto mt-2 max-w-[44ch] font-body text-[14px] leading-[1.7] text-white/55'>
          Present your first film: we review every film for the FILM6 streaming catalogue.
        </p>
        <button type='button' onClick={onPresent} className='mt-6 inline-flex items-center gap-2 rounded-full bg-ice px-6 py-3 font-body text-[14px] font-semibold text-ink hover:bg-white'>
          Present a film <ArrowIcon />
        </button>
      </div>
    );
  }
  return (
    <div className='space-y-4'>
      {films.map((f) => (
        <article key={f.id} className='rounded-[22px] border border-white/10 bg-panel p-6'>
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div className='min-w-0'>
              <h3 className='font-display text-[22px] font-semibold leading-tight'>{f.title}</h3>
              <p className='mt-1 font-body text-[13px] text-white/50'>
                {[showDuration(f.duration), f.releaseDate, `sent ${new Date(f.createdAt).toLocaleDateString()}`].filter(Boolean).join(' · ')}
              </p>
            </div>
            <StatusBadge status={f.status} />
          </div>
          {f.logline && <p className='mt-4 font-body text-[14px] leading-[1.7] text-white/70'>{f.logline}</p>}
          <a href={f.reviewLink} target='_blank' rel='noopener noreferrer' className='mt-3 inline-block break-all font-body text-[13px] text-ice hover:underline'>
            {f.reviewLink}
          </a>
          {f.message && (
            <div className='mt-4 rounded-xl border border-white/10 bg-ink px-4 py-3'>
              <div className='font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45'>Message from FILM6</div>
              <p className='mt-1 whitespace-pre-line font-body text-[14px] leading-[1.7] text-white/80'>{f.message}</p>
            </div>
          )}
          {f.status === 'under_review' && (
            <div className='mt-5 flex gap-4 border-t border-white/10 pt-4 font-body text-[13px]'>
              <button type='button' onClick={() => onEdit(f)} className='font-semibold text-white hover:text-ice'>
                Edit
              </button>
              <button type='button' onClick={() => onWithdraw(f)} className='text-white/50 hover:text-red-300'>
                Withdraw
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------ profile -- */

const LINKS = [
  ['website', 'Website'],
  ['instagram', 'Instagram'],
  ['youtube', 'YouTube'],
  ['x', 'X (Twitter)'],
  ['tiktok', 'TikTok'],
];

const Profile = ({ creator, onSaved }) => {
  const [p, setP] = useState({
    name: creator.name,
    country: creator.country,
    bio: creator.bio,
    photo: creator.photo,
    links: { ...creator.links },
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const upload = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('Please choose a JPG, PNG or WebP picture.');
    if (file.size > 8 * 1024 * 1024) return setError('Please choose a picture under 8 MB.');
    setUploading(true);
    setError('');
    try {
      const { data: s } = await creatorApi('post', '/photo-signature');
      const body = new FormData();
      body.append('file', file);
      for (const k of ['api_key', 'timestamp', 'signature', 'folder', 'allowed_formats', 'transformation']) {
        body.append(k, k === 'api_key' ? s.apiKey : s[k]);
      }
      const res = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: 'POST', body });
      const json = await res.json();
      if (!res.ok || !json.secure_url) throw new Error(json?.error?.message || 'upload failed');
      setP((prev) => ({ ...prev, photo: json.secure_url }));
    } catch {
      setError('The photo could not be uploaded. Please try another picture.');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setDone('');
    try {
      const { data } = await creatorApi('put', '/me', p);
      onSaved(data.creator);
      setP({ ...p, links: { ...data.creator.links } });
      setDone('Your profile is saved.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className='space-y-6 rounded-[24px] border border-white/10 bg-panel p-6 sm:p-8'>
      <div className='flex flex-wrap items-center gap-5'>
        <div className='h-24 w-24 shrink-0 overflow-hidden rounded-full border border-white/15 bg-ink'>
          {p.photo ? (
            <img src={p.photo} alt='' className='h-full w-full object-cover' />
          ) : (
            <div className='flex h-full w-full items-center justify-center font-display text-[32px] text-white/40'>{(p.name || '?')[0]}</div>
          )}
        </div>
        <div className='flex flex-wrap gap-3'>
          <label className='cursor-pointer rounded-full border border-white/20 px-5 py-2.5 font-body text-[13px] font-semibold text-white hover:border-white/60'>
            {uploading ? 'Uploading…' : p.photo ? 'Change photo' : 'Add a photo'}
            <input type='file' accept='image/jpeg,image/png,image/webp' className='hidden' disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          {p.photo && (
            <button type='button' onClick={() => setP({ ...p, photo: '' })} className='font-body text-[13px] text-white/50 hover:text-white'>
              Remove
            </button>
          )}
        </div>
      </div>
      <div className='grid gap-5 sm:grid-cols-2'>
        <Field label='Name'>
          <input className={inputClass} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required maxLength={80} />
        </Field>
        <Field label='Country'>
          <input className={inputClass} value={p.country} onChange={(e) => setP({ ...p, country: e.target.value })} maxLength={80} />
        </Field>
      </div>
      <Field label='Short bio' hint='A few lines about you and your work.'>
        <textarea className={inputClass} rows={4} value={p.bio} onChange={(e) => setP({ ...p, bio: e.target.value })} maxLength={800} />
      </Field>
      <div className='grid gap-5 sm:grid-cols-2'>
        {LINKS.map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              className={inputClass}
              value={p.links[key] || ''}
              onChange={(e) => setP({ ...p, links: { ...p.links, [key]: e.target.value } })}
              placeholder='https://'
              maxLength={500}
            />
          </Field>
        ))}
      </div>
      <Notice>{error}</Notice>
      <Notice kind='ok'>{done}</Notice>
      <SubmitButton busy={busy || uploading}>Save my profile</SubmitButton>
    </form>
  );
};

/* ----------------------------------------------------------- password -- */

const Password = () => {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setDone('');
    try {
      const { data } = await creatorApi('post', '/password', form);
      setToken(data.token);
      setForm({ currentPassword: '', newPassword: '' });
      setDone('Your password is changed.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className='max-w-[520px] space-y-5 rounded-[24px] border border-white/10 bg-panel p-6 sm:p-8'>
      <Field label='Current password'>
        <input className={inputClass} type='password' autoComplete='current-password' value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required />
      </Field>
      <Field label='New password' hint='At least 8 characters.'>
        <input className={inputClass} type='password' autoComplete='new-password' minLength={8} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
      </Field>
      <Notice>{error}</Notice>
      <Notice kind='ok'>{done}</Notice>
      <SubmitButton busy={busy}>Change password</SubmitButton>
    </form>
  );
};

/* -------------------------------------------------------------- space -- */

const CreatorSpace = () => {
  const router = useRouter();
  const [creator, setCreator] = useState(null);
  const [films, setFilms] = useState([]);
  const [tab, setTab] = useState('profile');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  const loadFilms = useCallback(() => creatorApi('get', '/films').then(({ data }) => setFilms(data.films || [])), []);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/creators/login');
      return;
    }
    Promise.all([creatorApi('get', '/me'), loadFilms()])
      .then(([{ data }]) => setCreator(data.creator))
      .catch(() => router.replace('/creators/login'));
  }, [router, loadFilms]);

  const go = (next) => {
    setTab(next);
    setEditing(null);
    setNotice('');
  };

  const saved = async (message) => {
    await loadFilms();
    setEditing(null);
    setTab('films');
    setNotice(message);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const withdraw = async (film) => {
    if (!window.confirm(`Withdraw "${film.title}"? It will be removed from our review.`)) return;
    try {
      await creatorApi('delete', `/films/${film.id}`);
      await loadFilms();
      setNotice('The film was withdrawn.');
    } catch (err) {
      setNotice('');
      window.alert(errorMessage(err));
    }
  };

  if (!creator) {
    return (
      <main className='flex min-h-[100svh] items-center justify-center bg-ink'>
        <div className='h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-ice' />
      </main>
    );
  }

  return (
    <main className='min-h-[100svh] bg-ink pb-24 pt-32 text-white lg:pt-36'>
      <Container>
        <div className='flex flex-wrap items-center justify-between gap-6'>
          <div className='flex items-center gap-4'>
            <div className='h-14 w-14 overflow-hidden rounded-full border border-white/15 bg-panel'>
              {creator.photo ? (
                <img src={creator.photo} alt='' className='h-full w-full object-cover' />
              ) : (
                <div className='flex h-full w-full items-center justify-center font-display text-[22px] text-white/40'>{creator.name[0]}</div>
              )}
            </div>
            <div>
              <Eyebrow>Creator space</Eyebrow>
              <h1 className='mt-1 font-display text-[30px] font-semibold leading-tight sm:text-[38px]'>Hello, {creator.name.split(' ')[0]}</h1>
            </div>
          </div>
          <button
            type='button'
            onClick={() => {
              logout();
              router.push('/creators');
            }}
            className='rounded-full border border-white/20 px-5 py-2.5 font-body text-[13px] font-semibold text-white hover:border-white/60'
          >
            Log out
          </button>
        </div>

        <div className='v2-noscrollbar mt-8 flex gap-2 overflow-x-auto border-b border-white/10'>
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type='button'
              onClick={() => go(key)}
              className={`-mb-px shrink-0 border-b-2 px-4 py-3 font-body text-[14px] font-semibold outline-none transition-colors focus-visible:text-ice ${
                tab === key ? 'border-ice text-white' : 'border-transparent text-white/50 hover:text-white'
              }`}
            >
              {label}
              {key === 'films' && films.length > 0 && <span className='ml-2 text-white/40'>{films.length}</span>}
            </button>
          ))}
        </div>

        <div className='mt-8 grid gap-8 lg:grid-cols-[1fr_320px]'>
          <div className='min-w-0 space-y-5'>
            <Notice kind='ok'>{notice}</Notice>
            {tab === 'films' &&
              (editing ? (
                <FilmForm initial={editing} onSaved={saved} onCancel={() => setEditing(null)} />
              ) : (
                <FilmList films={films} onEdit={setEditing} onWithdraw={withdraw} onPresent={() => go('present')} />
              ))}
            {tab === 'present' && <FilmForm onSaved={saved} />}
            {tab === 'profile' && <Profile creator={creator} onSaved={setCreator} />}
            {tab === 'password' && <Password />}
          </div>

          <aside className='space-y-4'>
            <div className='rounded-[22px] border border-white/10 bg-panel p-6'>
              <h2 className='font-display text-[18px] font-semibold'>How it works</h2>
              <ol className='mt-4 space-y-3 font-body text-[14px] leading-[1.6] text-white/60'>
                <li><span className='text-ice'>1.</span> Present your film with a link to watch it.</li>
                <li><span className='text-ice'>2.</span> Our team reviews it for the FILM6 streaming catalogue.</li>
                <li><span className='text-ice'>3.</span> The status changes here: accepted or not selected.</li>
              </ol>
            </div>
            <div className='rounded-[22px] border border-white/10 bg-gradient-to-br from-[#0F1A22] to-panel p-6'>
              <div className='font-body text-[11px] font-semibold uppercase tracking-[0.2em] text-ice'>Coming soon</div>
              <h2 className='mt-2 font-display text-[18px] font-semibold'>Opportunities</h2>
              <p className='mt-2 font-body text-[14px] leading-[1.6] text-white/60'>
                Open calls for your films: WAIMF entries, AI credits, gigs and cash prizes.
              </p>
            </div>
            <p className='px-1 font-body text-[13px] text-white/45'>
              A question?{' '}
              <Link href='/contact' className='text-ice hover:underline'>
                Contact us
              </Link>
            </p>
          </aside>
        </div>
      </Container>
    </main>
  );
};

export default CreatorSpace;
