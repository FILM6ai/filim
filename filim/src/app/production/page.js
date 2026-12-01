"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import Loading from "@/components/faq/Loading";
import { API_BASE_URL } from "@/utils/backend";
import PageHeroV2 from "@/components/V2/PageHeroV2";
import { useSiteText } from "@/components/V2/useSiteText";
import { Button, ArrowIcon } from "@/components/V2/ui";
import { FeatureSplit, FeatureVideo, BannerV2, PresentFilmBand } from "@/components/V2/HomeSections";

// PRODUCTION (FILM6 V2). The panel's Production record ("services" in the
// API) in the new look. The upcoming productions showcase - horizontal and
// vertical formats, from the V2 brief - is the next step and comes with its
// own list in the panel.
export default function ProductionPage() {
  const [page, setPage] = useState(null);

  const { t, ready } = useSiteText("production");
  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/service/getservice`)
      .then(({ data }) => setPage(data?.services?.[0] || {}))
      .catch(() => setPage({}));
  }, []);

  if (!page || !ready) return <Loading />;
  const hero = page.hero || {};

  return (
    <main className="bg-ink text-white">
      <PageHeroV2 eyebrow={t("heroEyebrow", "Production")} title={hero.title} description={hero.description} media={hero.bgImage} alt={hero.alt}>
        {t("buttonText", "Work with us") && (
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href={t("buttonLink", "/contact")}>
              {t("buttonText", "Work with us")} <ArrowIcon />
            </Button>
          </div>
        )}
      </PageHeroV2>
      <FeatureSplit eyebrow={t("advanceEyebrow", "AI production")} data={page.advance} />
      <FeatureSplit eyebrow={t("toplistEyebrow", "Full service")} data={page.toplist} reverse />
      <FeatureVideo data={page.videos} eyebrow={t("videosEyebrow", "Production")} />
      <FeatureSplit eyebrow={t("robotEyebrow", "Open source")} data={page.robot} />
      <FeatureSplit eyebrow={t("competateEyebrow", "Interactive")} data={page.competate} reverse />
      <BannerV2 data={page.runway} />
      <FeatureVideo data={page.videos2} eyebrow={t("videos2Eyebrow", "Create")} />
      <PresentFilmBand />
    </main>
  );
}
