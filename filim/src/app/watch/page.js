'use client';

import { useEffect, useState } from 'react';
import Loading from '@/components/faq/Loading';
import { loadCatalog } from '@/utils/watchCatalog';
import { WatchHero, FilmRow } from '@/components/V2/watch/Watch';
import { Container, Button, ArrowIcon } from '@/components/V2/ui';

// WATCH (FILM6 V2, Stage 2) - the streaming page, in the Wonder TV /
// Fairground style from the V2 brief. Films come from the panel's FILM6 TV
// list plus the WAIMF winners; see utils/watchCatalog.js.
export default function WatchPage() {
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog({ films: [], rows: [], featured: [] }));
  }, []);

  if (!catalog) return <Loading />;

  return (
    <main className='bg-ink text-white'>
      {catalog.featured.length > 0 ? (
        <WatchHero films={catalog.featured} />
      ) : (
        <div className='pt-40 pb-16'>
          <Container full>
            <h1 className='font-display text-[48px] font-semibold'>FILM6 Watch</h1>
            <p className='mt-4 font-body text-white/60'>The first films are being added. Check back shortly.</p>
          </Container>
        </div>
      )}
      {/* pulled up into the bottom fade of the header (Francois: less space) */}
      <div className='relative z-10 -mt-6 pb-10 sm:-mt-10 lg:-mt-14'>
        {catalog.rows.map(([name, films]) => (
          <FilmRow key={name} title={name} films={films} />
        ))}
      </div>
      <section className='pb-24'>
        <Container full>
          <div className='flex flex-col items-start justify-between gap-6 rounded-[24px] border border-white/10 bg-panel px-8 py-10 sm:flex-row sm:items-center'>
            <div>
              <h2 className='font-display text-[28px] font-semibold'>Your film on FILM6 Watch?</h2>
              <p className='mt-2 font-body text-[15px] text-white/60'>Present it through the Creator Portal.</p>
            </div>
            <Button href='/creators'>
              Present your film <ArrowIcon />
            </Button>
          </div>
        </Container>
      </section>
    </main>
  );
}
