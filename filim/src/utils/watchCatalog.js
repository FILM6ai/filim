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
const BUNNY_IMPORT_ROW = 'New on FILM6';

// Bunny titles come from the uploaded file names ("AZUL POST", "KEV POST 1"):
// the post-production suffix is not part of the title.
const cleanTitle = (title) => String(title || '').replace(/\s+post(\s*\d+)?\s*$/i, '').trim();

// Letters and digits only, for matching a Bunny upload to its WAIMF entry
// ("AZUL" -> "Azul Cobalto", "ANOTHER ONE BITES" -> "Another One Bites The Dust").
const titleKey = (title) => cleanTitle(title).toLowerCase().replace(/[^a-z0-9]+/g, '');
const ORIGINALS_ROW = 'FILM6 Originals';

export const loadCatalog = async () => {
  const [filmsRes, settingsRes, waimfRes, homeRes] = await Promise.allSettled([
    axios.get(`${API_BASE_URL}/film6tv/getfilms?all=1`),
    axios.get(`${API_BASE_URL}/film6tv/settings`),
    axios.get(WAIMF_API),
    axios.get(`${API_BASE_URL}/home/gethome`),
  ]);

  const settings = settingsRes.status === 'fulfilled' ? settingsRes.value.data?.film6tv || {} : {};
  // FILM6's Bunny library if the setting is empty or the backend is down
  // (16 Dec: a blank setting emptied the whole page).
  const libraryId = settings.bunnyLibraryId || '827246';
  const cdnHost = settings.bunnyCdnHost || (settings.bunnyLibraryId ? '' : 'vz-b79d4108-f0f.b-cdn.net');

  const allPanel = filmsRes.status === 'fulfilled' ? filmsRes.value.data?.films || [] : [];
  // Films set to hidden in the panel. A hidden film that is also a WAIMF
  // winner hides the winner too, or it would come back from the festival list.
  const hiddenKeys = allPanel.filter((f) => f.published === false).map((f) => titleKey(f.title)).filter((k) => k.length >= 3);
  const isHidden = (title) => {
    const k = titleKey(title);
    return hiddenKeys.some((h) => k === h || k.startsWith(h));
  };
  const panelFilms =
    filmsRes.status === 'fulfilled'
      ? allPanel
          .filter((f) => f.published !== false)
          .map((f) => {
            // The address always follows the current title; the stored slug
            // and earlier ones still lead to the film (the page redirects).
            const slug = slugOf(f.title) || f.slug;
            const aliases = [f.slug, ...(Array.isArray(f.oldSlugs) ? f.oldSlugs : [])].filter((x) => x && x !== slug);
            return { ...normalise({ ...f, slug }, 'film6tv', libraryId, cdnHost), aliases, panelFeatured: Boolean(f.featured), featuredOrder: Number(f.featuredOrder) || 0 };
          })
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
          // Only real awards become a badge: "Official Selection" is not shown
          // on FILM6 (Francois, 16 Dec). A badge typed in the admin still shows.
          laurels: [w.award].filter((a) => a && !/official\s*selection/i.test(a)),
          edition: 'WAIMF 2026',
          category: WINNERS_ROW,
          featured: i < 5,
        },
        'waimf',
        libraryId,
      ),
    )
    .map((w, i) => ({ ...w, rank: i }));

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

  // A Bunny film that is a WAIMF winner becomes ONE film: the winner's title,
  // filmmaker and award, playing from Bunny. Anything the panel changed on
  // the film (synopsis, its own row, featured) still wins.
  const merged = new Set();
  for (const f of panelFilms) {
    if (f.provider !== 'bunny') continue;
    f.title = cleanTitle(f.title);
    const key = titleKey(f.title);
    const winner =
      key.length >= 3 &&
      winners.find((w) => !merged.has(w.id) && (titleKey(w.title) === key || titleKey(w.title).startsWith(key)));
    if (!winner) continue;
    merged.add(winner.id);
    // The title typed in the panel wins (Francois edits them); the winner only
    // lends what the film lacks: filmmaker, award, edition.
    // The panel film keeps its own (title) address.
    f.by = f.by || winner.by;
    f.laurels = f.laurels.length ? f.laurels : winner.laurels;
    f.edition = f.edition || winner.edition;
    if (f.category === BUNNY_IMPORT_ROW) f.category = WINNERS_ROW;
    f.featured = f.featured || winner.featured;
    f.rank = winner.rank;
    // Kept as a fallback poster if the Bunny cover cannot be loaded.
    f.youtubeId = f.youtubeId || winner.youtubeId;
  }
  // An automatic row made into a normal row in the panel (autoRowsOff) no
  // longer adds its own films; the winners still lend their details to the
  // matching Bunny films above.
  const off = Array.isArray(settings.autoRowsOff) ? settings.autoRowsOff : [];
  // A winner hidden in the panel stays out of the automatic row; it still
  // lent its award to a visible Bunny copy above (an old hidden duplicate of
  // a re-uploaded film used to block that - Francois, 10 Dec).
  const remainingWinners = off.includes(WINNERS_ROW) ? [] : winners.filter((w) => !merged.has(w.id) && !isHidden(w.title));
  const autoOriginals = off.includes(ORIGINALS_ROW) ? [] : originals;

  const all = [...panelFilms, ...remainingWinners, ...autoOriginals].filter((f) => f.title && f.player);

  // One film per slug: a WAIMF winner later added in the panel shows once.
  const seen = new Set();
  const films = all.filter((f) => (seen.has(f.slug) ? false : seen.add(f.slug)));

  // "About the film" written in the panel for the winners and Originals
  // (FILM6 TV > About the film). A catalogue film's own Synopsis comes first.
  const synopses = settings.synopses && typeof settings.synopses === 'object' ? settings.synopses : {};
  for (const f of films) {
    const text = synopses[f.slug];
    if (text && !(f.source === 'film6tv' && f.synopsis)) f.synopsis = text;
  }

  // Rows: the panel's order first, then the automatic rows.
  const order = [...(settings.rowOrder || []), WINNERS_ROW, ORIGINALS_ROW];
  const groups = new Map();
  for (const f of films) {
    if (!groups.has(f.category)) groups.set(f.category, []);
    groups.get(f.category).push(f);
  }
  // The winners row keeps the award order (Grand Prix first), whether a film
  // plays from Bunny or YouTube.
  if (groups.has(WINNERS_ROW)) {
    groups.get(WINNERS_ROW).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  }
  const ordered = [];
  for (const name of order) if (groups.has(name)) ordered.push([name, groups.get(name)]), groups.delete(name);
  for (const entry of groups) ordered.push(entry);
  // Rows hidden in the panel are left out; rows renamed there show their new
  // name (the automatic rows can only be renamed this way).
  const hidden = new Set(settings.hiddenRows || []);
  const labels = settings.rowLabels || {};
  const rows = ordered.filter(([name]) => !hidden.has(name)).map(([name, list]) => [labels[name] || name, list]);
  for (const f of films) {
    f.categoryLabel = labels[f.category] || f.category;
    f.inHiddenRow = hidden.has(f.category);
  }

  // Featured in the header: the films ticked "Featured" in the panel (Pages >
  // FILM6 TV) and only those, in award order - tick one film and the header
  // shows just that film. Nothing ticked: the top WAIMF winners.
  const byRank = (a, b) => (a.rank ?? 999) - (b.rank ?? 999);
  // The panel's order (arrows in the Featured view) first; films never
  // ordered there follow, by festival rank.
  const byFeatured = (a, b) => (a.featuredOrder || 9999) - (b.featuredOrder || 9999) || byRank(a, b);
  const ticked = films.filter((f) => f.panelFeatured).sort(byFeatured);
  const featured = (ticked.length ? ticked : films.filter((f) => f.featured && !f.inHiddenRow).sort(byRank)).slice(0, 6);

  return { films, rows, featured: featured.length ? featured : films.slice(0, 1), settings };
};
