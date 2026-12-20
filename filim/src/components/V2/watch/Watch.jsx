'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Container, PlayIcon } from '../ui';

/* -------------------------------------------------------------- poster -- */

// YouTube stills come in several sizes and not every video has the large one;
// the missing size is a 120px grey placeholder, so step down until a real
// picture loads. Panel / Bunny posters are used as they are.
const YT_SIZES = ['maxresdefault', 'sddefault', 'hqdefault'];

// Some covers have the film's black bars baked in (a 2.39:1 frame inside a
// 16:9 picture). Measures the dark bands at the top and bottom of a loaded
// cover and returns the zoom (and its centre) that crops them away, or null.
// Bunny and YouTube send CORS headers, so the picture can be read.
export const measureBars = (src) =>
  new Promise((resolve) => {
    if (!src || typeof window === 'undefined') return resolve(null);
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const w = 160;
        const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const dark = (y) => {
          let max = 0;
          let sum = 0;
          for (let x = 0; x < w; x += 1) {
            const i = (y * w + x) * 4;
            const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            sum += l;
            if (l > max) max = l;
          }
          return max < 40 && sum / w < 14;
        };
        let top = 0;
        while (top < h / 3 && dark(top)) top += 1;
        let bottom = 0;
        while (bottom < h / 3 && dark(h - 1 - bottom)) bottom += 1;
        // Ignore a thin dark edge; real letterbox bars are several % high.
        if (top + bottom < h * 0.08) return resolve(null);
        const inner = h - top - bottom;
        resolve({ scale: Math.min(1.6, h / inner), originY: ((top + inner / 2) / h) * 100 });
      } catch {
        resolve(null);
      }
    };
    img.src = src;
  });

export const Poster = ({ film, className = '', alt = '', onBars, style }) => {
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
      style={style}
      onLoad={(e) => {
        if (!custom && film.youtubeId && e.currentTarget.naturalWidth <= 120 && step < YT_SIZES.length - 1) setStep(step + 1);
        else if (onBars) measureBars(e.currentTarget.currentSrc).then(onBars);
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
    className='flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/30 text-white outline-none backdrop-blur-md focus-visible:ring-2 focus-visible:ring-white/70 transition-all duration-200 hover:scale-105 hover:border-white hover:bg-white hover:text-ink sm:h-14 sm:w-14'
  >
    <Chevron dir={dir} className='h-5 w-5 sm:h-6 sm:w-6' />
  </button>
);

/* ------------------------------------------------------ full screen -- */

// Plays a film full screen straight from a click (Francois, 10 Dec). Browsers
// only allow full screen inside the click itself, so the player box is always
// in the page and the click asks for full screen on it at once; the film
// then loads inside. Leaving full screen (Esc, the browser's button or the X)
// closes it. Where a page element cannot go full screen (iPhone), the box
// simply covers the whole window.
export const useFullscreenPlayer = ({ onClose } = {}) => {
  const boxRef = useRef(null);
  const [film, setFilm] = useState(null);
  // Set while a film is open, so closing (X, Esc, leaving full screen - which
  // fire one after the other) runs onClose once.
  const openRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const finish = useCallback(() => {
    setFilm(null);
    if (!openRef.current) return;
    openRef.current = false;
    onCloseRef.current?.();
  }, []);

  const close = useCallback(() => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    finish();
  }, [finish]);

  useEffect(() => {
    const onChange = () => {
      if (!(document.fullscreenElement || document.webkitFullscreenElement)) finish();
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, [finish]);

  useEffect(() => {
    if (!film) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [film, close]);

  const open = (f) => {
    if (!f?.player) return;
    openRef.current = true;
    setFilm(f);
    const el = boxRef.current;
    const request = el && (el.requestFullscreen || el.webkitRequestFullscreen);
    if (request) {
      try {
        request.call(el)?.catch?.(() => {});
      } catch {
        // no full screen here: the box still covers the window
      }
    }
  };

  const player = (
    <div
      ref={boxRef}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-black transition-opacity ${film ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`}
      role={film ? 'dialog' : undefined}
      aria-label={film ? film.title : undefined}
      aria-hidden={!film}
    >
      {film && (
        <>
          <iframe
            key={film.slug}
            className='h-full w-full'
            src={film.player}
            title={film.title}
            allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
            allowFullScreen
          />
          <button
            type='button'
            onClick={close}
            aria-label='Close the film'
            className='absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-[22px] leading-none text-white backdrop-blur-sm hover:bg-white hover:text-ink'
          >
            ×
          </button>
        </>
      )}
    </div>
  );

  return { open, close, player };
};

/* ---------------------------------------------------------------- hero -- */

// The big poster header, like Wonder TV: one featured film at a time, a slow
// zoom on the still, progress dashes, and Start watching.
export const WatchHero = ({ films }) => {
  const [index, setIndex] = useState(0);
  const [bars, setBars] = useState({});
  const fullscreen = useFullscreenPlayer();
  // false for the first frame, so the first slide also gets its slow zoom
  const [started, setStarted] = useState(false);
  const timer = useRef(null);
  const count = films.length;

  useEffect(() => {
    const r = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(r);
  }, []);

  // A cover that never reports (no picture, slow network) is shown anyway.
  useEffect(() => {
    const t = setTimeout(
      () => setBars((prev) => Object.fromEntries(films.map((f) => [f.id, prev[f.id] === undefined ? null : prev[f.id]]))),
      1500,
    );
    return () => clearTimeout(t);
  }, [films]);

  useEffect(() => {
    if (count < 2) return undefined;
    timer.current = setTimeout(() => setIndex((i) => (i + 1) % count), 5300);
    return () => clearTimeout(timer.current);
  }, [index, count]);

  if (!count) return null;
  const film = films[index];

  return (
    <section className='relative h-[88svh] min-h-[560px] overflow-hidden bg-ink'>
      {films.map((f, i) => {
        const active = i === index;
        const b = bars[f.id];
        return (
          <div
            key={f.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${active && b !== undefined ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden={!active}
          >
            {/* zoomed just enough to crop black bars baked into the cover;
                shown only once measured, so the crop never pops in */}
            <div className='h-full w-full' style={b ? { transform: `scale(${b.scale})`, transformOrigin: `50% ${b.originY}%` } : undefined}>
              {/* slow zoom as a transition, not an animation: the slide
                  leaving keeps its zoom while it fades out (an animation
                  snapped back to 1x mid-fade - the "jump") */}
              <Poster
                film={f}
                className='h-full w-full object-cover transition-transform ease-out will-change-transform'
                style={{ transform: active && started ? 'scale(1.08)' : 'scale(1)', transitionDuration: '7000ms' }}
                onBars={(m) => setBars((prev) => ({ ...prev, [f.id]: m || null }))}
              />
            </div>
          </div>
        );
      })}
      <div
        className='absolute inset-0'
        style={{
          background:
            'linear-gradient(90deg, rgba(7,8,12,.86) 0%, rgba(7,8,12,.48) 40%, rgba(7,8,12,.04) 75%), linear-gradient(0deg, rgba(7,8,12,1) 0%, rgba(7,8,12,0) 36%)',
        }}
      />
      <Container full className='relative flex h-full flex-col justify-end pb-16 lg:pb-20'>
        <div key={film.id} className='v2-fadeup max-w-[920px]'>
          {film.laurels[0] && (
            <Laurel>
              {film.laurels[0]}
              {film.edition ? ` · ${film.edition}` : ''}
            </Laurel>
          )}
          <h1 className='mt-5 font-display text-[28px] font-semibold uppercase leading-[1.05] tracking-[0.03em] text-white line-clamp-3 sm:text-[40px] lg:text-[50px]'>
            {film.title}
          </h1>
          {film.by && (
            <p className='mt-4 font-body text-[16px] text-white/60'>
              by <span className='font-semibold text-[#E5C46B]'>{film.by}</span>
            </p>
          )}
          {film.synopsis && <p className='mt-4 max-w-[56ch] font-body text-[16px] leading-[1.6] text-white/70 line-clamp-3'>{film.synopsis}</p>}
          <div className='mt-8 flex flex-wrap items-center gap-4'>
            {/* plays the film full screen, right here */}
            <button
              type='button'
              onClick={() => fullscreen.open(film)}
              className='inline-flex items-center gap-3 rounded-full bg-white px-7 py-3.5 font-body text-[14px] font-bold uppercase tracking-[0.14em] text-ink hover:bg-ice'
            >
              <PlayIcon /> Start watching
            </button>
            <Link href={`/watch/${film.slug}`} className='font-body text-[14px] text-white/75 underline-offset-4 hover:text-white hover:underline'>
              More info
            </Link>
          </div>
        </div>
        {count > 1 && (
          /* previous / next: under the buttons on phones, bottom right on larger screens */
          <div className='mt-8 flex justify-end sm:absolute sm:bottom-16 sm:right-8 sm:mt-0 lg:bottom-20 lg:right-12'>
            <div className='flex shrink-0 gap-2 sm:gap-3'>
              <HeroArrow dir={-1} onClick={() => setIndex((index - 1 + count) % count)} />
              <HeroArrow dir={1} onClick={() => setIndex((index + 1) % count)} />
            </div>
          </div>
        )}
      </Container>
      {fullscreen.player}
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

// A horizontal row: swipe on touch; on larger screens a discreet arrow sits
// on the edge of the last visible film (and on the first once scrolled), only
// when there is more to see that way.
export const FilmRow = ({ title, films, action }) => {
  const track = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false, posterH: 0 });

  useEffect(() => {
    const el = track.current;
    if (!el) return undefined;
    const update = () => {
      const poster = el.querySelector('.aspect-video');
      setEdges({
        left: el.scrollLeft > 8,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8,
        posterH: poster ? poster.offsetHeight : 0,
      });
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [films.length]);

  // Scrolls by whole films, so the row never stops on a half-cut card.
  const move = (dir) => {
    const el = track.current;
    if (!el) return;
    const cards = el.children;
    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : el.clientWidth;
    const perView = Math.max(1, Math.floor((el.clientWidth + 1) / step));
    el.scrollBy({ left: dir * perView * step, behavior: 'smooth' });
  };
  if (!films.length) return null;

  const edge = (dir) => (
    <button
      type='button'
      onClick={() => move(dir)}
      aria-label={dir < 0 ? 'Previous films' : 'Next films'}
      style={{ height: edges.posterH || undefined }}
      className={`absolute top-0 z-10 hidden w-16 items-center outline-none sm:flex ${
        dir < 0 ? 'left-0 justify-start bg-gradient-to-r' : 'right-0 justify-end bg-gradient-to-l'
      } from-ink/80 to-transparent opacity-70 transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100`}
    >
      <span className='mx-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm'>
        <Chevron dir={dir} className='h-4 w-4' />
      </span>
    </button>
  );

  return (
    <section className='py-8 lg:py-10'>
      <Container full>
        <div className='mb-5 flex items-end justify-between gap-4'>
          <h2 className='font-display text-[24px] font-semibold text-white sm:text-[30px]'>{title}</h2>
          {action}
        </div>
        <div className='relative'>
          {edges.left && edge(-1)}
          <div ref={track} className='v2-noscrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:gap-5 lg:px-0'>
            {films.map((film) => (
              <FilmCard key={film.id} film={film} />
            ))}
          </div>
          {edges.right && edge(1)}
        </div>
      </Container>
    </section>
  );
};
