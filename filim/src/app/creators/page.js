'use client';

import { Container, Eyebrow, Button, ArrowIcon } from '@/components/V2/ui';
import { useSiteText } from '@/components/V2/useSiteText';
import Loading from '@/components/faq/Loading';
import { useHasSession } from '@/utils/creatorApi';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadCatalog } from '@/utils/watchCatalog';
import { FilmRow } from '@/components/V2/watch/Watch';

// CREATOR SPACE (FILM6 V2). Where "Present your film" leads: filmmakers
// present their films to join the FILM6 streaming catalogue. This page
// explains it and leads to sign-up (/creators/join) or log-in; the space
// itself is /creators/space. Every text is editable in the admin (New design
// texts > Creator Space); the defaults below are what shows until then.
const STEPS = [
  ['01', 'Create your profile', 'Photo, short bio and your links: your page as a creator on FILM6.'],
  ['02', 'Present your film', 'Title, duration, logline and a link to watch it. That is all we need to review it.'],
  ['03', 'Follow the status', 'Under review, pre-selected or not selected: you always see where your film stands.'],
  ['04', 'Opportunities', 'Submit your work to open calls: WAIMF entries, AI credits, gigs and cash prizes.'],
];

export default function CreatorsPage() {
  const { t, ready } = useSiteText('creators');
  const loggedIn = useHasSession();
  // A row of films from the Watch catalogue under the steps (Francois, 13 Dec):
  // filmmakers see what FILM6 shows before presenting theirs.
  const [films, setFilms] = useState([]);
  useEffect(() => {
    loadCatalog()
      .then((c) => {
        const visible = c.films.filter((f) => !f.inHiddenRow);
        const featured = visible.filter((f) => f.panelFeatured || f.featured);
        const rest = visible.filter((f) => !(f.panelFeatured || f.featured));
        setFilms([...featured, ...rest].slice(0, 14));
      })
      .catch(() => setFilms([]));
  }, []);
  if (!ready) return <Loading />;
  const button2 = t('button2Text', 'Log in');
  return (
    <main className='bg-ink text-white'>
      <section className='relative overflow-hidden pt-36 pb-16 lg:pt-44 lg:pb-24'>
        <div className='pointer-events-none absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-ice/15 blur-[120px]' />
        <Container className='relative'>
          <Eyebrow>{t('eyebrow', 'Creator space')}</Eyebrow>
          <h1 className='mt-6 max-w-[16ch] font-display text-[40px] font-bold leading-[1] sm:text-[60px] lg:text-[74px]'>
            {t('title', 'Present your')} <span className='text-ice'>{t('titleAccent', 'film.')}</span>
          </h1>
          <p className='mt-6 max-w-[54ch] whitespace-pre-line font-body text-[17px] leading-[1.7] text-white/70'>
            {t(
              'text',
              'The FILM6 Creator Space is where AI filmmakers present their films to join the FILM6 streaming catalogue. Selected films are shown on FILM6 and open the door to our opportunities for creators.',
            )}
          </p>
          <div className='mt-9 flex flex-wrap gap-3'>
            {loggedIn ? (
              <Button href='/creators/space'>
                Go to my space <ArrowIcon />
              </Button>
            ) : (
              <>
                <Button href={t('button1Link', '/creators/join')}>
                  {t('button1Text', 'Present your film')} <ArrowIcon />
                </Button>
                {button2 && (
                  <Button href={t('button2Link', '/creators/login')} variant='secondary'>
                    {button2}
                  </Button>
                )}
              </>
            )}
          </div>
        </Container>
      </section>

      <section className='pb-24'>
        <Container>
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            {STEPS.map(([n, title, text], i) => (
              <div key={n} className='rounded-[22px] border border-white/10 bg-panel p-7'>
                <div className='font-display text-[14px] font-semibold text-ice'>{n}</div>
                <h2 className='mt-4 font-display text-[22px] font-semibold leading-tight'>{t(`step${i + 1}Title`, title)}</h2>
                <p className='mt-3 font-body text-[14px] leading-[1.7] text-white/60'>{t(`step${i + 1}Text`, text)}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {films.length > 0 && (
        <div className='-mt-10 pb-16'>
          <FilmRow
            title={t('catalogueTitle', 'Discover the catalogue')}
            films={films}
            action={
              <Link href='/watch' className='shrink-0 font-body text-[14px] text-ice hover:text-white'>
                {t('catalogueLink', 'See all on Watch')} →
              </Link>
            }
          />
        </div>
      )}
    </main>
  );
}
