'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Loading from '@/components/faq/Loading';
import { loadCatalog } from '@/utils/watchCatalog';
import { FilmRow, Poster } from '@/components/V2/watch/Watch';
import { Container, PlayIcon } from '@/components/V2/ui';

// One film on FILM6 Watch: a cinematic header (cover, title, award, details,
// Play), the player once Play is pressed, the full details, and "More like
// this" - the same row first, then the rest of the catalogue.
export default function WatchFilmPage() {
  const { slug } = useParams();
  const [catalog, setCatalog] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bars, setBars] = useState(null);
  const playerRef = useRef(null);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog({ films: [], rows: [] }));
  }, []);

  useEffect(() => {
    setPlaying(false);
    setBars(null);
    window.scrollTo({ top: 0 });
  }, [slug]);

  if (!catalog) return <Loading />;

  const film = catalog.films.find((f) => f.slug === slug);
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
  const meta = [film.duration, film.year, film.edition, film.categoryLabel || film.category].filter(Boolean);

  const play = () => {
    setPlaying(true);
    setTimeout(() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${film.title} on FILM6`, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {}
  };

  return (
    <main className='bg-ink text-white'>
      {/* header */}
      <section className='relative min-h-[78svh] overflow-hidden'>
        {/* zoomed just enough to crop black bars baked into the cover */}
        <div className='absolute inset-0' style={bars ? { transform: `scale(${bars.scale})`, transformOrigin: `50% ${bars.originY}%` } : undefined}>
          <Poster key={film.slug} film={film} className='h-full w-full object-cover' onBars={setBars} />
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
            <h1 className='mt-5 font-display text-[36px] font-semibold uppercase leading-[1] tracking-[0.03em] sm:text-[54px] lg:text-[66px]'>{film.title}</h1>
            {film.by && <p className='mt-4 font-body text-[16px] text-white/75'>by {film.by}</p>}
            {meta.length > 0 && (
              <p className='mt-3 font-body text-[13px] uppercase leading-[1.8] tracking-[0.14em] text-white/50'>{meta.join('  ·  ')}</p>
            )}
            {film.synopsis && <p className='mt-5 max-w-[60ch] font-body text-[16px] leading-[1.65] text-white/75 line-clamp-4'>{film.synopsis}</p>}
            <div className='mt-8 flex flex-wrap items-center gap-4'>
              <button
                type='button'
                onClick={play}
                className='inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 font-body text-[14px] font-bold uppercase tracking-[0.14em] text-ink hover:bg-ice'
              >
                <PlayIcon /> Play film
              </button>
              <button
                type='button'
                onClick={share}
                className='rounded-full border border-white/25 px-6 py-3.5 font-body text-[14px] font-semibold text-white hover:border-white/60'
              >
                {copied ? 'Link copied' : 'Share'}
              </button>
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

      {/* details */}
      <section className='py-10'>
        <Container full>
          <div className='grid gap-10 lg:grid-cols-[1.4fr_.6fr]'>
            <div>
              <h2 className='font-display text-[24px] font-semibold'>About the film</h2>
              <p className='mt-4 max-w-[68ch] whitespace-pre-line font-body text-[16px] leading-[1.75] text-white/70'>
                {film.synopsis || 'More about this film soon.'}
              </p>
            </div>
            <dl className='h-fit space-y-4 rounded-[18px] border border-white/10 bg-panel p-6 font-body text-[14px]'>
              {[
                ['By', film.by],
                ['Award', film.laurels.join(', ')],
                ['Edition', film.edition],
                ['Year', film.year],
                ['Duration', film.duration],
                ['Row', film.categoryLabel || film.category],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className='flex justify-between gap-4 border-b border-white/5 pb-3 last:border-0 last:pb-0'>
                    <dt className='text-white/50'>{k}</dt>
                    <dd className='text-right text-white'>{v}</dd>
                  </div>
                ))}
            </dl>
          </div>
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
