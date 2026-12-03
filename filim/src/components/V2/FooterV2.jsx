'use client';

import Link from 'next/link';
import { useState } from 'react';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { FaInstagram, FaTiktok, FaXTwitter, FaYoutube } from 'react-icons/fa6';
import { API_BASE_URL } from '@/utils/backend';
import { useFooterData, socialLink } from './useFooterData';

// FILM6 V2 footer (Dec 2026), laid out like the Fairground one Francois picked:
// logo + line on the left, link columns, then a thin bottom bar. The
// newsletter and partner logos still come from the panel's Footer record.
const COLUMNS = [
  {
    title: 'Create',
    links: [
      { name: 'Creator Space', href: '/creators' },
      { name: 'Present your film', href: '/creators' },
      { name: 'Studio', href: '/studio' },
    ],
  },
  {
    title: 'Watch',
    links: [
      // FILM6 Watch: hidden until the filmmakers' permissions are in (1 Dec).
      { name: 'Production', href: '/production' },
      { name: 'WAIMF Selection', href: 'https://www.waimf.org/selection' },
    ],
  },
  {
    title: 'Festival',
    links: [
      { name: 'WAIMF Festival', href: '/WAIMF/festival' },
      { name: 'waimf.org', href: 'https://www.waimf.org' },
      { name: 'Submit to WAIMF', href: 'https://filmfreeway.com/WAIMF' },
    ],
  },
  {
    title: 'Company',
    links: [
      { name: 'News', href: '/news' },
      { name: 'Contact', href: '/contact' },
      { name: 'FAQ', href: '/faq' },
      { name: 'Terms of Use', href: '/terms' },
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Copyright Policy', href: '/copyright' },
    ],
  },
];

const outside = (href) =>
  /^https?:\/\//i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {};

const partnerHref = (link) => {
  const value = String(link || '').trim();
  if (!value) return '#';
  return /^(https?:)?\/\//i.test(value) ? value : `https://${value}`;
};

const FooterV2 = () => {
  const footer = useFooterData();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  const partners = (Array.isArray(footer?.partners) ? footer.partners : []).filter(
    (item) => item && (item.name || item.logo),
  );

  const subscribe = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setSending(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/postemail`, { email });
      if (data?.success) {
        toast.success('Thanks, you are on the list.');
        setEmail('');
      } else {
        toast.error('Something went wrong. Please try again.');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const socials = [
    { label: 'X', href: socialLink(footer, 'twitter'), Icon: FaXTwitter },
    { label: 'Instagram', href: socialLink(footer, 'instagram'), Icon: FaInstagram },
    { label: 'YouTube', href: socialLink(footer, 'youtube'), Icon: FaYoutube },
    { label: 'TikTok', href: socialLink(footer, 'tiktok'), Icon: FaTiktok },
  ];

  return (
    <footer className='bg-[#0B0C10] border-t border-white/5 text-white font-body'>
      <div className='mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-16 pb-10'>
        <div className='grid gap-12 lg:grid-cols-[1.1fr_2fr]'>
          <div>
            <Link href='/' aria-label='FILM6 home'>
              <img src='/film6-logo.png' alt='FILM6' className='h-10 w-auto' />
            </Link>
            <p className='mt-5 max-w-[34ch] text-[12px] uppercase leading-[1.8] tracking-[0.2em] text-white/50'>
              Human vision. AI cinema.
              <br />
              Original worlds.
            </p>

            <form onSubmit={subscribe} className='mt-8 max-w-[360px]'>
              <label htmlFor='v2-newsletter' className='text-[11px] font-semibold uppercase tracking-[0.24em] text-ice'>
                Newsletter
              </label>
              <div className='mt-3 flex overflow-hidden rounded-full border border-white/15 bg-white/[0.03] focus-within:border-ice/60'>
                <input
                  id='v2-newsletter'
                  type='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='Your email address'
                  className='min-w-0 flex-1 bg-transparent px-5 py-3 text-[14px] text-white placeholder-white/40 outline-none'
                />
                <button
                  type='submit'
                  disabled={sending}
                  className='m-1 rounded-full bg-ice px-5 text-[12px] font-bold uppercase tracking-[0.12em] text-ink hover:bg-white disabled:opacity-60'
                >
                  {sending ? '...' : 'Join'}
                </button>
              </div>
            </form>

            <div className='mt-8 flex gap-5 text-white/60'>
              {socials.map(({ label, href, Icon }) => (
                <a key={label} href={href} target='_blank' rel='noopener noreferrer' aria-label={label} className='hover:text-white transition-colors'>
                  <Icon className='h-[18px] w-[18px]' />
                </a>
              ))}
            </div>
          </div>

          <div className='grid grid-cols-2 gap-10 sm:grid-cols-4'>
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className='font-body text-[12px] font-bold uppercase tracking-[0.24em] text-ice'>{col.title}</h3>
                <ul className='mt-5 space-y-3'>
                  {col.links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        {...outside(link.href)}
                        className='text-[13px] uppercase tracking-[0.14em] text-white/70 hover:text-white transition-colors'
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {partners.length > 0 && (
          <div className='mt-14 border-t border-white/5 pt-8'>
            <h3 className='font-body text-[11px] font-bold uppercase tracking-[0.24em] text-white/40'>Partners</h3>
            <div className='mt-5 flex flex-wrap items-center gap-x-8 gap-y-4'>
              {partners.map((partner, i) => (
                <a
                  key={partner._id || i}
                  href={partnerHref(partner.link)}
                  target='_blank'
                  rel='noopener noreferrer'
                  title={partner.name || 'Partner'}
                  className='flex items-center gap-2 text-[13px] text-white/50 hover:text-white transition-colors'
                >
                  {partner.logo && <img src={partner.logo} alt='' className='h-6 w-6 object-contain opacity-80' />}
                  <span>{partner.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className='mt-14 flex flex-col gap-3 border-t border-white/5 pt-6 text-[12px] text-white/40 sm:flex-row sm:items-center sm:justify-between'>
          <span className='uppercase tracking-[0.2em]'>film6.ai</span>
          <span>© {new Date().getFullYear()} FILM6. All rights reserved.</span>
        </div>
      </div>
      <ToastContainer position='top-right' autoClose={3000} theme='dark' />
    </footer>
  );
};

export default FooterV2;
