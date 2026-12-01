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
import { useSiteText } from "@/components/V2/useSiteText";
import { Button, ArrowIcon } from "@/components/V2/ui";
import { FeatureSplit, FeatureVideo, BannerV2 } from "@/components/V2/HomeSections";

// FESTIVAL (FILM6 V2). Same content and order as before - Festival Awards
// (from the WAIMF back end), Summary, then the Jury, as Francois set on
// 23 Nov - in the new dark design. The sections' "Learn More" popups from the
// panel open in the V2 popup. Summary sits on the panel-grey band so the
// sections still alternate.
export default function FestivalPage() {
  const [f, setF] = useState(null);

  const { t, ready } = useSiteText("festival");
  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/festival/getfestival`)
      .then(({ data }) => setF(data?.festival?.[0] || {}))
      .catch(() => setF({}));
  }, []);

  if (!f || !ready) return <Loading />;
  const hero = f.hero || {};

  return (
    <main className="bg-ink text-white">
      <PageHeroV2 eyebrow={t("heroEyebrow", "WAIMF Festival")} title={hero.title} description={hero.description} media={hero.bgImage} alt={hero.alt}>
        <div className="mt-8 flex flex-wrap gap-3">
          {hero.button && hero.link && (
            <Button href={hero.link}>
              {hero.button} <ArrowIcon />
            </Button>
          )}
          {t("button2Text", "waimf.org") && (
            <Button href={t("button2Link", "https://www.waimf.org")} variant="secondary">
              {t("button2Text", "waimf.org")}
            </Button>
          )}
        </div>
      </PageHeroV2>

      <FeatureSplit eyebrow={t("advanceEyebrow", "WAIMF")} data={f.advance} />
      <FeatureSplit eyebrow={t("toplistEyebrow", "Next edition")} data={f.toplist} reverse />
      <FeatureVideo data={f.videos} eyebrow={t("videosEyebrow", "WAIMF")} />
      <FeatureSplit eyebrow={t("robotEyebrow", "Selection")} data={f.robot} />
      <FeatureVideo data={f.videos3} eyebrow={t("videos3Eyebrow", "WAIMF")} />
      <FeatureSplit eyebrow={t("competateEyebrow", "Awards")} data={f.competate} reverse />
      <FeatureVideo data={f.videos4} eyebrow={t("videos4Eyebrow", "Winners")} />

      <FestivalAwards dark />
      <Glossary dark mainTitle={f.glossary?.mainTitle} subtitle={f.glossary?.subtitle} items={f.glossary?.items} />
      <JurorPhotos mainTitle={f.jurors?.mainTitle} items={f.jurors?.items} />
      <GalleryPhotos mainTitle={f.gallery?.mainTitle} images={f.gallery?.images} />

      <FeatureVideo data={f.videos2} eyebrow={t("videos2Eyebrow", "Winners")} />
      <BannerV2 data={f.runway} />
    </main>
  );
}
