'use client';

import { useEffect, useState } from 'react';
import Loading from '@/components/faq/Loading';
import {
  Hero,
  Edition,
  Winners,
  Selection,
  Awards,
  Jury,
  Gallery,
  Rules,
  Pill,
  LatestNews,
  HomeVideo,
} from '@/components/Waimf/Sections';
import axios from 'axios';
import { API_BASE_URL } from '@/utils/backend';
import { fetchWaimf } from '@/utils/waimf';

// waimf.org front page = the current edition (2027 since 4 Nov 2026).
//
// It carries a condensed version of every section, each one linking through to
// its own page. Sections render nothing when empty, so the page shortens itself
// rather than showing headings with nothing underneath.
export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    // The news block is extra: if the articles fail to load, the rest of the
    // page still shows, just without it.
    axios
      .get(`${API_BASE_URL}/blog/getblog`)
      .then(({ data }) => setArticles(Array.isArray(data?.blogs) ? data.blogs : []))
      .catch((error) => console.error('Error loading news:', error));

    fetchWaimf()
      .then(setData)
      .catch((error) => console.error('Error loading WAIMF:', error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <div>
      <Hero hero={data?.hero} />
      <Edition edition={data?.edition} />
      {/* The three newest articles straight after the edition text, so the
          scroll goes text -> pictures -> lists rather than text -> lists
          (Francois, 4 Nov). */}
      <LatestNews articles={articles} count={3} action={<Pill href='/news'>All news</Pill>} />
      {/* Video player just above Top Filmmakers (Francois, 13 Dec). */}
      <HomeVideo video={data?.homeVideo} />
      {/* No "All winners" button: the winning films play right here. */}
      <Winners filmmakers={data?.filmmakers} />
      {/* Awards and Jury come before the films - Francois's order. */}
      <Awards awards={data?.awards} />
      {/* Articles 4-6, above the jury; 1-3 sit under the edition text. */}
      <LatestNews
        articles={articles}
        skip={3}
        eyebrow='News'
        title='MORE WAIMF NEWS'
        action={<Pill href='/news'>All news</Pill>}
      />
      <Jury jurors={data?.jurors} />
      <Selection
        selection={data?.selection}
        finalistsOnly
        action={<Pill href='/selection'>Full official selection</Pill>}
      />
      {/* Rules before the gallery (Francois, 7 Nov). */}
      <Rules rules={data?.rules} limit={3} />
      <Gallery
        gallery={data?.gallery}
        placeholders={8}
        action={<Pill href='/gallery'>All photographs</Pill>}
      />
      {/* No contact band here: Contact is in the menu and the footer (Francois, 4 Nov). */}
    </div>
  );
}
