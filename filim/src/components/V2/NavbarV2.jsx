'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { FaInstagram, FaTiktok, FaXTwitter, FaYoutube } from 'react-icons/fa6';
import { useFooterData, socialLink } from './useFooterData';
import { useHasSession } from '@/utils/creatorApi';

// FILM6 V2 menu bar (Dec 2026). The menu Francois set in the V2 brief:
// HOME - WATCH - STUDIO - PRODUCTION - FESTIVAL - NEWS. Contact moved to the
// footer. The button on the right is CREATOR SPACE (Francois, 1 Dec).
const LINKS = [
  // Desktop: a small square house icon (Francois, 10 Dec: the word HOME took
  // attention from WATCH, but without it you can't tell you are on Home).
  { name: 'Home', href: '/', icon: true },
  // Watch public since 10 Dec (Francois: "let's put online").
  { name: 'Watch', href: '/watch', glow: true },
  { name: 'Studio', href: '/studio' },
  { name: 'Production', href: '/production' },
  { name: 'Festival', href: '/WAIMF/festival' },
  { name: 'News', href: '/news', star: true },
];

// Boxy house: square body, flat-sided roof, small door.
const HouseIcon = () => (
  <svg viewBox='0 0 24 24' className='h-[18px] w-[18px]' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinejoin='round' aria-hidden>
    <path d='M3.5 10.5 12 4l8.5 6.5' />
    <path d='M5.5 9v11h13V9' />
    <path d='M10 20v-5.5h4V20' />
  </svg>
);

const isActive = (pathname, href) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

const NavbarV2 = () => {
  const pathname = usePathname() || '/';
  const footer = useFooterData();
  // Logged-in creators go straight to their space.
  const creatorHref = useHasSession() ? '/creators/space' : '/creators';
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const socials = [
    { label: 'X', href: socialLink(footer, 'twitter'), Icon: FaXTwitter },
    { label: 'Instagram', href: socialLink(footer, 'instagram'), Icon: FaInstagram },
    { label: 'YouTube', href: socialLink(footer, 'youtube'), Icon: FaYoutube },
    { label: 'TikTok', href: socialLink(footer, 'tiktok'), Icon: FaTiktok },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid || open
          ? 'bg-ink/90 backdrop-blur-md border-b border-white/5'
          : 'bg-gradient-to-b from-black/70 to-transparent'
      }`}
    >
      <div className='mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12'>
        <Link href='/' aria-label='FILM6 home' className='shrink-0'>
          <img src='/film6-logo.png' alt='FILM6' className='h-9 w-auto sm:h-10' />
        </Link>

        {/* a little right of centre (Francois, 10 Dec) */}
        <nav className='hidden lg:flex items-center gap-1 lg:ml-10 xl:ml-24' aria-label='Main'>
          {LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.icon ? item.name : undefined}
              className={`relative ${item.icon ? 'mr-1 flex h-9 w-9 items-center justify-center rounded-lg' : 'rounded-full px-4 py-2'} font-body text-[13px] font-medium uppercase tracking-[0.16em] transition-colors ${
                isActive(pathname, item.href) ? 'text-white bg-white/10' : item.glow ? 'text-white hover:text-white' : 'text-white/70 hover:text-white'
              }`}
              style={item.glow ? { textShadow: '0 0 12px rgba(105,189,233,.55)' } : undefined}
            >
              {item.icon ? <HouseIcon /> : item.name}
              {item.star && (
                <span aria-hidden className='ml-1 inline-block -translate-y-[3px] text-[10px] text-ice'>
                  ✦
                </span>
              )}
              {/* WATCH: a soft glow under the word */}
              {item.glow && (
                <>
                  <span aria-hidden className='v2-navglow pointer-events-none absolute -bottom-1 left-1/2 h-[9px] w-[85%] -translate-x-1/2 rounded-full bg-ice blur-[8px]' />
                  <span aria-hidden className='pointer-events-none absolute bottom-0.5 left-1/2 h-px w-[55%] -translate-x-1/2 bg-gradient-to-r from-transparent via-ice to-transparent' />
                </>
              )}
            </Link>
          ))}
        </nav>

        <div className='hidden lg:flex items-center gap-4'>
          <div className='flex items-center gap-3 text-white/60'>
            {socials.map(({ label, href, Icon }) => (
              <a key={label} href={href} target='_blank' rel='noopener noreferrer' aria-label={label} className='hover:text-white transition-colors'>
                <Icon className='h-[15px] w-[15px]' />
              </a>
            ))}
          </div>
          <Link
            href={creatorHref}
            className='rounded-full bg-ice px-5 py-2.5 font-body text-[12px] font-bold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-white'
          >
            Creator Space
          </Link>
        </div>

        <button
          type='button'
          className='lg:hidden text-white p-2 -mr-2'
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {open && (
        <div className='lg:hidden border-t border-white/5 bg-ink/95 px-5 pb-8 pt-4'>
          <nav className='flex flex-col' aria-label='Mobile'>
            {LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`border-b border-white/5 py-4 font-display text-[22px] ${
                  isActive(pathname, item.href) ? 'text-ice' : 'text-white'
                }`}
                style={item.glow ? { textShadow: '0 0 16px rgba(105,189,233,.6)' } : undefined}
              >
                {item.name}
                {item.star && (
                  <span aria-hidden className='ml-2 inline-block -translate-y-[6px] text-[13px] text-ice'>
                    ✦
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <Link
            href={creatorHref}
            className='mt-6 flex justify-center rounded-full bg-ice px-5 py-3.5 font-body text-[13px] font-bold uppercase tracking-[0.14em] text-ink'
          >
            Creator Space
          </Link>
          <div className='mt-6 flex justify-center gap-6 text-white/70'>
            {socials.map(({ label, href, Icon }) => (
              <a key={label} href={href} target='_blank' rel='noopener noreferrer' aria-label={label}>
                <Icon className='h-5 w-5' />
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};

export default NavbarV2;
