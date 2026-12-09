'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Container, PlayIcon } from '../ui';

/* -------------------------------------------------------------- poster -- */

// YouTube stills come in several sizes and not every video has the large one;
// the missing size is a 120px grey placeholder, so step down until a real
// picture loads. Panel / Bunny posters are used as they are.
const YT_SIZES = ['maxresdefault', 'sddefault', 'hqdefault'];

export const Poster = ({ film, className = '', alt = '' }) => {
  const [step, setStep] = useState(0);
  // A panel/Bunny poster that fails to load (e.g. a cover renamed in Bunny
  // before the next import) falls back to the YouTube still when there is one.
  const [customFailed, setCustomFailed] = useState(false);
  const customUrl = film.source === 'film6tv' && film.poster && !/i\.ytimg\.com/.test(film.poster) ? film.poster : '';
  const custom = customFailed && film.youtubeId ? '' : customUrl;
  const src = custom || (film.youtubeId ? `https://i.ytimg.com/vi/${film.youtubeId}/${YT_SIZES[step]}.jpg` : film.poster);
  // No picture at all (cover missing and no YouTube still): a dark card with
  // the title instead of a broken image.
  if (!src || (customFailed && !film.youtubeId)) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-[#16202a] via-[#0E1015] to-[#07080C] p-4 text-center ${className}`}>
        <span className='font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-white/55'>{film.title}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading='lazy'
      className={className}
      onLoad={(e) => {
        if (!custom && film.youtubeId && e.currentTarget.naturalWidth <= 120 && step < YT_SIZES.length - 1) setStep(step + 1);
      }}
      onError={() => {
        if (custom) setCustomFailed(true);
        else if (step < YT_SIZES.length - 1) setStep(step + 1);
      }}
    />
  );
};

const Laurel = ({ children }) => (
  <span className='inline-flex items-center gap-2 rounded-full border border-[#C8A24A]/50 bg-black/40 px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E5C46B]'>
    <span aria-hidden>✦</span>
    {children}
  </span>
);

export const Chevron = ({ dir = 1, className = 'h-5 w-5' }) => (
  <svg viewBox='0 0 24 24' className={className} fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden>
    <path d={dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

const HeroArrow = ({ dir, onClick }) => (
  <button
    type='button'
    onClick={onClick}
    aria-label={dir < 0 ? 'Previous film' : 'Next film'}
    className='flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-white hover:bg-white hover:text-ink sm:h-14 sm:w-14'
  >
    <Chevron dir={dir} className='h-5 w-5 sm:h-6 sm:w-6' />
  </button>
);

/* ---------------------------------------------------------------- hero -- */

// The big poster header, like Wonder TV: one featured film at a time, a slow
// zoom on the still, progress dashes, and Start watching.
export const WatchHero = ({ films }) => {
  const [index, setIndex] = useState(0);
  const timer = useRef(null);
  const count = films.length;

  useEffect(() => {
    if (count < 2) return undefined;
    timer.current = setTimeout(() => setIndex((i) => (i + 1) % count), 8000);
    return () => clearTimeout(timer.current);
  }, [index, count]);

  if (!count) return null;
  const film = films[index];

  return (
    <section className='relative h-[88svh] min-h-[560px] overflow-hidden bg-ink'>
      {films.map((f, i) => (
        <div
          key={f.id}
          className={`absolute inset-0 transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden={i !== index}
        >
          <Poster film={f} className={`h-full w-full object-cover ${i === index ? 'v2-kenburns' : ''}`} />
        </div>
      ))}
      <div
        className='absolute inset-0'
        style={{
          background:
            'linear-gradient(90deg, rgba(7,8,12,.95) 0%, rgba(7,8,12,.6) 40%, rgba(7,8,12,.1) 75%), linear-gradient(0deg, rgba(7,8,12,1) 0%, rgba(7,8,12,0) 40%)',
        }}
      />
      <Container full className='relative flex h-full flex-col justify-end pb-16 lg:pb-20'>
        <div key={film.id} className='v2-fadeup max-w-[720px]'>
          {film.laurels[0] && (
            <Laurel>
              {film.laurels[0]}
              {film.edition ? ` · ${film.edition}` : ''}
            </Laurel>
          )}
          <h1 className='mt-5 font-display text-[38px] font-semibold uppercase leading-[0.98] tracking-[0.04em] text-white sm:text-[56px] lg:text-[72px]'>
            {film.title}
          </h1>
          {film.by && <p className='mt-4 font-body text-[16px] text-white/70'>by {film.by}</p>}
          {film.synopsis && <p className='mt-4 max-w-[56ch] font-body text-[16px] leading-[1.6] text-white/70 line-clamp-3'>{film.synopsis}</p>}
          <div className='mt-8 flex flex-wrap items-center gap-4'>
            <Link
              href={`/watch/${film.slug}`}
              className='inline-flex items-center gap-3 rounded-full bg-white px-7 py-3.5 font-body text-[14px] font-bold uppercase tracking-[0.14em] text-ink hover:bg-ice'
            >
              <PlayIcon /> Start watching
            </Link>
            <Link href={`/watch/${film.slug}`} className='font-body text-[14px] text-white/75 underline-offset-4 hover:text-white hover:underline'>
              More info
            </Link>
          </div>
        </div>
        {count > 1 && (
          <div className='mt-10 flex items-end justify-between gap-6'>
            {/* slide bars: the current one fills up until the next slide */}
            <div className='flex min-w-0 items-center gap-3 sm:gap-4'>
              <span className='whitespace-nowrap font-body text-[13px] font-semibold tabular-nums tracking-[0.12em] text-white'>
                {String(index + 1).padStart(2, '0')}
                <span className='text-white/40'> / {String(count).padStart(2, '0')}</span>
              </span>
              <div className='flex items-center gap-2 sm:gap-2.5' role='tablist' aria-label='Featured films'>
                {films.map((f, i) => (
                  <button
                    key={f.id}
                    type='button'
                    role='tab'
                    aria-selected={i === index}
                    aria-label={f.title}
                    title={f.title}
                    onClick={() => setIndex(i)}
                    className='group flex h-6 items-center'
                  >
                    <span className={`relative block h-[5px] overflow-hidden rounded-full bg-white/25 transition-all duration-300 group-hover:bg-white/45 ${i === index ? 'w-14 sm:w-24' : 'w-7 sm:w-12'}`}>
                      {i === index && <span key={`p${index}`} className='v2-progress absolute inset-y-0 left-0 rounded-full bg-white' />}
                      {i < index && <span className='absolute inset-0 rounded-full bg-white/70' />}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            {/* previous / next */}
            <div className='flex shrink-0 gap-2 sm:gap-3'>
              <HeroArrow dir={-1} onClick={() => setIndex((index - 1 + count) % count)} />
              <HeroArrow dir={1} onClick={() => setIndex((index + 1) % count)} />
            </div>
          </div>
        )}
      </Container>
    </section>
  );
};

/* ----------------------------------------------------------------- row -- */

export const FilmCard = ({ film }) => (
  <Link href={`/watch/${film.slug}`} className='group block w-[78vw] shrink-0 snap-start sm:w-[46vw] lg:w-[23.5%] xl:w-[18.8%] 2xl:w-[15.6%]'>
    <div className='relative aspect-video overflow-hidden rounded-[14px] border border-white/10 bg-panel'>
      <Poster film={film} alt={film.title} className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]' />
      <div className='absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/35' />
      <span className='absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 scale-75 items-center justify-center rounded-full bg-ice text-ink opacity-0 shadow-[0_0_30px_rgba(105,189,233,.5)] transition-all duration-300 group-hover:scale-100 group-hover:opacity-100'>
        <PlayIcon className='h-5 w-5 translate-x-0.5' />
      </span>
      {film.duration && (
        <span className='absolute bottom-3 right-3 rounded-md bg-black/75 px-2 py-0.5 font-body text-[12px] text-white'>{film.duration}</span>
      )}
    </div>
    <div className='mt-3 flex items-start justify-between gap-3'>
      <div className='min-w-0'>
        <h3 className='truncate font-body text-[15px] font-semibold text-white'>{film.title}</h3>
        {film.by && <p className='truncate font-body text-[13px] text-white/55'>{film.by}</p>}
      </div>
      {film.laurels[0] && (
        <span className='shrink-0 font-body text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#E5C46B]'>{film.laurels[0]}</span>
      )}
    </div>
  </Link>
);

// A horizontal row with arrow buttons on desktop and swipe on touch.
export const FilmRow = ({ title, films }) => {
  const track = useRef(null);
  const move = (dir) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };
  if (!films.length) return null;
  return (
    <section className='py-8 lg:py-10'>
      <Container full>
        <div className='mb-5 flex items-end justify-between gap-4'>
          <h2 className='font-display text-[24px] font-semibold text-white sm:text-[30px]'>{title}</h2>
          {films.length > 4 && (
            <div className='hidden gap-3 sm:flex'>
              <button type='button' onClick={() => move(-1)} aria-label='Previous' className='flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white transition-all duration-200 hover:border-white hover:bg-white hover:text-ink'>
                <Chevron dir={-1} />
              </button>
              <button type='button' onClick={() => move(1)} aria-label='Next' className='flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white transition-all duration-200 hover:border-white hover:bg-white hover:text-ink'>
                <Chevron dir={1} />
              </button>
            </div>
          )}
        </div>
        <div ref={track} className='v2-noscrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:gap-5 lg:px-0'>
          {films.map((film) => (
            <FilmCard key={film.id} film={film} />
          ))}
        </div>
      </Container>
    </section>
  );
};
