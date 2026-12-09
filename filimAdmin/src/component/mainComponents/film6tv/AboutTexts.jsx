"use client";

import axios from "axios";
import React, { useEffect, useState } from "react";
import slugify from "slugify";
import { toast } from "react-toastify";
import { BACKEND_URL } from "@/utils/backend";

// ABOUT THE FILM for the films Watch shows automatically: the WAIMF winners
// (from the festival data) and the FILM6 Originals (the home page videos).
// They are not in the catalogue, so their "About the film" text is written
// here and saved in the FILM6 TV settings (synopses), keyed by the film's
// Watch address. Catalogue films use the Synopsis field of their Edit form.

const WAIMF_API = "https://waimf-backend.vercel.app/api/waimf/getwaimf";
// Same rules as the site (utils/watchCatalog.js), so the keys match.
const slugOf = (title) => slugify(String(title || ""), { lower: true, strict: true });
const cleanTitle = (title) => String(title || "").replace(/\s+post(\s*\d+)?\s*$/i, "").trim();
const titleKey = (title) => cleanTitle(title).toLowerCase().replace(/[^a-z0-9]+/g, "");

const Item = ({ film, saved, base, containerId, reload, catalogueFilm }) => {
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false);
  useEffect(() => setText(saved), [saved]);
  const changed = text.trim() !== saved.trim();

  const save = async () => {
    setBusy(true);
    try {
      await axios.put(`${base}/settings`, { synopsis: { slug: film.slug, text } });
      toast.success(`"${film.title}" saved`, { containerId });
      await reload();
    } catch {
      toast.error("Could not save", { containerId });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-gray-300 bg-white p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="font-medium text-black">
          {film.title}
          <span className="ml-2 text-xs font-normal text-gray-500">{film.note}</span>
        </div>
        <a href={`https://film6.ai/watch/${film.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-700 underline">
          View page
        </a>
      </div>
      {catalogueFilm ? (
        <p className="mt-2 text-sm text-gray-600">
          This film is also in the catalogue above and its Synopsis is filled in there, so that text is shown. Edit it with the
          film&apos;s Edit button.
        </p>
      ) : (
        <>
          <textarea
            className="mt-2 w-full border border-black px-3 py-2 text-sm text-black outline-0"
            rows={3}
            maxLength={5000}
            placeholder={film.fallback || "Empty = \"More about this film soon.\""}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={save}
              disabled={!changed || busy}
              className="bg-yellow-400 px-4 py-1.5 text-sm font-semibold text-black disabled:opacity-40"
            >
              {busy ? "Saving..." : "Save"}
            </button>
            {changed && <span className="text-xs text-gray-500">Not saved yet</span>}
          </div>
        </>
      )}
    </div>
  );
};

const AboutTexts = ({ films, settings, base, containerId, reload }) => {
  const [list, setList] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.allSettled([axios.get(WAIMF_API), axios.get(`${BACKEND_URL}/api/home/gethome`)]).then(([w, h]) => {
      const items = w.status === "fulfilled" ? w.value.data?.waimf?.[0]?.filmmakers?.items || [] : [];
      const winners = items
        .filter((i) => i?.film && i?.youtubeUrl)
        .map((i) => ({ title: String(i.film).trim(), slug: slugOf(i.film), note: [i.award, i.filmmaker].filter(Boolean).join(" · ") }));
      const home = h.status === "fulfilled" ? h.value.data?.home?.[0] : null;
      const originals = [home?.videos, home?.videos2]
        .filter((v) => v?.youtubeUrl && v?.title)
        .map((v) => ({ title: String(v.title).trim(), slug: slugOf(v.title), note: "FILM6 Original", fallback: v.description || "" }));
      if (w.status !== "fulfilled") setError(true);
      setList([...winners, ...originals]);
    });
  }, []);

  const synopses = settings?.synopses || {};
  // A catalogue film (e.g. a winner uploaded to Bunny) with its own Synopsis
  // takes priority on the site, as in watchCatalog.js.
  const catalogueWithText = (film) => {
    const key = titleKey(film.title);
    return films.find((f) => {
      if (!String(f.synopsis || "").trim()) return false;
      const k = titleKey(f.title);
      return slugOf(f.title) === film.slug || (f.provider === "bunny" && k.length >= 3 && (key === k || key.startsWith(k)));
    });
  };

  return (
    <div className="mt-8 border border-yellow-400 p-4">
      <h2 className="font-semibold text-black">ABOUT THE FILM - WAIMF WINNERS &amp; FILM6 ORIGINALS</h2>
      <p className="mb-4 mt-1 text-sm text-gray-600">
        The &quot;About the film&quot; text on each film&apos;s page (More info). For films in the catalogue above, use the Synopsis
        field in their Edit form. The festival winners and the FILM6 Originals are added to Watch automatically, so their text is
        written here.
      </p>
      {error && <p className="mb-3 text-sm text-red-600">Could not load the WAIMF winners list - refresh the page to try again.</p>}
      {!list ? (
        <p className="text-sm text-black">Loading...</p>
      ) : !list.length ? (
        <p className="text-sm text-black">No automatic film.</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((film) => (
            <Item
              key={film.slug}
              film={film}
              saved={String(synopses[film.slug] || "")}
              base={base}
              containerId={containerId}
              reload={reload}
              catalogueFilm={catalogueWithText(film)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AboutTexts;
