"use client";

import "quill/dist/quill.snow.css";
import { useParams } from "next/navigation";
import Image from "next/image";
import { CiCalendar } from "react-icons/ci";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Loading from "@/components/faq/Loading";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import slugify from "slugify";
import { API_BASE_URL } from "@/utils/backend";
import { playerSrc } from "@/utils/youtube";
import ListenBar from "@/components/News/ListenBar";
import { FaInstagram, FaTiktok, FaXTwitter, FaYoutube } from "react-icons/fa6";
import { useFooterData, socialLink } from "@/components/V2/useFooterData";

const extractYouTubeId = (url) => {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  return match ? match[1] : "";
};

// The article's video: a YouTube link, or a Bunny Stream link (the "Video
// play URL" player.mediadelivery.net/play/... or the embed link).
const articleVideoSrc = (url) => {
  const value = String(url || "").trim();
  if (!value) return "";
  const yt = extractYouTubeId(value);
  if (yt) return playerSrc(`https://www.youtube.com/embed/${yt}`);
  const bunny = value.match(/(?:player|iframe)\.mediadelivery\.net\/(?:play|embed)\/(\d+)\/([0-9a-f-]{36})/i);
  return bunny ? `https://iframe.mediadelivery.net/embed/${bunny[1]}/${bunny[2]}?autoplay=false&preload=true&responsive=true` : "";
};

// The page title is already the article's <h1>. Editor bodies often repeat it
// as an <h1> of their own, which leaves two competing top-level headings on the
// page, so anything the editor marked as h1 is rendered one level down.
const demoteInBodyHeadings = (html) =>
  String(html || "")
    .replace(/<h1(\s|>)/gi, "<h2$1")
    .replace(/<\/h1>/gi, "</h2>");

const OWN_SITE = /^https?:\/\/(?:www\.)?film6\.ai/i;

// Links pasted into the editor arrive as absolute film6.ai URLs carrying
// target="_blank", so following an in-article link - a jury member's name, say -
// opened a whole new tab and reloaded the site in it. Read eight jury profiles
// and you have eight tabs. Only links that leave film6.ai keep their new tab.
const keepInternalLinksInTab = (html) =>
  String(html || "").replace(/<a\s[^>]*>/gi, (tag) => {
    const href = (tag.match(/href\s*=\s*["']([^"']*)["']/i) || [])[1] || "";
    if (!OWN_SITE.test(href) && !href.startsWith("/")) return tag;

    const path = href.replace(OWN_SITE, "") || "/";
    return tag
      .replace(/\s(?:target|rel)\s*=\s*["'][^"']*["']/gi, "")
      .replace(/href\s*=\s*["'][^"']*["']/i, `href="${path}"`);
  });

const articleBody = (html) => keepInternalLinksInTab(demoteInBodyHeadings(html));

const splitContentInHalf = (html) => {
  if (!html) return { first: "", second: "" };

  const mid = Math.floor(html.length / 2);
  const closingTagIndex = html.indexOf(">", mid);

  if (closingTagIndex === -1) {
    return { first: html, second: "" };
  }

  const splitAt = closingTagIndex + 1;
  return {
    first: html.slice(0, splitAt),
    second: html.slice(splitAt),
  };
};

const BlogDetail = () => {
  const { title } = useParams();

  const headingRef = useRef(null);
  const [title2, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [alt, setAlt] = useState("");
  const [article, setArticle] = useState([]);
  const [singleBlog, setSingleBlog] = useState(null);
  const [loading, setLoading] = useState(true);
// FILM6's own social accounts (panel Footer record), as white icons for the
  // dark V2 page - the old coloured images linked to the networks' home pages.
  const footer = useFooterData();
  const icons = [
    { Icon: FaInstagram, label: "Instagram", link: socialLink(footer, "instagram") },
    { Icon: FaTiktok, label: "TikTok", link: socialLink(footer, "tiktok") },
    { Icon: FaYoutube, label: "YouTube", link: socialLink(footer, "youtube") },
    { Icon: FaXTwitter, label: "X", link: socialLink(footer, "twitter") },
  ];

  const currentIndex = article.findIndex(
    (b) =>
      slugify(b?.title || "", { lower: true, strict: true, locale: "en" }) ===
      decodeURIComponent(title),
  );
  const prevBlog = currentIndex > 0 ? article[currentIndex - 1] : null;
  const nextBlog =
    currentIndex < article.length - 1 ? article[currentIndex + 1] : null;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await axios.get(
          `${API_BASE_URL}/news/getnews`,
        );
        const homeData = data.news[0];
        if (homeData) {
          setTitle(homeData.title || "");
          setImage(homeData.bgImage || "");
          setAlt(homeData.alt || "News background image");
        }
      } catch (error) { }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const { data } = await axios.get(
          `${API_BASE_URL}/blog/getblog`,
        );
        if (data.blogs?.length) {
          setArticle(data.blogs);
        }
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
  }, []);

  useEffect(() => {
    if (!title || !article.length) return;

    const blog = article.find(
      (b) => slugify(b?.title || "", { lower: true, strict: true }) === title,
    );
    setSingleBlog(blog || null);
  }, [title, article]);

  // Opening an article used to land on the shared NEWS banner, which says
  // nothing about the article you clicked - the headline sat just under the
  // fold. Worse, two things fought over the position: Next scrolls a nested
  // route into view (~734px down) and the page then yanked it back to 0. That
  // round trip was the visible jump. Put the headline at the top instead, and
  // hold it there while the banner's video loads and pushes the page around.
  // Any real scroll input from the reader wins immediately.
  useEffect(() => {
    if (!singleBlog || !headingRef.current) return;

    let settling = true;
    const release = () => {
      settling = false;
    };
    const events = ["wheel", "touchstart", "keydown"];
    events.forEach((e) =>
      window.addEventListener(e, release, { passive: true, once: true }),
    );

    const hold = (ticks) => {
      if (!settling || !headingRef.current) return;
      headingRef.current.scrollIntoView({ block: "start" });
      if (ticks > 0) requestAnimationFrame(() => hold(ticks - 1));
    };
    hold(12);
    const afterMedia = setTimeout(() => hold(0), 400);

    return () => {
      settling = false;
      clearTimeout(afterMedia);
      events.forEach((e) => window.removeEventListener(e, release));
    };
  }, [singleBlog]);

  if (loading) return <Loading />;

  if (!singleBlog) {
    return (
      <div className="bg-ink text-white/70 text-center pt-40 pb-24 font-body">Article not found.</div>
    );
  }

  return (
    // FILM6 V2: the article opens straight on its own title and cover (no
    // shared News banner on top), on the dark reading layout - see .v2-article
    // in globals.css for how the editor's hard-coded colours are overridden.
    <div className="v2-article bg-ink text-white pt-[104px]">
      <div className=" relative grid lg:grid-cols-[65%_33%] max-md:grid-cols-1 md:gap-8 px-4 sm:px-6 lg:px-20 mt-8">
        <div>
          {/* scroll-mt clears the 72px navbar, which overlays rather than
              occupies space, so a plain scroll-to-top would hide the headline */}
          <h1
            ref={headingRef}
            className="font-display text-[32px] sm:text-[44px] font-semibold leading-[1.08] text-white pb-6 scroll-mt-24"
          >
            {singleBlog.title}
          </h1>

          {singleBlog.image && (
            <div className="mb-6">
              <Image
                width={500}
                height={370}
                src={singleBlog.image}
                alt={singleBlog.title || "Blog image"}
                className="w-full h-auto rounded-[18px] border border-white/10"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 justify-between">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <p className="text-white/50 font-body text-[13px] uppercase tracking-[0.16em]">Author</p>
                <p className="text-white font-body">{singleBlog.author}</p>
              </div>
              <div className="flex items-center gap-2">
                <CiCalendar size={18} />
                <p className="text-sm text-white/60 font-body">
                  {singleBlog.date}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {icons.map((icon, ind) => (
                <a
                  key={ind}
                  href={icon.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <icon.Icon className="h-[20px] w-[20px] text-white/60 hover:text-white transition-colors" aria-label={icon.label} />
                </a>
              ))}
            </div>
          </div>

          <div className="pb-12 pt-6">
            {/* The article read aloud - Francois, 17 Nov: under the picture
                and date, just above where the text starts. */}
            <ListenBar
              title={singleBlog.title}
              html={singleBlog.content}
              accent="#69BDE9"
            />
            {articleVideoSrc(singleBlog.youtubeUrl) ? (
              (() => {
                const { first, second } = splitContentInHalf(
                  articleBody(singleBlog.content),
                );
                return (
                  <>
                    <div
                      className="blog-content ql-editor"
                      dangerouslySetInnerHTML={{ __html: first }}
                    />

                    {/* Video (YouTube or Bunny) - middle of the article */}
                    <div className="my-8">
                      <div
                        className="relative w-full"
                        style={{ paddingBottom: "56.25%" }}
                      >
                        <iframe
                          className="absolute top-0 left-0 w-full h-full rounded-lg"
                          src={articleVideoSrc(singleBlog.youtubeUrl)}
                          title={singleBlog.title || "Video"}
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    </div>

                    <div
                      className="blog-content ql-editor"
                      dangerouslySetInnerHTML={{ __html: second }}
                    />
                  </>
                );
              })()
            ) : (
              <div
                className="blog-content ql-editor"
                dangerouslySetInnerHTML={{
                  __html: articleBody(singleBlog.content),
                }}
              />
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="mb-12">
          <div className=" sticky top-[100px] rounded-[18px] border border-white/10 bg-panel px-6 max-sm:px-3 max-sm:mt-6">
            <h2 className="pt-6 pb-6 text-xl font-display font-semibold text-white">
              Latest Articles
            </h2>
            {[...article]
              .filter((blog) => blog.title !== singleBlog.title) // exclude the current blog
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .slice(0, 3)
              .map((blog, ind) => (
                <Link
                  href={`/news/${slugify(blog.title || "", {
                    lower: true,
                    strict: true,
                  })}`}
                  key={ind}
                >
                  <div className="hover:scale-105 transition-all duration-300 cursor-pointer flex items-center gap-4 font-sans mb-6">
                    <Image
                      width={100}
                      height={140}
                      src={blog.image}
                      alt={blog.title || "Latest blog image"}
                      className="max-w-40 max-h-24 rounded-sm object-cover"
                    />
                    <div>
                      <h2 className="text-sm text-white font-body font-medium">
                        {blog.title}
                      </h2>
                      <p className="text-white/50 font-body text-sm pt-1.5">
                        {blog.date}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </div>
      <div className="flex justify-center items-center gap-8 mt-0 md:mt-12 pb-16">
        {prevBlog && (
          <Link
            href={`/news/${slugify(prevBlog.title, {
              lower: true,
              strict: true,
            })}`}
            aria-label="Previous Article"
            className="flex items-center gap-2 rounded-full border border-white/15 bg-panel px-5 py-3 font-body text-white transition-colors hover:border-white/50 group"
          >
            <FaArrowLeft className="text-white/60 group-hover:text-white transition" />
            <span className="font-semibold">Previous</span>
          </Link>
        )}

        {nextBlog && (
          <Link
            href={`/news/${slugify(nextBlog.title, {
              lower: true,
              strict: true,
            })}`}
            aria-label="Next Article"
            className="flex items-center gap-2 rounded-full border border-white/15 bg-panel px-5 py-3 font-body text-white transition-colors hover:border-white/50 group"
          >
            <span className="font-semibold">Next</span>
            <FaArrowRight className="text-white/60 group-hover:text-white transition" />
          </Link>
        )}
      </div>
    </div>
  );
};

export default BlogDetail;
