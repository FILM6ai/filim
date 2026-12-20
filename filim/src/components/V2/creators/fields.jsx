'use client';

// Form pieces for the Creator Space, in the V2 look.
export const inputClass =
  'w-full rounded-xl border border-white/12 bg-ink px-4 py-3 font-body text-[15px] text-white placeholder:text-white/30 outline-none transition-colors focus:border-ice';

export const Field = ({ label, hint, children }) => (
  <label className='block'>
    <span className='mb-2 block font-body text-[13px] font-semibold text-white/80'>{label}</span>
    {children}
    {hint && <span className='mt-1.5 block font-body text-[12px] text-white/45'>{hint}</span>}
  </label>
);

export const Notice = ({ kind = 'error', children }) =>
  children ? (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 font-body text-[14px] ${
        kind === 'error' ? 'border-red-400/30 bg-red-500/10 text-red-200' : 'border-ice/30 bg-ice/10 text-ice'
      }`}
    >
      {children}
    </div>
  ) : null;

export const SubmitButton = ({ busy, children, className = '' }) => (
  <button
    type='submit'
    disabled={busy}
    className={`inline-flex items-center justify-center gap-2 rounded-full bg-ice px-7 py-3.5 font-body text-[14px] font-semibold text-ink shadow-[0_8px_30px_rgba(105,189,233,0.28)] transition-colors hover:bg-white disabled:opacity-60 ${className}`}
  >
    {busy ? 'Please wait…' : children}
  </button>
);

export const STATUS = {
  under_review: { label: 'Under review', className: 'border-amber-300/30 bg-amber-300/10 text-amber-200' },
  // Pre-selected is the status for films from 20 Dec 2026; earlier films keep Accepted.
  preselected: { label: 'Pre-selected', className: 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200' },
  accepted: { label: 'Accepted', className: 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200' },
  not_selected: { label: 'Not selected', className: 'border-white/15 bg-white/5 text-white/60' },
};

export const StatusBadge = ({ status }) => {
  const s = STATUS[status] || STATUS.under_review;
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.14em] ${s.className}`}>
      {s.label}
    </span>
  );
};

// "Acceptance of Terms - Film Submission" (FILM6 Terms of Use, 1.4): ticked
// before a new film or project can be sent.
export const TermsCheck = ({ checked, onChange }) => (
  <label className='flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-ink p-4'>
    <input type='checkbox' checked={checked} onChange={(e) => onChange(e.target.checked)} required className='mt-1 h-4 w-4 shrink-0 accent-[#69BDE9]' />
    <span className='font-body text-[13px] leading-[1.6] text-white/70'>
      I confirm that I am the rights holder, or duly authorised by the rights holder, that the information I provide is accurate, and that
      submission does not guarantee selection. I have read and agree to the{' '}
      <a href='/terms' target='_blank' rel='noopener noreferrer' className='text-ice hover:underline'>
        FILM6 Terms of Use
      </a>{' '}
      and the{' '}
      <a href='/copyright' target='_blank' rel='noopener noreferrer' className='text-ice hover:underline'>
        Copyright Policy
      </a>
      , and I have read the{' '}
      <a href='/privacy' target='_blank' rel='noopener noreferrer' className='text-ice hover:underline'>
        Privacy Policy
      </a>
      . Any streaming or distribution rights will be governed by a separate written agreement.
    </span>
  </label>
);
