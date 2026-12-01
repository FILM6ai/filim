"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import Loading from "@/components/faq/Loading";
import { API_BASE_URL } from "@/utils/backend";
import PageHeroV2 from "@/components/V2/PageHeroV2";
import { useSiteText } from "@/components/V2/useSiteText";
import { Container, SectionTitle, Button, ArrowIcon, PlayIcon } from "@/components/V2/ui";
import { FeatureSplit, FeatureVideo, PresentFilmBand, PlayerOverlay } from "@/components/V2/HomeSections";

// STUDIO (FILM6 V2). Keeps the studio's own content from the panel (Studio
// record) in the new look, plus the CREATOR SPACE button from the V2 brief.
// ⚠ The panel's field names do not match what they show: `competate` is the
// 2nd split section, `toplist2` the 3rd, `competate2` the 4th - kept in the
// same order as the old page.
export default function StudioPage() {
  const [studio, setStudio] = useState(null);
  const [playing, setPlaying] = useState("");

  const { t, ready } = useSiteText("studio");
  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/studio/getstudio`)
      .then(({ data }) => setStudio(data?.studio?.[0] || {}))
      .catch(() => setStudio({}));
  }, []);

  if (!studio || !ready) return <Loading />;

  const hero = studio.hero || {};
  const advance = studio.advance || {};
  const cards = [studio.card1, studio.card2, studio.card3, studio.card4, studio.card5, studio.card6].filter(
    (c) => c && (c.catogryImage || c.description),
  );

  return (
    <main className="bg-ink text-white">
      <PageHeroV2 eyebrow={t("heroEyebrow", "Studio")} title={hero.title} description={hero.description} media={hero.bgImage} alt={hero.alt}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href={t("button1Link", "/creators")}>
            {t("button1Text", "Creator Space")} <ArrowIcon />
          </Button>
          {t("button2Text", "Our productions") && (
            <Button href={t("button2Link", "/production")} variant="secondary">
              {t("button2Text", "Our productions")}
            </Button>
          )}
        </div>
      </PageHeroV2>

      {advance.title && (
        <section className="py-12 lg:py-16">
          <Container>
            <SectionTitle eyebrow={t("universesEyebrow", "FILM6 Studio")} title={String(advance.title).trim()} sub={advance.description} align="center" />
          </Container>
        </section>
      )}

      {cards.length > 0 && (
        <section className="py-10 lg:py-14">
          <Container>
            {studio.card1?.mainTitle && (
              <h2 className="mx-auto mb-10 max-w-[24ch] text-center font-display text-[28px] font-semibold leading-tight sm:text-[38px]">
                {studio.card1.mainTitle}
              </h2>
            )}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-5">
              {cards.map((card, i) => {
                const body = (
                  <>
                    {card.catogryImage && (
                      <img src={card.catogryImage} alt={card.description || ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
                      <div>
                        <div className="font-body text-[11px] font-semibold uppercase tracking-[0.22em] text-ice">Universe {String(i + 1).padStart(2, "0")}</div>
                        <div className="mt-1 font-display text-[18px] font-semibold sm:text-[24px]">{card.description}</div>
                      </div>
                      {card.youtubeUrl && (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ice text-ink">
                          <PlayIcon className="h-4 w-4 translate-x-0.5" />
                        </span>
                      )}
                    </div>
                  </>
                );
                const cls = "group relative block aspect-[4/5] overflow-hidden rounded-[20px] border border-white/10 bg-panel text-left";
                return card.youtubeUrl ? (
                  <button key={i} type="button" className={cls} onClick={() => setPlaying(card.youtubeUrl)} aria-label={`Play ${card.description || "video"}`}>
                    {body}
                  </button>
                ) : (
                  <div key={i} className={cls}>
                    {body}
                  </div>
                );
              })}
            </div>
          </Container>
        </section>
      )}

      <FeatureVideo data={studio.videos} eyebrow={t("videosEyebrow", "Studio")} />
      <FeatureSplit eyebrow={t("toplistEyebrow", "Studio")} data={studio.toplist} />
      <FeatureSplit eyebrow={t("competateEyebrow", "Worlds")} data={studio.competate} reverse />
      <FeatureSplit eyebrow={t("toplist2Eyebrow", "Genres")} data={studio.toplist2} />
      <FeatureVideo data={studio.videos2} eyebrow={t("videos2Eyebrow", "Create")} />
      <FeatureSplit eyebrow={t("competate2Eyebrow", "Open source")} data={studio.competate2} reverse />
      <FeatureSplit eyebrow={t("toplist3Eyebrow", "Science fiction")} data={studio.toplist3} />
      <FeatureSplit eyebrow={t("competate3Eyebrow", "Animation")} data={studio.competate3} reverse />
      <PresentFilmBand />
      {playing && <PlayerOverlay youtubeUrl={playing} onClose={() => setPlaying("")} />}
    </main>
  );
}
