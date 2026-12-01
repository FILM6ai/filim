'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import Loading from '../components/faq/Loading';
import { API_BASE_URL } from '@/utils/backend';
import {
  HeroV2,
  MarqueeV2,
  PresentFilmBand,
  FeatureSplit,
  FeatureVideo,
  NewsV2,
  BannerV2,
  PlayerOverlay,
} from '@/components/V2/HomeSections';

// FILM6 V2 landing page (Dec 2026, Francois's V2 brief): the filmsai.com look
// - dark, framed, less text - with "Present your film" leading to the Creator
// Portal. Every word and picture still comes from the panel's Home record, so
// nothing about editing the page changes.
export default function Home() {
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState('');

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/home/gethome`)
      .then(({ data }) => setHome(data?.home?.[0] || {}))
      .catch(() => setHome({}))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  const videos = home?.videos || {};
  const featured = videos.youtubeUrl
    ? { title: videos.title, description: videos.description, onPlay: () => setPlaying(videos.youtubeUrl) }
    : null;

  return (
    <main className='bg-ink text-white'>
      <HeroV2 hero={home?.hero} featured={featured} />
      <MarqueeV2 />
      <PresentFilmBand />
      <FeatureSplit eyebrow='FILM6' data={home?.advance} />
      <FeatureSplit eyebrow='Studio' data={home?.toplist} reverse />
      <FeatureVideo data={videos} eyebrow='Production' />
      <FeatureSplit eyebrow='Production' data={home?.robot} />
      <FeatureSplit eyebrow='Festival' data={home?.competate} reverse />
      <FeatureVideo data={home?.videos2} eyebrow='Watch' />
      <NewsV2 />
      <BannerV2 data={home?.runway} />
      {playing && <PlayerOverlay youtubeUrl={playing} onClose={() => setPlaying('')} />}
    </main>
  );
}
