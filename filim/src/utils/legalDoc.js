import { API_BASE_URL } from '@/utils/backend';

// Terms / Privacy / Copyright as saved in the admin (Pages > Legal pages).
// Re-read at most once a minute; if the backend cannot be reached or sends
// something unusable, the page shows the text bundled with the site
// (src/content/legal/*.json, FILM6's 3 Dec 2026 version).
const usable = (d) => d && typeof d.title === 'string' && d.title && Array.isArray(d.intro) && Array.isArray(d.sections);

export const getLegalDoc = async (key, fallback) => {
  try {
    const res = await fetch(`${API_BASE_URL}/legal/${key}`, { next: { revalidate: 60 } });
    if (res.ok) {
      const data = await res.json();
      if (usable(data?.doc)) return data.doc;
    }
  } catch {
    // fall through to the bundled text
  }
  return fallback;
};

export default getLegalDoc;
