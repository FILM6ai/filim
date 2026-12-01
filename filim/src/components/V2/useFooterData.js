'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '@/utils/backend';

// The panel's Footer record: social links, description, partners. Read once
// per page by the menu bar and the footer.
export const useFooterData = () => {
  const [footer, setFooter] = useState(null);

  useEffect(() => {
    let live = true;
    axios
      .get(`${API_BASE_URL}/footer`)
      .then(({ data }) => {
        if (live && data?.footer?.length) setFooter(data.footer[0]);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return footer;
};

const FALLBACK = {
  twitter: 'https://x.com',
  instagram: 'https://instagram.com',
  youtube: 'https://youtube.com',
  tiktok: 'https://tiktok.com',
};

export const socialLink = (footer, name) =>
  footer?.links?.find((item) => String(item?.name || '').toLowerCase() === name)?.link ||
  FALLBACK[name];
