'use client';

import { Container, Eyebrow } from './ui';

const isVideoUrl = (url) => /\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(String(url || ''));

// The header of an inner page in the V2 look: the page's picture or video
// from the panel behind a big title, darkened so the type always reads. With
// no media it is a plain dark band.
const PageHeroV2 = ({ eyebrow, title, description, media, alt = '', children }) => {
  const bg = Array.isArray(media) ? media.filter(Boolean).at(-1) : media;
  return (
    <section className={`relative overflow-hidden bg-ink ${bg ? 'min-h-[70svh]' : ''} flex items-end`}>
      {bg &&
        (isVideoUrl(bg) ? (
          <video src={bg} autoPlay muted loop playsInline className='absolute inset-0 h-full w-full object-cover' />
        ) : (
          <img src={bg} alt={alt} className='absolute inset-0 h-full w-full object-cover' />
        ))}
      {bg && (
        <div
          className='absolute inset-0'
          style={{
            background:
              'linear-gradient(90deg, rgba(7,8,12,.75) 0%, rgba(7,8,12,.3) 55%, rgba(7,8,12,.06) 100%), linear-gradient(0deg, rgba(7,8,12,1) 0%, rgba(7,8,12,0) 35%)',
          }}
        />
      )}
      <Container className='relative w-full pt-36 pb-14 lg:pb-20'>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {title && (
          <h1 className='mt-5 max-w-[17ch] font-display text-[36px] font-semibold leading-[1.04] text-white sm:text-[52px] lg:text-[66px]'>
            {title}
          </h1>
        )}
        {description && <p className='mt-5 max-w-[56ch] font-body text-[17px] leading-[1.6] text-white/70'>{description}</p>}
        {children}
      </Container>
    </section>
  );
};

export default PageHeroV2;
