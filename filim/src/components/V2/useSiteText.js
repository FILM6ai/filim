'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '@/utils/backend';

// The new design's short texts (admin: New design texts). Fetched once per
// visit and shared by every component. `t(key, fallback)` gives the saved
// text, or the fallback - the same default the admin shows in grey - when it
// was never edited or the backend cannot be reached.
let cache = null;
let request = null;

const load = () => {
  if (!request) {
    request = axios
      .get(`${API_BASE_URL}/sitetext`)
      .then(({ data }) => (cache = data?.pages || {}))
      .catch(() => (cache = {}));
  }
  return request;
};

export const useSiteText = (page) => {
  const [pages, setPages] = useState(cache);

  useEffect(() => {
    let live = true;
    if (!cache) load().then((p) => live && setPages(p));
    return () => {
      live = false;
    };
  }, []);

  const values = pages?.[page] || {};
  const t = (key, fallback = '') => {
    const v = values[key];
    return typeof v === 'string' && v.trim() !== '' ? v : fallback;
  };
  return { t, ready: pages !== null };
};
