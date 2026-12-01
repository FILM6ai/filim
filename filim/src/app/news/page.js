"use client";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import axios from "axios";
import slugify from "slugify";
import Loading from "@/components/faq/Loading";
import { API_BASE_URL } from "@/utils/backend";
import PageHeroV2 from "@/components/V2/PageHeroV2";
import { useSiteText } from "@/components/V2/useSiteText";
import { Container, ArrowIcon } from "@/components/V2/ui";
import { FeatureVideo } from "@/components/V2/HomeSections";

// NEWS (FILM6 V2): the newest article as a large featured card, the rest in
// a framed grid, and the page's video (if one is set in the panel) after the
// first six. Header text, picture and video all still come from the panel's
// News record; the articles from the Blogs list.

const articleTime = (a) => {
  const t = Date.parse(a?.date || "");
  return Number.isFinite(t) ? t : Date.parse(a?.createdAt || "") || 0;
};

const hrefOf = (a) => `/news/${slugify(a?.title || "", { lower: true, strict: true })}`;

// A plain-text opening for the featured card, from the article's HTML.
const excerpt = (html, max = 240) => {
  const text = String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, text.lastIndexOf(" ", max))}…` : text;
};

const Card = ({ a }) => (
  <Link href={hrefOf(a)} className="group overflow-hidden rounded-[20px] border border-white/10 bg-panel transition-colors hover:border-white/25">
    <div className="aspect-video overflow-hidden bg-black">
      {a.image && (
        <img src={a.image} alt={a.title || ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
      )}
    </div>
    <div className="p-6">
      <div className="font-body text-[12px] uppercase tracking-[0.18em] text-ice">{a.date}</div>
      <h3 className="mt-3 font-display text-[20px] font-semibold leading-snug text-white line-clamp-3">{a.title}</h3>
    </div>
  </Link>
);

const NewsPage = () => {
  const [page, setPage] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t, ready } = useSiteText("news");

  useEffect(() => {
    Promise.allSettled([axios.get(`${API_BASE_URL}/news/getnews`), axios.get(`${API_BASE_URL}/blog/getblog`)]).then(
      ([newsRes, blogRes]) => {
        setPage(newsRes.status === "fulfilled" ? newsRes.value.data?.news?.[0] || {} : {});
        setArticles(blogRes.status === "fulfilled" ? blogRes.value.data?.blogs || [] : []);
        setLoading(false);
      },
    );
  }, []);

  if (loading || !ready) return <Loading />;

  const sorted = [...articles].filter((a) => a?.title).sort((a, b) => articleTime(b) - articleTime(a));
  const [lead, ...rest] = sorted;
  const firstSix = rest.slice(0, 6);
  const others = rest.slice(6);
  const video = page?.videos || {};

  return (
    <main className="bg-ink text-white">
      <PageHeroV2 eyebrow={t("heroEyebrow", "News")} title={page?.title || "News & Articles"} description={page?.description} media={page?.bgImage} alt={page?.alt} />

      {lead && (
        <section className="py-10 lg:py-14">
          <Container>
            <Link href={hrefOf(lead)} className="group grid overflow-hidden rounded-[24px] border border-white/10 bg-panel transition-colors hover:border-white/25 lg:grid-cols-[1.25fr_1fr]">
              <div className="aspect-video overflow-hidden bg-black lg:aspect-auto">
                {lead.image && (
                  <img src={lead.image} alt={lead.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                )}
              </div>
              <div className="flex flex-col justify-center p-8 lg:p-12">
                <div className="font-body text-[12px] font-semibold uppercase tracking-[0.2em] text-ice">Latest · {lead.date}</div>
                <h2 className="mt-4 font-display text-[28px] font-semibold leading-[1.1] sm:text-[36px]">{lead.title}</h2>
                <p className="mt-4 font-body text-[15px] leading-[1.7] text-white/65 line-clamp-4">{excerpt(lead.content)}</p>
                <span className="mt-7 inline-flex items-center gap-2 font-body text-[14px] font-semibold text-white group-hover:text-ice">
                  Read the article <ArrowIcon />
                </span>
              </div>
            </Link>
          </Container>
        </section>
      )}

      {firstSix.length > 0 && (
        <section className="pb-10 lg:pb-14">
          <Container>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {firstSix.map((a, i) => (
                <Card key={a._id || i} a={a} />
              ))}
            </div>
          </Container>
        </section>
      )}

      <FeatureVideo data={video} eyebrow={t("videoEyebrow", "Video")} />

      {others.length > 0 && (
        <section className="pb-20 pt-4">
          <Container>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((a, i) => (
                <Card key={a._id || i} a={a} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </main>
  );
};

export default NewsPage;
