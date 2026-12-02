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

// Uploads a picture (profile photo, project poster) straight to Cloudinary
// with a signature from the backend: pictures only, into the creator's own
// folder, resized on arrival. Returns the picture's address.
export const uploadCreatorImage = async (file) => {
  if (!/^image\/(jpeg|png|webp)$/.test(file?.type || '')) throw new Error('Please choose a JPG, PNG or WebP picture.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Please choose a picture under 8 MB.');
  const { data: s } = await creatorApi('post', '/photo-signature');
  const body = new FormData();
  body.append('file', file);
  for (const k of ['api_key', 'timestamp', 'signature', 'folder', 'allowed_formats', 'transformation']) {
    body.append(k, k === 'api_key' ? s.apiKey : s[k]);
  }
  const res = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: 'POST', body });
  const json = await res.json();
  if (!res.ok || !json.secure_url) throw new Error('The picture could not be uploaded. Please try another one.');
  return json.secure_url;
};
