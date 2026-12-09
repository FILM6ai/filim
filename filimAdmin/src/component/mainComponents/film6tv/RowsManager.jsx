"use client";

import axios from "axios";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

// ROWS ON WATCH: manage the rows down the Watch page - order (arrows), add a
// new row, rename, hide/show and delete.
//
// A panel row is the "Row" of the films in it, so renaming one moves all its
// films to the new name, and deleting one moves its films to another row.
// The two automatic rows (WAIMF winners from the festival data, FILM6
// Originals from the home page videos) cannot be emptied or deleted: they are
// renamed with a display name (rowLabels) and can be hidden.
const AUTO_ROWS = ["WAIMF 2026 Winners", "FILM6 Originals"];
// Where the films of each automatic row are edited.
const AUTO_SOURCE = {
  "WAIMF 2026 Winners": "films = the award winners on waimf.org (WAIMF admin > Award winners)",
  "FILM6 Originals": "films = the 2 videos of the FILM6 home page (Pages > Home > video blocks)",
};
// Bunny imports land in this row; on Watch, an imported film that is a WAIMF
// winner joins the winners row instead.
const IMPORT_ROW_KEY = "new on film6";

const RowsManager = ({ films, settings, base, containerId, reload }) => {
  const counts = useMemo(() => {
    const c = {};
    for (const f of films) {
      if (f.published === false) continue;
      const row = (f.category || "Films").trim();
      c[row] = (c[row] || 0) + 1;
    }
    return c;
  }, [films]);

  // Every row: the saved order first (empty rows added here are kept), then
  // rows that only exist through their films, then the automatic rows.
  const initial = useMemo(() => {
    const off = settings?.autoRowsOff || [];
    const saved = (settings?.rowOrder || []).filter((r) => r && !off.includes(r));
    const present = [...Object.keys(counts), ...AUTO_ROWS.filter((r) => !off.includes(r))].filter((r) => !saved.includes(r));
    present.sort((a, b) => AUTO_ROWS.indexOf(a) - AUTO_ROWS.indexOf(b));
    return [...saved, ...present];
  }, [counts, settings]);
  const initialHidden = useMemo(() => settings?.hiddenRows || [], [settings]);
  const labels = settings?.rowLabels || {};

  const [order, setOrder] = useState(initial);
  const [hidden, setHidden] = useState(initialHidden);
  const [newRow, setNewRow] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => setOrder(initial), [initial]);
  useEffect(() => setHidden(initialHidden), [initialHidden]);


  // Arrows and Hide/Show save straight away (Francois, 9 Dec: a separate
  // "Save" step was easy to miss).
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    saveSettings({ rowOrder: next, hiddenRows: hidden }, "Row order saved");
  };

  const saveSettings = async (patch, message) => {
    setSaving(true);
    try {
      await axios.put(`${base}/settings`, patch);
      if (message) toast.success(message, { containerId });
      await reload();
    } catch (error) {
      toast.error(
        error?.response?.status === 401 ? "Your login has expired - log out and log in again, then retry" : "Could not save",
        { containerId },
      );
    } finally {
      setSaving(false);
    }
  };


  const moveFilms = async (from, to) => {
    const ids = films.filter((f) => (f.category || "Films").trim() === from).map((f) => f._id);
    await Promise.all(ids.map((id) => axios.put(`${base}/film/${id}`, { category: to })));
    return ids.length;
  };

  const add = () => {
    // Empty box: ask for the name instead of a button that seems dead.
    const name = (newRow.trim() || (window.prompt("Name of the new row:") || "").trim()).slice(0, 80);
    if (!name) return;
    if (order.some((r) => r.toLowerCase() === name.toLowerCase() || (labels[r] || "").toLowerCase() === name.toLowerCase())) {
      toast.info(`"${name}" already exists`, { containerId });
      return;
    }
    const list = [...order, name];
    setNewRow("");
    saveSettings({ rowOrder: list, hiddenRows: hidden }, `Row "${name}" added - now move films into it in the catalogue below`);
  };

  const rename = async (row) => {
    const auto = AUTO_ROWS.includes(row);
    const current = labels[row] || row;
    const name = (window.prompt(`New name for the row "${current}":`, current) || "").trim().slice(0, 80);
    if (!name || name === current) return;
    if (auto) {
      // Automatic rows keep their internal name; only the shown name changes.
      const next = { ...labels, [row]: name };
      if (name === row) delete next[row];
      return saveSettings({ rowLabels: next }, `Shown on Watch as "${name}"`);
    }
    if (order.includes(name) && !window.confirm(`A row "${name}" already exists. Merge "${row}" into it?`)) return;
    setSaving(true);
    try {
      await moveFilms(row, name);
      const list = order.map((r) => (r === row ? name : r)).filter((r, i, a) => a.indexOf(r) === i);
      const hid = hidden.map((r) => (r === row ? name : r));
      await axios.put(`${base}/settings`, { rowOrder: list, hiddenRows: hid });
      toast.success(`Renamed to "${name}"`, { containerId });
      await reload();
    } catch {
      toast.error("Could not rename the row", { containerId });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    const n = counts[row] || 0;
    let target = "";
    if (n > 0) {
      const others = order.filter((r) => r !== row && !AUTO_ROWS.includes(r));
      const suggestion = others[0] || "New on FILM6";
      target = (window.prompt(`"${row}" has ${n} film${n === 1 ? "" : "s"}. Move them to which row? (type the row name)`, suggestion) || "").trim();
      if (!target) return;
      if (target === row) return;
    } else if (!window.confirm(`Delete the empty row "${row}"?`)) return;
    setSaving(true);
    try {
      if (n > 0) await moveFilms(row, target);
      let list = order.filter((r) => r !== row);
      if (target && !list.includes(target)) list = [...list, target];
      await axios.put(`${base}/settings`, { rowOrder: list, hiddenRows: hidden.filter((r) => r !== row) });
      toast.success(n > 0 ? `Row deleted - its films moved to "${target}"` : "Row deleted", { containerId });
      await reload();
    } catch {
      toast.error("Could not delete the row", { containerId });
    } finally {
      setSaving(false);
    }
  };

  // An automatic row -> a normal row whose films are the catalogue's.
  // FILM6 Originals: the home page videos are copied into the catalogue.
  // WAIMF winners: the festival films stop being added; catalogue films
  // already put in that row stay in it.
  const makeNormal = async (row) => {
    const name = labels[row] || row;
    const isOriginals = row === "FILM6 Originals";
    const message = isOriginals
      ? `Make "${name}" a normal row? Its films (the videos of the home page) are added to the catalogue in the row "${name}", where you can edit, move or hide them one by one. The home page itself does not change.`
      : `Make "${name}" a normal row? The WAIMF award winners stop being added to Watch automatically: only the films of your catalogue are shown (the winners already uploaded to Bunny stay). The winners that play only from YouTube leave Watch - add them from Bunny when ready.`;
    if (!window.confirm(message)) return;
    setSaving(true);
    try {
      let added = 0;
      if (isOriginals) {
        const { data } = await axios.get(`${base.replace(/\/film6tv$/, "")}/home/gethome`);
        const home = data?.home?.[0] || {};
        const videos = [home.videos, home.videos2].filter((v) => v?.youtubeUrl && v?.title);
        const existing = new Set(films.map((f) => String(f.title || "").trim().toLowerCase()));
        for (const v of videos) {
          if (existing.has(String(v.title).trim().toLowerCase())) continue;
          const link = String(v.youtubeUrl);
          const bunny = /mediadelivery\.net|b-cdn\.net|bunny/i.test(link);
          await axios.post(`${base}/film`, {
            title: String(v.title).trim(),
            synopsis: v.description || "",
            director: "FILM6",
            category: name,
            provider: bunny ? "bunny" : "youtube",
            ...(bunny ? { bunnyVideoId: link } : { youtubeUrl: link }),
            published: true,
          });
          added += 1;
        }
      } else if (name !== row) {
        // Catalogue films put in this row keep it under its shown name.
        await moveFilms(row, name);
      }
      const list = order.map((r) => (r === row ? name : r)).filter((r, i, a) => a.indexOf(r) === i);
      const nextLabels = { ...labels };
      delete nextLabels[row];
      await axios.put(`${base}/settings`, {
        rowOrder: list,
        hiddenRows: hidden.map((r) => (r === row ? name : r)),
        rowLabels: nextLabels,
        autoRowsOff: [...new Set([...(settings?.autoRowsOff || []), row])],
      });
      toast.success(
        isOriginals
          ? `"${name}" is now a normal row (${added} film${added === 1 ? "" : "s"} added to the catalogue)`
          : `"${name}" is now a normal row - Watch shows only your catalogue films`,
        { containerId },
      );
      await reload();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not convert the row", { containerId });
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const toggleHidden = (row) => {
    const next = hidden.includes(row) ? hidden.filter((r) => r !== row) : [...hidden, row];
    setHidden(next);
    saveSettings({ rowOrder: order, hiddenRows: next }, next.includes(row) ? `"${labels[row] || row}" hidden on Watch` : `"${labels[row] || row}" shown on Watch`);
  };

  const btn = "border border-black w-8 h-8 text-black disabled:opacity-30";
  const link = "text-sm underline text-black disabled:opacity-40";

  return (
    <div className="mt-8 border border-yellow-400 p-4">
      <h2 className="text-black font-semibold">ROWS ON WATCH</h2>
      <p className="text-sm text-gray-600 mt-1 mb-4">
        The rows down the Watch page, top to bottom. Every change (arrows, Hide/Show, Add, Rename, Delete) is saved straight
        away. To put a film in a row, pick the row in the film&apos;s Row menu in the catalogue below (or select several films
        and use &quot;Move to row&quot;). Empty rows are not shown on Watch until they have films.
      </p>
      <ol className="flex flex-col gap-2">
        {order.map((row, i) => {
          const auto = AUTO_ROWS.includes(row);
          const isHidden = hidden.includes(row);
          const n = counts[row] || 0;
          return (
            <li key={row} className={`flex flex-wrap items-center gap-3 border border-gray-300 px-3 py-2 text-black ${isHidden ? "bg-gray-100" : "bg-white"}`}>
              <span className="w-6 text-right text-sm text-gray-500">{i + 1}</span>
              <div className="flex gap-1">
                <button type="button" className={btn} disabled={i === 0 || saving} onClick={() => move(i, -1)} aria-label="Move up">
                  ↑
                </button>
                <button type="button" className={btn} disabled={i === order.length - 1 || saving} onClick={() => move(i, 1)} aria-label="Move down">
                  ↓
                </button>
              </div>
              <span className={`flex-1 min-w-[200px] font-medium ${isHidden ? "text-gray-400 line-through" : ""}`}>
                {labels[row] || row}
                <span className="ml-2 text-xs font-normal text-gray-500 no-underline">
                  {auto
                    ? `automatic${labels[row] ? ` (${row})` : ""} · ${AUTO_SOURCE[row]}${n ? ` + ${n} catalogue film${n === 1 ? "" : "s"}` : ""}`
                    : `${n} film${n === 1 ? "" : "s"}`}
                  {!auto && row.toLowerCase() === IMPORT_ROW_KEY ? " · new Bunny imports land here" : ""}
                  {!auto && n === 0 ? " · empty, not shown yet" : ""}
                  {isHidden ? " · hidden" : ""}
                </span>
              </span>
              <div className="flex items-center gap-4">
                <button type="button" className={link} disabled={saving} onClick={() => rename(row)}>
                  Rename
                </button>
                <button type="button" className={link} disabled={saving} onClick={() => toggleHidden(row)}>
                  {isHidden ? "Show" : "Hide"}
                </button>
                {auto && (
                  <button type="button" className={link} disabled={saving} onClick={() => makeNormal(row)}>
                    Make normal row
                  </button>
                )}
                {!auto && (
                  <button type="button" className={`${link} text-red-600`} disabled={saving} onClick={() => remove(row)}>
                    Delete
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          className="border border-black px-3 py-2 outline-0 text-black w-64"
          placeholder="New row name, e.g. Sci-Fi"
          value={newRow}
          maxLength={80}
          onChange={(e) => setNewRow(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button type="button" onClick={add} disabled={saving} className="border border-black bg-black px-4 py-2 font-semibold text-white disabled:opacity-40">
          + Add row
        </button>
      </div>

    </div>
  );
};

export default RowsManager;
