'use client';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { BACKEND_URL } from '@/utils/backend';

// Terms / Privacy / Copyright of film6.ai, edited as plain text. The backend
// turns the text into the page (title, contents list, sections): see
// filim-backend/utils/legalText.js for the format.
const PAGES = [
  { key: 'terms', label: 'Terms of Use', path: '/terms' },
  { key: 'privacy', label: 'Privacy Policy', path: '/privacy' },
  { key: 'copyright', label: 'Copyright Policy', path: '/copyright' },
];
const SITE = 'https://www.film6.ai';

const LegalPages = () => {
  const [active, setActive] = useState('terms');
  const [texts, setTexts] = useState({});
  const [loaded, setLoaded] = useState({});
  const [info, setInfo] = useState({});
  const [busy, setBusy] = useState(false);

  const page = PAGES.find((p) => p.key === active);
  const text = texts[active] ?? '';
  const dirty = loaded[active] !== undefined && text !== loaded[active];

  const apply = (key, data) => {
    setTexts((t) => ({ ...t, [key]: data.text }));
    setLoaded((l) => ({ ...l, [key]: data.text }));
    setInfo((i) => ({ ...i, [key]: { saved: data.saved, updatedAt: data.updatedAt, sections: data.doc?.sections?.length || 0 } }));
  };

  useEffect(() => {
    if (loaded[active] !== undefined) return;
    axios
      .get(`${BACKEND_URL}/api/legal/${active}`)
      .then(({ data }) => apply(active, data))
      .catch(() => toast.error('Could not load the page text'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await axios.put(`${BACKEND_URL}/api/legal/${active}`, { text });
      apply(active, data);
      toast.success(`${page.label} saved (${data.doc.sections.length} sections). Live on film6.ai within a minute.`);
    } catch (e) {
      toast.error(e?.response?.status === 401 ? 'Your session expired - please log in again.' : e?.response?.data?.message || 'Could not save');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm(`Put back the original ${page.label} text (3 Dec 2026)? Your edited version will be removed.`)) return;
    setBusy(true);
    try {
      const { data } = await axios.delete(`${BACKEND_URL}/api/legal/${active}`);
      apply(active, data);
      toast.success('Original text restored.');
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not reset');
    } finally {
      setBusy(false);
    }
  };

  const meta = info[active];

  return (
    <div className='px-4 py-16'>
      <h1 className='text-2xl font-semibold text-black'>Legal pages</h1>
      <p className='mt-1 text-sm text-gray-600'>The texts shown on film6.ai/terms, /privacy and /copyright.</p>

      <div className='mt-5 flex flex-wrap gap-2'>
        {PAGES.map((p) => (
          <button
            key={p.key}
            type='button'
            onClick={() => {
              if (dirty && !window.confirm('You have unsaved changes on this page. Leave it anyway?')) return;
              setActive(p.key);
            }}
            className={`rounded px-4 py-2 text-sm font-medium ${active === p.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className='mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-gray-800'>
        <b>How to write it:</b> one paragraph per line (empty lines are just spacing).
        <br />
        <code># TITLE</code> first line = page title &nbsp;·&nbsp; <code>Subtitle: ...</code> and <code>Updated: December 3, 2026</code> right under it
        <br />
        <code>## 1. Section title</code> = new section (also listed in the contents on the left of the page)
        <br />
        <code>- text</code> = bullet point &nbsp;·&nbsp; <code>1) text</code> = numbered point
      </div>

      <div className='mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-600'>
        <span>
          {meta ? (meta.saved ? `Edited version${meta.updatedAt ? `, saved ${new Date(meta.updatedAt).toLocaleString()}` : ''}` : 'Original text (3 Dec 2026)') : 'Loading...'}
          {meta ? ` · ${meta.sections} sections` : ''}
        </span>
        <a href={`${SITE}${page.path}`} target='_blank' rel='noreferrer' className='text-blue-600 underline'>
          View on film6.ai
        </a>
      </div>

      <textarea
        value={text}
        onChange={(e) => setTexts((t) => ({ ...t, [active]: e.target.value }))}
        spellCheck
        disabled={loaded[active] === undefined}
        className='mt-3 h-[65vh] w-full rounded border border-gray-300 p-3 font-mono text-[13px] leading-relaxed text-black'
      />

      <div className='mt-4 flex flex-wrap items-center gap-3'>
        <button type='button' onClick={save} disabled={busy || !dirty} className='rounded bg-blue-600 px-8 py-2 text-white disabled:opacity-50'>
          {busy ? 'Saving...' : dirty ? 'Save' : 'Saved'}
        </button>
        {meta?.saved && (
          <button type='button' onClick={reset} disabled={busy} className='rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50'>
            Reset to original (3 Dec)
          </button>
        )}
      </div>
    </div>
  );
};

export default LegalPages;
