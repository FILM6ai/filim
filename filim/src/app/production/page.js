"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import Loading from "@/components/faq/Loading";
import { API_BASE_URL } from "@/utils/backend";
import PageHeroV2 from "@/components/V2/PageHeroV2";
import { Button, ArrowIcon } from "@/components/V2/ui";
import { FeatureSplit, FeatureVideo, BannerV2, PresentFilmBand } from "@/components/V2/HomeSections";

// PRODUCTION (FILM6 V2). The panel's Production record ("services" in the
// API) in the new look. The upcoming productions showcase - horizontal and
// vertical formats, from the V2 brief - is the next step and comes with its
// own list in the panel.
export default function ProductionPage() {
  const [page, setPage] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/service/getservice`)
      .then(({ data }) => setPage(data?.services?.[0] || {}))
      .catch(() => setPage({}));
  }, []);

  if (!page) return <Loading />;
  const hero = page.hero || {};

  return (
    <main className="bg-ink text-white">
      <PageHeroV2 eyebrow="Production" title={hero.title} description={hero.description} media={hero.bgImage} alt={hero.alt}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/contact">
            Work with us <ArrowIcon />
          </Button>
        </div>
      </PageHeroV2>
      <FeatureSplit eyebrow="AI production" data={page.advance} />
      <FeatureSplit eyebrow="Full service" data={page.toplist} reverse />
      <FeatureVideo data={page.videos} eyebrow="Production" />
      <FeatureSplit eyebrow="Open source" data={page.robot} />
      <FeatureSplit eyebrow="Interactive" data={page.competate} reverse />
      <BannerV2 data={page.runway} />
      <FeatureVideo data={page.videos2} eyebrow="Create" />
      <PresentFilmBand />
    </main>
  );
}
