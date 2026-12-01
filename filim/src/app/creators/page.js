'use client';

import { Container, Eyebrow, Button, ArrowIcon } from '@/components/V2/ui';

// CREATOR PORTAL (FILM6 V2). Where "Present your film" leads. Stage 1 of V2
// is the new look, so for now this page explains the portal and points to
// the open WAIMF submissions; Stage 3 puts the sign-up, profiles and the
// "Present your film" form right here.
const STEPS = [
  { n: '01', title: 'Create your profile', text: 'Photo, short bio and your links: your page as a creator on FILM6.' },
  { n: '02', title: 'Present your film', text: 'Title, duration, logline and a link to watch it. That is all we need to review it.' },
  { n: '03', title: 'Follow the status', text: 'Under review, accepted or not selected: you always see where your film stands.' },
  { n: '04', title: 'Opportunities', text: 'Submit your work to open calls: WAIMF entries, AI credits, gigs and cash prizes.' },
];

export default function CreatorsPage() {
  return (
    <main className='bg-ink text-white'>
      <section className='relative overflow-hidden pt-36 pb-16 lg:pt-44 lg:pb-24'>
        <div className='pointer-events-none absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-ice/15 blur-[120px]' />
        <Container className='relative'>
          <Eyebrow>Creator portal · opening soon</Eyebrow>
          <h1 className='mt-6 max-w-[16ch] font-display text-[46px] font-bold leading-[0.98] sm:text-[68px] lg:text-[84px]'>
            Present your <span className='text-ice'>film.</span>
          </h1>
          <p className='mt-6 max-w-[54ch] font-body text-[17px] leading-[1.7] text-white/70'>
            The FILM6 Creator Portal is where AI filmmakers present their work to us. Selected films join FILM6 Watch,
            the WAIMF festival and our opportunities for creators.
          </p>
          <div className='mt-9 flex flex-wrap gap-3'>
            <Button href='https://filmfreeway.com/WAIMF'>
              Submit to WAIMF 2027 now <ArrowIcon />
            </Button>
            <Button href='/contact' variant='secondary'>
              Contact us
            </Button>
          </div>
        </Container>
      </section>

      <section className='pb-24'>
        <Container>
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            {STEPS.map((step) => (
              <div key={step.n} className='rounded-[22px] border border-white/10 bg-panel p-7'>
                <div className='font-display text-[14px] font-semibold text-ice'>{step.n}</div>
                <h2 className='mt-4 font-display text-[22px] font-semibold leading-tight'>{step.title}</h2>
                <p className='mt-3 font-body text-[14px] leading-[1.7] text-white/60'>{step.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </main>
  );
}
