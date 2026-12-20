'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Loading from '@/components/faq/Loading';
import { loadCatalog } from '@/utils/watchCatalog';
import { FilmRow, Poster, useFullscreenPlayer } from '@/components/V2/watch/Watch';
import { Container, PlayIcon } from '@/components/V2/ui';

const ICONS = {
  Email: 'M3 5h18v14H3z M3 6l9 7 9-7',
  X: 'M4 4l16 16 M20 4L4 20',
  Facebook: 'M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8z',
  LinkedIn: 'M4 9h4v11H4z M6 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z M10 9h4v2c.6-1.2 2-2.2 4-2.2 3 0 4 2 4 5V20h-4v-5.5c0-1.5-.5-2.5-2-2.5s-2 1.2-2 2.5V20h-4z',
  WhatsApp: 'M4 20l1.3-4A8 8 0 1 1 8 18.7z M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z',
  Link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
};
const ShareIcon = ({ name }) => (
  <svg viewBox='0 0 24 24' className='h-4 w-4 shrink-0 text-white/60' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden>
    <path d={ICONS[name]} />
  </svg>
);

// One film on FILM6 Watch: a cinematic header (cover, title, award, details,
// Play), the player once Play is pressed, the details box, and "More like
// this" - the same row first, then the rest of the catalogue.
export default function WatchFilmPage() {
  const { slug } = useParams();
  const [catalog, setCatalog] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  // undefined = cover not measured yet (kept invisible so the crop never pops in)
  const [bars, setBars] = useState(undefined);
  const playerRef = useRef(null);
  const shareRef = useRef(null);
  const router = useRouter();
  // Closing the film (Esc, X, leaving full screen) goes back to Watch
  // (Francois, 10 Dec: "it's not easy to go back").
  const fullscreen = useFullscreenPlayer({ onClose: () => router.push('/watch') });

  // Close the share menu on a click outside it or on Escape.
  useEffect(() => {
    if (!shareOpen) return undefined;
    const onDown = (e) => shareRef.current && !shareRef.current.contains(e.target) && setShareOpen(false);
    const onKey = (e) => e.key === 'Escape' && setShareOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [shareOpen]);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog({ films: [], rows: [] }));
  }, []);

  useEffect(() => {
    setPlaying(false);
    setShareOpen(false);
    setBars(undefined);
    const t = setTimeout(() => setBars((b) => (b === undefined ? null : b)), 1500);
    window.scrollTo({ top: 0 });
    // "Start watching" in the Watch header links here with ?play=1: open the
    // player straight away (the click still counts as the user's gesture, so
    // the video may start with sound), then drop the flag from the address.
    let scrollT;
    if (catalog && new URLSearchParams(window.location.search).get('play') === '1') {
      setPlaying(true);
      window.history.replaceState(null, '', window.location.pathname);
      scrollT = setTimeout(() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
    }
    return () => {
      clearTimeout(t);
      clearTimeout(scrollT);
    };
    // catalog: the cover only mounts once the catalogue has loaded
  }, [slug, Boolean(catalog)]);

  // Renamed film: an old /watch/<address> goes to the current one.
  useEffect(() => {
    if (!catalog || catalog.films.some((f) => f.slug === slug)) return;
    const moved = catalog.films.find((f) => (f.aliases || []).includes(slug));
    if (moved) router.replace(`/watch/${moved.slug}`);
  }, [catalog, slug, router]);

  if (!catalog) return <Loading />;

  const film = catalog.films.find((f) => f.slug === slug);
  // An old address (the film was renamed): the effect above redirects.
  if (!film && catalog.films.some((f) => (f.aliases || []).includes(slug))) return <Loading />;
  if (!film) {
    return (
      <main className='bg-ink text-white min-h-[70vh] pt-40'>
        <Container full>
          <h1 className='font-display text-[40px] font-semibold'>Film not found</h1>
          <Link href='/watch' className='mt-6 inline-block font-body text-ice'>
            ← Back to Watch
          </Link>
        </Container>
      </main>
    );
  }

  const visible = catalog.films.filter((f) => !f.inHiddenRow);
  const sameRow = visible.filter((f) => f.slug !== film.slug && f.category === film.category);
  const others = visible.filter((f) => f.slug !== film.slug && f.category !== film.category);
  const more = [...sameRow, ...others].slice(0, 12);
  // Kept short: the award chip above already says WAIMF once (Francois:
  // no redundant WAIMF mentions, no row name).
  const meta = [film.duration, film.year].filter(Boolean);

  // Play film: full screen, like Start watching on the Watch page.
  const play = () => fullscreen.open(film);

  const pageUrl = typeof window !== 'undefined' ? window.location.href : `https://film6.ai/watch/${film.slug}`;
  const shareText = `${film.title} on FILM6`;
  const enc = encodeURIComponent;
  const shareLinks = [
    ['Email', `mailto:?subject=${enc(shareText)}&body=${enc(`${shareText}\n${pageUrl}`)}`],
    ['X', `https://twitter.com/intent/tweet?text=${enc(shareText)}&url=${enc(pageUrl)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(pageUrl)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(pageUrl)}`],
    ['WhatsApp', `https://wa.me/?text=${enc(`${shareText} ${pageUrl}`)}`],
  ];
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <main className='bg-ink text-white'>
      {fullscreen.player}
      {/* header */}
      {/* not overflow-hidden itself, so the Share menu can open past its edge */}
      <section className='relative z-10 min-h-[78svh]'>
        <div className='absolute inset-0 overflow-hidden'>
          {/* zoomed just enough to crop black bars baked into the cover */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ${bars === undefined ? 'opacity-0' : 'opacity-100'}`}
            style={bars ? { transform: `scale(${bars.scale})`, transformOrigin: `50% ${bars.originY}%` } : undefined}
          >
            <Poster key={film.slug} film={film} className='h-full w-full object-cover' onBars={(m) => setBars(m || null)} />
          </div>
        </div>
        <div
          className='absolute inset-0'
          style={{
            background:
              'linear-gradient(90deg, rgba(7,8,12,.94) 0%, rgba(7,8,12,.62) 42%, rgba(7,8,12,.12) 78%), linear-gradient(0deg, rgba(7,8,12,1) 0%, rgba(7,8,12,0) 45%)',
          }}
        />
        <Container full className='relative flex min-h-[78svh] flex-col justify-end pb-14 pt-32'>
          <Link href='/watch' className='mb-6 w-fit font-body text-[13px] uppercase tracking-[0.18em] text-white/60 hover:text-white'>
            ← FILM6 Watch
          </Link>
          <div className='max-w-[760px]'>
            {film.laurels.length > 0 && (
              <div className='flex flex-wrap gap-2'>
                {film.laurels.map((l) => (
                  <span key={l} className='rounded-full border border-[#C8A24A]/50 bg-black/40 px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E5C46B]'>
                    ✦ {l}
                    {film.edition ? ` · ${film.edition}` : ''}
                  </span>
                ))}
              </div>
            )}
            <h1 className='mt-5 font-display text-[28px] font-semibold uppercase leading-[1.05] tracking-[0.03em] sm:text-[40px] lg:text-[50px]'>{film.title}</h1>
            {film.by && (
            <p className='mt-4 font-body text-[16px] text-white/60'>
              by <span className='font-semibold text-[#E5C46B]'>{film.by}</span>
            </p>
          )}
            {meta.length > 0 && (
              <p className='mt-3 font-body text-[13px] uppercase leading-[1.8] tracking-[0.14em] text-white/50'>{meta.join('  ·  ')}</p>
            )}
            {film.synopsis && <p className='mt-5 max-w-[60ch] whitespace-pre-line font-body text-[16px] leading-[1.65] text-white/75'>{film.synopsis}</p>}
            <div className='mt-8 flex flex-wrap items-center gap-4'>
              <button
                type='button'
                onClick={play}
                className='inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 font-body text-[14px] font-bold uppercase tracking-[0.14em] text-ink hover:bg-ice'
              >
                <PlayIcon /> Play film
              </button>
<div ref={shareRef} className='relative'>
                <button
                  type='button'
                  onClick={() => setShareOpen((o) => !o)}
                  aria-expanded={shareOpen}
                  className='rounded-full border border-white/25 px-6 py-3.5 font-body text-[14px] font-semibold text-white hover:border-white/60'
                >
                  Share
                </button>
                {shareOpen && (
                  <div className='absolute right-0 top-full z-20 mt-2 w-[220px] sm:left-0 sm:right-auto overflow-hidden rounded-[14px] border border-white/10 bg-[#11131a]/95 py-1.5 shadow-2xl backdrop-blur-md'>
                    {shareLinks.map(([label, href]) => (
                      <a
                        key={label}
                        href={href}
                        target={label === 'Email' ? undefined : '_blank'}
                        rel='noopener noreferrer'
                        onClick={() => setShareOpen(false)}
                        className='flex items-center gap-3 px-4 py-2.5 font-body text-[14px] text-white/85 hover:bg-white/10 hover:text-white'
                      >
                        <ShareIcon name={label} />
                        {label}
                      </a>
                    ))}
                    <button
                      type='button'
                      onClick={copyLink}
                      className='flex w-full items-center gap-3 border-t border-white/10 px-4 py-2.5 text-left font-body text-[14px] text-white/85 hover:bg-white/10 hover:text-white'
                    >
                      <ShareIcon name='Link' />
                      {copied ? 'Link copied' : 'Copy link'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* player */}
      {playing && (
        <section ref={playerRef} className='pb-6'>
          <Container full>
            <div className='relative mx-auto aspect-video w-full max-w-[calc(85vh*16/9)] overflow-hidden rounded-[20px] border border-white/10 bg-black'>
              <iframe
                className='absolute inset-0 h-full w-full'
                src={film.player}
                title={film.title}
                allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
                allowFullScreen
              />
            </div>
          </Container>
        </section>
      )}

      {/* details: the synopsis is already in the header (Francois: no
          repeated "About the film"), so only the facts, on the left */}
      <section className='py-10'>
        <Container full>
          <dl className='w-full max-w-[460px] space-y-4 rounded-[18px] border border-white/10 bg-panel p-6 font-body text-[14px]'>
            {[
              ['By', film.by],
              ['Year', film.year],
              ['Duration', film.duration],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className='flex justify-between gap-4 border-b border-white/5 pb-3 last:border-0 last:pb-0'>
                  <dt className='text-white/50'>{k}</dt>
                  <dd className='text-right text-white'>{v}</dd>
                </div>
              ))}
          </dl>
        </Container>
      </section>

      {more.length > 0 && (
        <div className='pb-16'>
          <FilmRow title='More like this' films={more} />
        </div>
      )}
    </main>
  );
}
