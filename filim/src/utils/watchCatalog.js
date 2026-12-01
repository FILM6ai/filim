// WATCH (FILM6 V2, Stage 2): one catalogue from three sources.
//
//  1. FILM6 TV films managed in the panel (YouTube today, Bunny Stream when a
//     film is moved there) - the real catalogue, and the one that grows.
//  2. The WAIMF winners, read live from the WAIMF back end, so the festival's
//     films are on Watch without typing them twice.
//  3. FILM6's own videos from the Home record (the production reels).
//
// Every source is turned into the same film shape, so the page never needs to
// know where a film came from.

import axios from 'axios';
import slugify from 'slugify';
import { API_BASE_URL } from './backend';
import { filmPlayerSrc, filmPoster } from './film6tv';

const WAIMF_API = 'https://waimf-backend.vercel.app/api/waimf/getwaimf';

export const youtubeId = (url) => {
  const m = String(url || '').match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  );
  return m ? m[1] : '';
};

const toEmbed = (url) => {
  const id = youtubeId(url);
  return id ? `https://www.youtube.com/embed/${id}` : '';
};

export const slugOf = (title) => slugify(String(title || ''), { lower: true, strict: true });

// The fields the page uses, whatever the source.
const normalise = (film, source, bunnyLibraryId, cdnHost = '') => {
  const youtubeUrl = toEmbed(film.youtubeUrl);
  const base = { ...film, youtubeUrl };
  return {
    id: film._id || `${source}-${slugOf(film.title)}`,
    slug: film.slug || slugOf(film.title),
    source,
    title: String(film.title || '').trim(),
    by: film.director || '',
    synopsis: film.synopsis || '',
    duration: film.duration || '',
    year: film.year || '',
    edition: film.edition || '',
    laurels: Array.isArray(film.laurels) ? film.laurels.filter(Boolean) : [],
    category: (film.category || 'Films').trim() || 'Films',
    featured: Boolean(film.featured),
    titleImage: film.titleImage || '',
    provider: film.provider || 'youtube',
    youtubeId: youtubeId(youtubeUrl),
    poster: filmPoster(base, bunnyLibraryId, cdnHost),
    player: filmPlayerSrc(base, bunnyLibraryId),
  };
};

const WINNERS_ROW = 'WAIMF 2026 Winners';
const ORIGINALS_ROW = 'FILM6 Originals';

export const loadCatalog = async () => {
  const [filmsRes, settingsRes, waimfRes, homeRes] = await Promise.allSettled([
    axios.get(`${API_BASE_URL}/film6tv/getfilms`),
    axios.get(`${API_BASE_URL}/film6tv/settings`),
    axios.get(WAIMF_API),
    axios.get(`${API_BASE_URL}/home/gethome`),
  ]);

  const settings = settingsRes.status === 'fulfilled' ? settingsRes.value.data?.film6tv || {} : {};
  const libraryId = settings.bunnyLibraryId || '';
  const cdnHost = settings.bunnyCdnHost || '';

  const panelFilms =
    filmsRes.status === 'fulfilled'
      ? (filmsRes.value.data?.films || []).filter((f) => f.published !== false).map((f) => normalise(f, 'film6tv', libraryId, cdnHost))
      : [];

  // WAIMF winners: award = laurel, filmmaker = by. The Grand Prix and the first
  // few awards lead the header until films are featured from the panel.
  const waimf = waimfRes.status === 'fulfilled' ? waimfRes.value.data?.waimf?.[0] : null;
  const winners = (waimf?.filmmakers?.items || [])
    .filter((w) => w?.film && w?.youtubeUrl)
    .map((w, i) =>
      normalise(
        {
          _id: w._id,
          title: w.film,
          director: w.filmmaker,
          youtubeUrl: w.youtubeUrl,
          poster: w.poster || '',
          duration: w.duration || '',
          laurels: [w.award].filter(Boolean),
          edition: 'WAIMF 2026',
          category: WINNERS_ROW,
          featured: i < 5,
        },
        'waimf',
        libraryId,
      ),
    );

  const home = homeRes.status === 'fulfilled' ? homeRes.value.data?.home?.[0] : null;
  const originals = [home?.videos, home?.videos2]
    .filter((v) => v?.youtubeUrl && v?.title)
    .map((v) =>
      normalise(
        { title: v.title, synopsis: v.description || '', youtubeUrl: v.youtubeUrl, director: 'FILM6', category: ORIGINALS_ROW },
        'film6',
        libraryId,
      ),
    );

  const all = [...panelFilms, ...winners, ...originals].filter((f) => f.title && f.player);

  // One film per slug: a WAIMF winner later added in the panel shows once.
  const seen = new Set();
  const films = all.filter((f) => (seen.has(f.slug) ? false : seen.add(f.slug)));

  // Rows: the panel's order first, then the automatic rows.
  const order = [...(settings.rowOrder || []), WINNERS_ROW, ORIGINALS_ROW];
  const groups = new Map();
  for (const f of films) {
    if (!groups.has(f.category)) groups.set(f.category, []);
    groups.get(f.category).push(f);
  }
  const rows = [];
  for (const name of order) if (groups.has(name)) rows.push([name, groups.get(name)]), groups.delete(name);
  for (const entry of groups) rows.push(entry);

  const panelFeatured = panelFilms.filter((f) => f.featured && f.player);
  const featured = (panelFeatured.length ? panelFeatured : films.filter((f) => f.featured)).slice(0, 6);

  return { films, rows, featured: featured.length ? featured : films.slice(0, 1), settings };
};
