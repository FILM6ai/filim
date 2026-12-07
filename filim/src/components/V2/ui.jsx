'use client';

import Link from 'next/link';

// Shared pieces of the FILM6 V2 look (Dec 2026), benchmark filmsai.com:
// near-black canvas, framed panels, Archivo Expanded headings, one ice-blue accent.

// `full`: edge to edge with side padding only (the Watch pages, 7 Dec).
export const Container = ({ children, className = '', full = false }) => (
  <div className={`mx-auto w-full ${full ? 'max-w-none' : 'max-w-[1320px]'} px-5 sm:px-8 lg:px-12 ${className}`}>{children}</div>
);

export const Eyebrow = ({ children, className = '' }) => (
  <div className={`flex items-center gap-3 font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-ice ${className}`}>
    <span className='h-px w-6 bg-ice' aria-hidden />
    {children}
  </div>
);

const external = (href) =>
  /^https?:\/\//i.test(String(href || '')) ? { target: '_blank', rel: 'noopener noreferrer' } : {};

// Primary = solid ice, secondary = outlined. Both square-ish, like the benchmark.
export const Button = ({ href = '#', children, variant = 'primary', className = '', onClick }) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-body text-[14px] font-semibold transition-all duration-200';
  const look =
    variant === 'primary'
      ? 'bg-ice text-ink hover:bg-white shadow-[0_8px_30px_rgba(105,189,233,0.28)]'
      : 'border border-white/20 text-white hover:border-white/60 hover:bg-white/5';
  if (onClick) {
    return (
      <button type='button' onClick={onClick} className={`${base} ${look} ${className}`}>
        {children}
      </button>
    );
  }
  return (
    <Link href={href} {...external(href)} className={`${base} ${look} ${className}`}>
      {children}
    </Link>
  );
};

export const SectionTitle = ({ eyebrow, title, sub, align = 'left', className = '' }) => (
  <div className={`${align === 'center' ? 'mx-auto text-center items-center' : ''} flex flex-col max-w-[760px] ${className}`}>
    {eyebrow && <Eyebrow className={align === 'center' ? 'justify-center' : ''}>{eyebrow}</Eyebrow>}
    {title && (
      <h2 className='mt-4 font-display text-[30px] leading-[1.1] font-semibold text-white sm:text-[38px] lg:text-[46px]'>
        {title}
      </h2>
    )}
    {sub && <p className='mt-4 font-body text-[16px] leading-[1.7] text-mist'>{sub}</p>}
  </div>
);

// Long panel texts are cut to a couple of sentences: V2 is meant to say less.
export const shorten = (text, max = 220) => {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 80 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

export const PlayIcon = ({ className = 'h-4 w-4' }) => (
  <svg viewBox='0 0 16 16' className={className} aria-hidden>
    <path d='M4 2.5v11l9.5-5.5z' fill='currentColor' />
  </svg>
);

export const ArrowIcon = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox='0 0 16 16' className={className} aria-hidden fill='none' stroke='currentColor' strokeWidth='1.8'>
    <path d='M4 12L12 4M6 4h6v6' />
  </svg>
);
