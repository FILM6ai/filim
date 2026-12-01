'use client';

import axios from 'axios';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from './backend';

// Creator Space session: the token lives in this browser only (localStorage)
// and is sent as a Bearer header - the API is on another domain, so a cookie
// would be a third-party cookie that Safari drops.
const KEY = 'film6_creator_token';
const EVENT = 'film6-creator-session';

export const getToken = () => {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
};

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {}
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
};

export const logout = () => setToken('');

export const creatorApi = (method, path, data) =>
  axios({
    method,
    url: `${API_BASE_URL}/creator${path}`,
    data,
    headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : {},
  }).catch((error) => {
    if (error?.response?.status === 401 && getToken() && !/^\/(login|register)$/.test(path)) logout();
    throw error;
  });

export const errorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || fallback;

// Whether someone is logged in (from the token alone - no request), kept in
// step across tabs and components.
export const useHasSession = () => {
  const [has, setHas] = useState(false);
  useEffect(() => {
    const update = () => setHas(Boolean(getToken()));
    update();
    window.addEventListener(EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return has;
};
