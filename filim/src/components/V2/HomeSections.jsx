'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import slugify from 'slugify';
import { API_BASE_URL } from '@/utils/backend';
import { Container, Eyebrow, Button, SectionTitle, shorten, PlayIcon, ArrowIcon } from './ui';
import { useFullscreenPlayer } from './watch/Watch';
import { useSiteText } from './useSiteText';

/* ------------------------------------------------------------- helpers -- */

const youtubeId = (url) => {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
};

// Bunny Stream links, as Bunny gives them ("Video play URL"
// player.mediadelivery.net/play/<library>/<id>, or the embed link
// iframe.mediadelivery.net/embed/<library>/<id>): played inside the page with
// Bunny's own player instead of opening Bunny's site.
const bunnyEmbed = (url, autoplay = true) => {
  const m = String(url || '').match(/(?:player|iframe)\.mediadelivery\.net\/(?:play|embed)\/(\d+)\/([0-9a-f-]{36})/i);
  return m ? `https://iframe.mediadelivery.net/embed/${m[1]}/${m[2]}?autoplay=${autoplay}&preload=true&responsive=true` : '';
};

// Something we can play in the page: YouTube or Bunny.
const embedSrc = (url, autoplay = true) => {
  const id = youtubeId(url);
  if (id) return `https://www.youtube.com/embed/${id}?${autoplay ? 'autoplay=1&' : ''}rel=0`;
  return bunnyEmbed(url, autoplay);
};

const lastOf = (value) => (Array.isArray(value) ? value.filter(Boolean).at(-1) : value) || '';
const firstOf = (value) => (Array.isArray(value) ? value.filter(Boolean)[0] : value) || '';

// Uploaded videos as every browser can play them. Videos straight from a Mac
// are often HEVC .mov, which only Safari plays: Cloudinary re-encodes them on
// request to 1080p H.264 .mp4 (same helper as waimf.org). An .mp4 is left as
// uploaded; the original stays as the fallback <source>.
const CLOUDINARY_VIDEO = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.*?)(\.[a-z0-9]+)?$/i;
export const videoSources = (url) => {
  const src = String(url || '');
  const m = src.match(CLOUDINARY_VIDEO);
  if (!m || /^[a-z]{1,3}_[^/]*\//.test(m[2]) || /^\.mp4$/i.test(m[3] || '')) return [src];
  return [`${m[1]}vc_h264,c_limit,w_1920,q_auto:best/${m[2]}.mp4`, src];
};

const isVideoUrl = (url) => /\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(String(url || ''));

/* ---------------------------------------------------------------- hero -- */

// Full-screen header, the header video playing behind a big Archivo Expanded headline,
// with the two things V2 is about: watching, and presenting your film.
// Header texts and the Featured box come from New design texts (admin); the
// box falls back to the Home > Videos section when its own fields are empty.
export const HeroV2 = ({ hero = {}, featured: fromVideos, onPlay }) => {
  const { t } = useSiteText('home');
  const media = firstOf(hero.bgImage);
  // Hidden unless a text is typed in New design texts > Home > Button 2
  // (Francois, 13 Dec: "Our productions" - good, but not now).
  const button2 = t('heroButton2Text', '');
  const boxLink = t('featuredLink', fromVideos?.youtubeUrl || '');
  const boxIsVideo = Boolean(embedSrc(boxLink));
  // Same full-screen player as Watch (Francois, 11 Dec: the old overlay left
  // the page header showing behind the video).
  const fullscreen = useFullscreenPlayer();
  const featured =
    t('featuredShow', 'yes') !== 'no'
      ? {
          label: t('featuredLabel', 'Featured'),
          title: t('featuredTitle', fromVideos?.title || ''),
          description: t('featuredText', fromVideos?.description || ''),
          button: t('featuredButtonText', 'Play'),
        }
      : null;
  return (
    <section className='relative min-h-[100svh] overflow-hidden bg-ink'>
      {media &&
        (isVideoUrl(media) ? (
          <video src={media} autoPlay muted loop playsInline className='absolute inset-0 h-full w-full object-cover' />
        ) : (
          <img src={media} alt={hero.alt || ''} className='absolute inset-0 h-full w-full object-cover' />
        ))}
      <div
        className='absolute inset-0'
        style={{
          background:
            'linear-gradient(90deg, rgba(7,8,12,.76) 0%, rgba(7,8,12,.38) 45%, rgba(7,8,12,.03) 100%), linear-gradient(0deg, rgba(7,8,12,1) 0%, rgba(7,8,12,0) 28%)',
        }}
      />
      <Container className='relative flex min-h-[100svh] flex-col justify-end pb-16 pt-32 lg:pb-24'>
        <div className='grid items-end gap-8 lg:gap-12 lg:grid-cols-[1.25fr_.75fr]'>
          <div>
            <Eyebrow>{t('heroEyebrow', 'AI film studio')}</Eyebrow>
            <h1 className='mt-6 max-w-[15ch] font-display text-[38px] font-semibold leading-[1] text-white sm:text-[58px] lg:text-[72px]'>
              {hero.title || 'Next-Gen Studio Powered by AI'}
            </h1>
            {hero.description && (
              <p className='mt-6 max-w-[46ch] font-body text-[17px] leading-[1.6] text-white/75 sm:text-[19px]'>
                {hero.description}
              </p>
            )}
            <div className='mt-9 flex flex-wrap gap-3'>
              {/* No "Watch FILM6" button here (Francois, 13 Dec): WATCH is in the menu. */}
              <Button href={t('heroButton1Link', '/creators')}>
                {t('heroButton1Text', 'Present your film')} <ArrowIcon />
              </Button>
              {button2 && (
                <Button href={t('heroButton2Link', '/production')} variant='secondary'>
                  <PlayIcon /> {button2}
                </Button>
              )}
            </div>
          </div>

          {featured?.title && (
            <div className='rounded-2xl border border-white/10 bg-black/50 p-5 backdrop-blur-md sm:p-7'>
              <div className='font-body text-[11px] font-bold uppercase tracking-[0.24em] text-ice'>{featured.label}</div>
              <h2 className='mt-2 font-display text-[20px] font-semibold leading-tight text-white sm:mt-3 sm:text-[28px]'>{featured.title}</h2>
              {featured.description && (
                <p className='mt-2 font-body text-[14px] leading-[1.6] text-white/65 sm:mt-3'>{shorten(featured.description, 140)}</p>
              )}
              {boxLink &&
                (boxIsVideo ? (
                  <button
                    type='button'
                    onClick={() => fullscreen.open({ slug: 'featured', title: featured.title, player: embedSrc(boxLink) })}
                    className='mt-4 flex w-full items-center justify-between border-t border-white/10 pt-4 font-body text-[15px] text-white hover:text-ice sm:mt-6 sm:pt-5'
                  >
                    {featured.button} <PlayIcon />
                  </button>
                ) : (
                  <Link
                    href={boxLink}
                    {...(/^https?:/i.test(boxLink) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className='mt-4 flex w-full items-center justify-between border-t border-white/10 pt-4 font-body text-[15px] text-white hover:text-ice sm:mt-6 sm:pt-5'
                  >
                    {featured.button} <ArrowIcon />
                  </Link>
                ))}
            </div>
          )}
        </div>
      </Container>
      {fullscreen.player}
    </section>
  );
};

/* ------------------------------------------------------------- marquee -- */

const MARQUEE = 'Human vision\nAI cinema\nOriginal worlds\nWAIMF festival\nPresent your film';

export const MarqueeV2 = () => {
  const { t } = useSiteText('home');
  const words = t('marquee', MARQUEE).split(/\n|,/).map((w) => w.trim()).filter(Boolean);
  if (!words.length) return null;
  return (
  <div className='relative overflow-hidden border-y border-white/5 bg-ink py-4' aria-hidden>
    <div className='v2-marquee flex w-max gap-10 whitespace-nowrap'>
      {[...words, ...words, ...words, ...words].map((word, i) => (
        <span key={i} className='flex items-center gap-10 font-display text-[13px] font-semibold uppercase tracking-[0.16em] text-white/35 sm:text-[14px]'>
          {word}
          <span className='h-1.5 w-1.5 rounded-full bg-ice/70' />
        </span>
      ))}
    </div>
  </div>
  );
};

/* ---------------------------------------------------- present your film -- */

// The invitation from the V2 brief: "PRESENT YOUR FILM", leading to the
// Creator Portal. Framed like the Fairground "Upload your film" panel.
export const PresentFilmBand = () => {
  const { t } = useSiteText('home');
  const note = t('presentNote', 'Free for creators');
  return (
  <section className='bg-ink py-12 lg:py-16'>
    <Container>
      <div className='relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-[#0F1A22] via-[#0B0F15] to-[#0A0B10] px-7 py-12 sm:px-12 lg:px-16 lg:py-16'>
        <div className='pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-ice/20 blur-[100px]' />
        <div className='relative grid items-center gap-10 lg:grid-cols-[1.4fr_.6fr]'>
          <div>
            <Eyebrow>{t('presentEyebrow', 'Creator space')}</Eyebrow>
            <h2 className='mt-5 font-display text-[36px] font-bold leading-[1.02] text-white sm:text-[52px] lg:text-[64px]'>
              {t('presentTitle', 'Present your')}{' '}
              <span className='text-ice drop-shadow-[0_0_24px_rgba(105,189,233,0.45)]'>{t('presentTitleAccent', 'film.')}</span>
            </h2>
            <p className='mt-5 max-w-[52ch] font-body text-[16px] leading-[1.7] text-white/65'>
              {t('presentText', 'A few minutes, no risk. Selected films join the FILM6 streaming catalogue and our opportunities for creators.')}
            </p>
          </div>
          <div className='flex flex-col items-start gap-4 lg:items-end'>
            <Button href={t('presentButtonLink', '/creators')} className='px-8 py-4 text-[15px]'>
              {t('presentButtonText', 'Present your film')} <ArrowIcon />
            </Button>
            {note && <span className='font-body text-[11px] uppercase tracking-[0.24em] text-white/40'>{note}</span>}
          </div>
        </div>
      </div>
    </Container>
  </section>
  );
};

/* --------------------------------------------------------------- popup -- */

// Some panel sections have a "Learn More" popup (heading, text, button) set
// in the panel instead of a link - the festival page uses them for the
// schedule, the selection process and the awards.
export const hasPopup = (popup) =>
  Boolean(popup && ['heading', 'title', 'description', 'content', 'image', 'youtubeUrl'].some((k) => String(popup[k] || '').trim()));

export const InfoModal = ({ popup, fallbackTitle, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  const id = youtubeId(popup.youtubeUrl);
  const text = popup.description || popup.content || '';
  return (
    <div className='fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm' onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className='relative max-h-[88vh] w-full max-w-[640px] overflow-y-auto rounded-[24px] border border-white/10 bg-panel p-8 sm:p-10'>
        <button type='button' onClick={onClose} aria-label='Close' className='absolute right-5 top-5 font-body text-[20px] text-white/60 hover:text-white'>
          ✕
        </button>
        {(popup.tagline || popup.subtitle) && <Eyebrow>{popup.tagline || popup.subtitle}</Eyebrow>}
        <h3 className='mt-4 font-display text-[28px] font-semibold leading-tight text-white sm:text-[34px]'>
          {popup.heading || popup.title || fallbackTitle}
        </h3>
        {popup.image && <img src={popup.image} alt='' className='mt-6 w-full rounded-[16px] border border-white/10' />}
        {id && (
          <div className='mt-6 aspect-video overflow-hidden rounded-[16px] border border-white/10'>
            <iframe className='h-full w-full' src={`https://www.youtube.com/embed/${id}?rel=0`} title={popup.heading || 'Video'} allow='encrypted-media; picture-in-picture; fullscreen' allowFullScreen />
          </div>
        )}
        {text && <p className='mt-6 whitespace-pre-line font-body text-[15px] leading-[1.75] text-white/75'>{text}</p>}
        {popup.buttonText && popup.buttonLink && (
          <div className='mt-8'>
            <Button href={popup.buttonLink}>
              {popup.buttonText} <ArrowIcon />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

// The section's button: opens the popup when one is set, otherwise links.
const SectionButton = ({ data, variant = 'secondary' }) => {
  const [open, setOpen] = useState(false);
  if (!data?.button) return null;
  if (hasPopup(data.popup)) {
    return (
      <>
        <Button onClick={() => setOpen(true)} variant={variant}>
          {data.button} <ArrowIcon />
        </Button>
        {open && <InfoModal popup={data.popup} fallbackTitle={data.title} onClose={() => setOpen(false)} />}
      </>
    );
  }
  if (!data.link) return null;
  return (
    <Button href={data.link} variant={variant}>
      {data.button} <ArrowIcon />
    </Button>
  );
};

/* ------------------------------------------------------------ features -- */

// One panel section (Creativity in Motion, A New Era of Cinema...) as a clean
// framed split: picture in a rounded frame, a short text beside it.
export const FeatureSplit = ({ eyebrow, data, reverse = false }) => {
  if (!data?.title) return null;
  const image = lastOf(data.bgImage);
  return (
    <section className='bg-ink py-10 lg:py-14'>
      <Container>
        <div className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
          <div className='overflow-hidden rounded-[24px] border border-white/10 bg-panel'>
            {image && (
              <img
                src={image}
                alt={data.alt || data.title}
                className='aspect-[4/3] h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]'
                loading='lazy'
              />
            )}
          </div>
          <div>
            <SectionTitle eyebrow={eyebrow} title={String(data.title).trim()} sub={shorten(data.description)} />
            {data.button && (data.link || hasPopup(data.popup)) && (
              <div className='mt-8'>
                <SectionButton data={data} />
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
};

/* --------------------------------------------------------------- video -- */

// A video block from the panel (YouTube link or uploaded mp4), in a frame.
// YouTube only loads on click: a poster and a play button until then.
export const FeatureVideo = ({ data, eyebrow = 'Production' }) => {
  const [playing, setPlaying] = useState(false);
  const id = youtubeId(data?.youtubeUrl);
  const bunny = id ? '' : bunnyEmbed(data?.youtubeUrl, false);
  const mp4 = lastOf(data?.videoUrls);
  if (!id && !bunny && !mp4) return null;

  return (
    <section className='bg-ink py-10 lg:py-14'>
      <Container>
        <SectionTitle eyebrow={eyebrow} title={data.title} sub={data.description} align='center' className='mb-10' />
        <div className='relative mx-auto max-w-[1100px] overflow-hidden rounded-[24px] border border-white/10 bg-black aspect-video'>
          {id ? (
            playing ? (
              <iframe
                className='absolute inset-0 h-full w-full'
                src={`https://www.youtube.com/embed/${id}?autoplay=1&rel=0`}
                title={data.title || 'Video'}
                allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
                allowFullScreen
              />
            ) : (
              <button type='button' onClick={() => setPlaying(true)} className='group absolute inset-0' aria-label={`Play ${data.title || 'video'}`}>
                <img src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`} alt='' className='h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100' />
                <span className='absolute inset-0 flex items-center justify-center'>
                  <span className='flex h-20 w-20 items-center justify-center rounded-full bg-ice text-ink shadow-[0_0_40px_rgba(105,189,233,0.5)] transition-transform group-hover:scale-110'>
                    <PlayIcon className='h-7 w-7 translate-x-0.5' />
                  </span>
                </span>
              </button>
            )
          ) : bunny ? (
            <iframe
              className='absolute inset-0 h-full w-full'
              src={bunny}
              title={data.title || 'Video'}
              allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
              allowFullScreen
            />
          ) : (
            <video controls playsInline preload='metadata' className='absolute inset-0 h-full w-full object-cover'>
              {videoSources(mp4).map((src) => (
                <source key={src} src={src} />
              ))}
            </video>
          )}
        </div>
      </Container>
    </section>
  );
};

/* ---------------------------------------------------------------- news -- */

const articleTime = (a) => {
  const t = Date.parse(a?.date || '');
  return Number.isFinite(t) ? t : Date.parse(a?.createdAt || '') || 0;
};

// The 3 newest articles. FILM6's own (default) or WAIMF's (Francois, 13 Dec):
// WAIMF articles come from the WAIMF backend and open on waimf.org in a new tab.
const WAIMF_NEWS_API = 'https://waimf-backend.vercel.app/api/blog/getblog';
const WAIMF_SITE = 'https://www.waimf.org';

export const NewsV2 = ({ count = 3, source = 'film6' }) => {
  const waimf = source === 'waimf';
  const [articles, setArticles] = useState([]);
  useEffect(() => {
    axios
      .get(waimf ? WAIMF_NEWS_API : `${API_BASE_URL}/blog/getblog`)
      .then(({ data }) => setArticles(data?.blogs || []))
      .catch(() => {});
  }, [waimf]);

  const latest = [...articles].sort((a, b) => articleTime(b) - articleTime(a)).slice(0, count);
  if (!latest.length) return null;
  const slugOf = (a) => slugify(a.title || '', { lower: true, strict: true });
  const external = waimf ? { target: '_blank', rel: 'noopener noreferrer' } : {};

  return (
    <section className='bg-ink py-10 lg:py-14'>
      <Container>
        <div className='mb-10 flex flex-wrap items-end justify-between gap-6'>
          <SectionTitle eyebrow={waimf ? 'Festival news' : 'News'} title={waimf ? 'Latest from WAIMF' : 'Latest from FILM6'} />
          <Link
            href={waimf ? `${WAIMF_SITE}/news` : '/news'}
            {...external}
            className='font-body text-[13px] font-semibold uppercase tracking-[0.18em] text-white/70 hover:text-ice'
          >
            {waimf ? 'All on waimf.org →' : 'All articles →'}
          </Link>
        </div>
        <div className='grid gap-6 md:grid-cols-3'>
          {latest.map((a, i) => (
            <Link
              key={a._id || i}
              href={waimf ? `${WAIMF_SITE}/news/${slugOf(a)}` : `/news/${slugOf(a)}`}
              {...external}
              className='group overflow-hidden rounded-[20px] border border-white/10 bg-panel transition-colors hover:border-white/25'
            >
              <div className='aspect-video overflow-hidden bg-black'>
                {a.image && (
                  <img src={a.image} alt={a.title || ''} className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]' loading='lazy' />
                )}
              </div>
              <div className='p-6'>
                <div className='font-body text-[12px] uppercase tracking-[0.18em] text-ice'>{a.date}</div>
                <h3 className='mt-3 font-display text-[20px] font-semibold leading-snug text-white line-clamp-3'>{a.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
};

/* -------------------------------------------------------------- banner -- */

// The "Cinematic Metaverse" panel as a wide picture banner.
export const BannerV2 = ({ data }) => {
  const image = lastOf(data?.bgImage);
  if (!data?.title || !image) return null;
  return (
    <section className='bg-ink py-10 lg:py-14'>
      <Container>
        <div className='relative overflow-hidden rounded-[28px] border border-white/10'>
          <img src={image} alt={data.alt || data.title} className='h-[420px] w-full object-cover lg:h-[520px]' loading='lazy' />
          <div className='absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent' />
          <div className='absolute inset-x-0 bottom-0 p-8 sm:p-12'>
            <h2 className='font-display text-[38px] font-bold leading-none text-white sm:text-[56px]'>{data.title}</h2>
            {data.button && (data.link || hasPopup(data.popup)) && (
              <div className='mt-6'>
                <SectionButton data={data} variant='primary' />
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
};

/* -------------------------------------------------------------- player -- */

// Full-screen player for the hero's "Featured" card.
export const PlayerOverlay = ({ youtubeUrl, onClose }) => {
  const src = embedSrc(youtubeUrl);
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!src) return null;
  return (
    <div ref={ref} className='fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4' onClick={(e) => e.target === ref.current && onClose()}>
      <button type='button' onClick={onClose} className='absolute right-5 top-5 font-body text-[13px] uppercase tracking-[0.2em] text-white/70 hover:text-white'>
        Close ✕
      </button>
      <div className='aspect-video w-full max-w-[1200px] overflow-hidden rounded-2xl border border-white/10'>
        <iframe
          className='h-full w-full'
          src={src}
          title='FILM6'
          allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
          allowFullScreen
        />
      </div>
    </div>
  );
};
