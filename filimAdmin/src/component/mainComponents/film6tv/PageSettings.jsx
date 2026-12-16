"use client";

import axios from "axios";
import React, { useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { BACKEND_URL } from "@/utils/backend";

// The FILM6 TV page furniture: headline, the film-maker pitch, the legal slot
// and the Bunny library id.
//
// Separate from the catalogue on purpose - saving a headline should not be able
// to touch a film, and the backend writes these through dotted paths so it
// cannot.
const PageSettings = () => {
  const [hero, setHero] = useState({ title: "", description: "", bgImage: "", alt: "" });
  const [cta, setCta] = useState({ title: "", description: "", buttonText: "", buttonLink: "" });
  const [legalText, setLegalText] = useState("");
  const [bunnyLibraryId, setBunnyLibraryId] = useState("");
  const [bunnyCdnHost, setBunnyCdnHost] = useState("");
  // Write-only: the backend never sends the key back, only whether one is saved.
  const [bunnyApiKey, setBunnyApiKey] = useState("");
  const [hasBunnyKey, setHasBunnyKey] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState("");
  const [loading, setLoading] = useState(true);
  // Only a page that loaded its saved values may be saved: saving the empty
  // form after a failed load blanked the Bunny settings (16 Dec).
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const endpoint = `${BACKEND_URL}/api/film6tv/settings`;
  const containerId = "film6tv-settings";

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axios.get(endpoint);
        const s = data?.film6tv || {};
        setHero({ title: "", description: "", bgImage: "", alt: "", ...(s.hero || {}) });
        setCta({ title: "", description: "", buttonText: "", buttonLink: "", ...(s.cta || {}) });
        setLegalText(s.legalText || "");
        setBunnyLibraryId(s.bunnyLibraryId || "");
        setBunnyCdnHost(s.bunnyCdnHost || "");
        setHasBunnyKey(Boolean(s.hasBunnyKey));
        setLoaded(true);
      } catch (error) {
        console.error("Failed to load FILM6 TV settings:", error);
        toast.error("Could not load the page settings", { containerId });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [endpoint]);

  const handleSave = async () => {
    if (!loaded) {
      toast.error("The saved settings did not load, so saving now would erase them. Reload the page (Cmd+Shift+R) and try again.", { containerId, autoClose: 8000 });
      return;
    }
    setSaving(true);
    try {
      await axios.put(endpoint, {
        hero,
        cta,
        legalText,
        bunnyLibraryId,
        bunnyCdnHost,
        ...(bunnyApiKey.trim() ? { bunnyApiKey: bunnyApiKey.trim() } : {}),
        // The row order is saved from "Rows on Watch" above (RowsManager), so
        // this save leaves it alone.
      });
      toast.success("Page saved", { containerId });
      if (bunnyApiKey.trim()) {
        setHasBunnyKey(true);
        setBunnyApiKey("");
      }
    } catch (error) {
      console.error("Failed to save FILM6 TV settings:", error);
      toast.error(error?.response?.data?.message || "Save failed", { containerId, autoClose: 8000 });
    } finally {
      setSaving(false);
    }
  };

  // Adds every finished Bunny video that is not in the catalogue yet as a film.
  const handleImport = async () => {
    setImporting(true);
    setImportResult("");
    try {
      const { data } = await axios.post(`${BACKEND_URL}/api/film6tv/bunny/import`);
      const parts = [`${data.created} new film${data.created === 1 ? "" : "s"} added (off Watch until you switch them on)`];
      if (data.alreadyThere) parts.push(`${data.alreadyThere} already in the catalogue`);
      if (data.coversUpdated) parts.push(`${data.coversUpdated} cover${data.coversUpdated === 1 ? "" : "s"} updated from Bunny`);
      if (data.processing) parts.push(`${data.processing} still processing on Bunny (press again later)`);
      if (data.failed) parts.push(`${data.failed} failed on Bunny`);
      setImportResult(parts.join(" · "));
      toast.success("Import done", { containerId });
    } catch (error) {
      setImportResult(error?.response?.data?.message || "Import failed.");
      toast.error("Import failed", { containerId });
    } finally {
      setImporting(false);
    }
  };

  const input = "border border-black px-3 py-2 outline-0 w-full";

  return (
    <div className="p-4 border mt-10">
      <ToastContainer containerId={containerId} position="top-right" autoClose={3000} />

      <h1 className="text-black pt-4 font-semibold text-lg">FILM6 TV - PAGE</h1>
      <p className="text-sm text-gray-600 mt-1">
        The wording around the films. The films themselves are in the section above.
      </p>

      {loading ? (
        <p className="mt-4 text-gray-500">Loading...</p>
      ) : (
        <>
          <div className="mt-6 border border-yellow-400 p-4">
            <h2 className="text-black font-semibold mb-3">TOP OF THE PAGE</h2>
            <label className="text-black text-sm">Title</label>
            <input
              className={input}
              value={hero.title}
              onChange={(e) => setHero({ ...hero, title: e.target.value })}
            />
            <label className="text-black text-sm mt-3 block">Description</label>
            <textarea
              className={input}
              rows={3}
              value={hero.description}
              onChange={(e) => setHero({ ...hero, description: e.target.value })}
            />
          </div>

          <div className="mt-6 border border-yellow-400 p-4">
            <h2 className="text-black font-semibold mb-3">
              MESSAGE TO FILM-MAKERS
            </h2>
            <label className="text-black text-sm">Title</label>
            <input
              className={input}
              value={cta.title}
              onChange={(e) => setCta({ ...cta, title: e.target.value })}
            />
            <label className="text-black text-sm mt-3 block">Description</label>
            <textarea
              className={input}
              rows={3}
              value={cta.description}
              onChange={(e) => setCta({ ...cta, description: e.target.value })}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <label className="text-black text-sm">Button text</label>
                <input
                  className={input}
                  value={cta.buttonText}
                  onChange={(e) => setCta({ ...cta, buttonText: e.target.value })}
                />
              </div>
              <div>
                <label className="text-black text-sm">Button goes to</label>
                <input
                  className={input}
                  placeholder="/contact"
                  value={cta.buttonLink}
                  onChange={(e) => setCta({ ...cta, buttonLink: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 border border-yellow-400 p-4">
            <h2 className="text-black font-semibold mb-2">
              SMALL PRINT (your wording)
            </h2>
            <p className="text-sm text-gray-600 mb-2">
              Left deliberately empty. Anything a film-maker is asked to agree to
              should be written by you, not by me. Leave it blank and nothing
              appears on the page.
            </p>
            <textarea
              className={input}
              rows={4}
              value={legalText}
              onChange={(e) => setLegalText(e.target.value)}
            />
          </div>

          <div className="mt-6 border border-yellow-400 p-4">
            <h2 className="text-black font-semibold mb-2">BUNNY STREAM</h2>
            <p className="text-sm text-gray-600 mb-2">
              The video library id from your bunny.net account. Needed only for
              films set to play from Bunny.
            </p>
            <input
              className={input}
              placeholder="e.g. 123456"
              value={bunnyLibraryId}
              onChange={(e) => setBunnyLibraryId(e.target.value)}
            />
            <p className="text-sm text-gray-600 mt-4 mb-2">
              CDN hostname (in Bunny: your library &gt; API tab), e.g. vz-xxxxxxxx-xxx.b-cdn.net.
              Used for the film posters and previews.
            </p>
            <input
              className={input}
              placeholder="vz-xxxxxxxx-xxx.b-cdn.net"
              value={bunnyCdnHost}
              onChange={(e) => setBunnyCdnHost(e.target.value)}
            />
            <p className="text-sm text-gray-600 mt-4 mb-2">
              API key (same API tab). Only used by the import button below; it is
              never shown on the website.{" "}
              {hasBunnyKey ? <b className="text-green-700">A key is saved.</b> : <b className="text-red-600">No key saved yet.</b>}
            </p>
            {/* A text field shown as dots, not type="password": browsers autofill
                the saved admin login password into password fields, and that
                replaced the real key once. */}
            <input
              className={input}
              type="text"
              name="bunny-stream-access-key"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              style={{ WebkitTextSecurity: "disc" }}
              placeholder={hasBunnyKey ? "Saved - paste a new one only to replace it" : "Paste the API key"}
              value={bunnyApiKey}
              onChange={(e) => setBunnyApiKey(e.target.value)}
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleImport}
                disabled={importing || !hasBunnyKey || !bunnyLibraryId}
                className="bg-yellow-400 text-black font-semibold px-5 py-2 disabled:opacity-50"
                title={!hasBunnyKey ? "Save the library ID and API key first" : ""}
              >
                {importing ? "Importing..." : "Import films from Bunny"}
              </button>
              <span className="text-sm text-gray-700">{importResult}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Adds every finished video from your Bunny library that is not on FILM6 TV yet, as a
              film in the row &quot;New on FILM6&quot;, switched OFF (not on Watch yet). Then edit each film
              (title, synopsis, row) and turn &quot;On Watch&quot; on in the catalogue when it is ready. Pressing it again adds new uploads and picks up any cover (thumbnail) you
              changed in Bunny since.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !loaded}
            className="bg-black text-white px-6 py-2 mt-6 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save page"}
          </button>
        </>
      )}
    </div>
  );
};

export default PageSettings;
