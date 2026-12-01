"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import Loading from "@/components/faq/Loading";
import Glossary from "@/components/Home/Glossary";
import GalleryPhotos from "@/components/Home/GalleryPhotos";
import JurorPhotos from "@/components/Home/JurorPhotos";
import FestivalAwards from "@/components/Home/FestivalAwards";
import { API_BASE_URL } from "@/utils/backend";
import PageHeroV2 from "@/components/V2/PageHeroV2";
import { Button, ArrowIcon } from "@/components/V2/ui";
import { FeatureSplit, FeatureVideo, BannerV2 } from "@/components/V2/HomeSections";

// FESTIVAL (FILM6 V2). Same content and order as before - Festival Awards
// (from the WAIMF back end), Summary, then the Jury, as Francois set on
// 23 Nov - in the new dark design. The sections' "Learn More" popups from the
// panel open in the V2 popup. Summary sits on the panel-grey band so the
// sections still alternate.
export default function FestivalPage() {
  const [f, setF] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/festival/getfestival`)
      .then(({ data }) => setF(data?.festival?.[0] || {}))
      .catch(() => setF({}));
  }, []);

  if (!f) return <Loading />;
  const hero = f.hero || {};

  return (
    <main className="bg-ink text-white">
      <PageHeroV2 eyebrow="WAIMF Festival" title={hero.title} description={hero.description} media={hero.bgImage} alt={hero.alt}>
        <div className="mt-8 flex flex-wrap gap-3">
          {hero.button && hero.link && (
            <Button href={hero.link}>
              {hero.button} <ArrowIcon />
            </Button>
          )}
          <Button href="https://www.waimf.org" variant="secondary">
            waimf.org
          </Button>
        </div>
      </PageHeroV2>

      <FeatureSplit eyebrow="WAIMF" data={f.advance} />
      <FeatureSplit eyebrow="Next edition" data={f.toplist} reverse />
      <FeatureVideo data={f.videos} eyebrow="WAIMF" />
      <FeatureSplit eyebrow="Selection" data={f.robot} />
      <FeatureVideo data={f.videos3} eyebrow="WAIMF" />
      <FeatureSplit eyebrow="Awards" data={f.competate} reverse />
      <FeatureVideo data={f.videos4} eyebrow="Winners" />

      <FestivalAwards dark />
      <Glossary dark mainTitle={f.glossary?.mainTitle} subtitle={f.glossary?.subtitle} items={f.glossary?.items} />
      <JurorPhotos mainTitle={f.jurors?.mainTitle} items={f.jurors?.items} />
      <GalleryPhotos mainTitle={f.gallery?.mainTitle} images={f.gallery?.images} />

      <FeatureVideo data={f.videos2} eyebrow="Winners" />
      <BannerV2 data={f.runway} />
    </main>
  );
}
