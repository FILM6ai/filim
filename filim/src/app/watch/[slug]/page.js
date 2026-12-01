'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Loading from '@/components/faq/Loading';
import { loadCatalog } from '@/utils/watchCatalog';
import { FilmRow, Poster } from '@/components/V2/watch/Watch';
import { Container, PlayIcon } from '@/components/V2/ui';

// One film on FILM6 Watch: the player (YouTube now, Bunny once the film is
// moved there - same page), the details, and more from the same row.
export default function WatchFilmPage() {
  const { slug } = useParams();
  const [catalog, setCatalog] = useState(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog({ films: [], rows: [] }));
  }, []);

  useEffect(() => setPlaying(false), [slug]);

  if (!catalog) return <Loading />;

  const film = catalog.films.find((f) => f.slug === slug);
  if (!film) {
    return (
      <main className='bg-ink text-white min-h-[70vh] pt-40'>
        <Container>
          <h1 className='font-display text-[40px] font-semibold'>Film not found</h1>
          <Link href='/watch' className='mt-6 inline-block font-body text-ice'>
            ← Back to Watch
          </Link>
        </Container>
      </main>
    );
  }

  const more = (catalog.rows.find(([name]) => name === film.category)?.[1] || []).filter((f) => f.slug !== film.slug);

  return (
    <main className='bg-ink text-white'>
      <section className='pt-[88px]'>
        <Container>
          <div className='relative aspect-video overflow-hidden rounded-[20px] border border-white/10 bg-black'>
            {playing ? (
              <iframe
                className='absolute inset-0 h-full w-full'
                src={film.player}
                title={film.title}
                allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
                allowFullScreen
              />
            ) : (
              <button type='button' onClick={() => setPlaying(true)} className='group absolute inset-0' aria-label={`Play ${film.title}`}>
                <Poster film={film} className='h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100' />
                <span className='absolute inset-0 bg-gradient-to-t from-black/60 to-transparent' />
                <span className='absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-[0_0_40px_rgba(255,255,255,.35)] transition-transform group-hover:scale-110'>
                  <PlayIcon className='h-7 w-7 translate-x-0.5' />
                </span>
              </button>
            )}
          </div>

          <div className='mt-10 grid gap-10 lg:grid-cols-[1.4fr_.6fr]'>
            <div>
              {film.laurels.length > 0 && (
                <div className='flex flex-wrap gap-2'>
                  {film.laurels.map((l) => (
                    <span key={l} className='rounded-full border border-[#C8A24A]/50 px-3 py-1 font-body text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E5C46B]'>
                      ✦ {l}
                      {film.edition ? ` · ${film.edition}` : ''}
                    </span>
                  ))}
                </div>
              )}
              <h1 className='mt-5 font-display text-[38px] font-semibold uppercase leading-[1] tracking-[0.04em] sm:text-[56px]'>{film.title}</h1>
              {film.synopsis && <p className='mt-5 max-w-[64ch] font-body text-[16px] leading-[1.7] text-white/70'>{film.synopsis}</p>}
            </div>
            <dl className='h-fit space-y-4 rounded-[18px] border border-white/10 bg-panel p-6 font-body text-[14px]'>
              {[
                ['By', film.by],
                ['Edition', film.edition],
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
          </div>
        </Container>
      </section>

      {more.length > 0 && (
        <div className='pt-8 pb-16'>
          <FilmRow title={`More from ${film.category}`} films={more} />
        </div>
      )}
    </main>
  );
}
