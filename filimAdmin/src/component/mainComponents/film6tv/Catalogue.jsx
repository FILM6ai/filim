"use client";

import axios from "axios";
import React, { useMemo, useState } from "react";
import { toast } from "react-toastify";

// The FILM6 TV catalogue as a list that stays usable with 50+ films:
// search, filters, a small poster per film, one-click Visible / Featured,
// the row changed in place, and actions on several films at once.
//
// Every change goes through PUT /api/film6tv/film/:id with only the field
// being changed, like the rest of this screen.

const posterOf = (film, settings) => {
  if (film.poster) return film.poster;
  if (film.provider === "bunny" && film.bunnyVideoId && settings?.bunnyLibraryId) {
    const host = settings.bunnyCdnHost || `vz-${settings.bunnyLibraryId}.b-cdn.net`;
    const file = /^[A-Za-z0-9._-]{1,120}$/.test(film.bunnyThumbnail || "") ? film.bunnyThumbnail : "thumbnail.jpg";
    return `https://${host}/${film.bunnyVideoId}/${file}`;
  }
  const m = String(film.youtubeUrl || "").match(/(?:embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg` : "";
};

const FILTERS = [
  ["all", "All", () => true],
  ["visible", "On Watch", (f) => f.published !== false],
  ["hidden", "Hidden", (f) => f.published === false],
  ["featured", "Featured", (f) => f.featured],
  ["bunny", "Bunny", (f) => f.provider === "bunny"],
  ["youtube", "YouTube", (f) => f.provider !== "bunny"],
];

const SORTS = [
  ["order", "Order on Watch"],
  ["newest", "Newest first"],
  ["az", "Title A-Z"],
  ["row", "By row"],
];

const byFeatured = (a, b) => (Number(a.featuredOrder) || 9999) - (Number(b.featuredOrder) || 9999);

const Switch = ({ on, onClick, label, onColor = "bg-green-600" }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    title={label}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${on ? onColor : "bg-gray-300"}`}
  >
    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : "translate-x-0.5"}`} />
  </button>
);

const Catalogue = ({ films, settings, base, containerId, onEdit, onDelete, reload }) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [row, setRow] = useState("");
  const [sort, setSort] = useState("order");
  const [selected, setSelected] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [bulkRow, setBulkRow] = useState("");

  // Rows from the films plus empty rows created in "Rows on Watch" (not the
  // two automatic rows, which films cannot be moved into).
  // Every row a film can go in, with the name shown on Watch: normal rows,
  // plus the automatic rows still on (a film put there joins that row, e.g.
  // PREMIERES = "WAIMF 2026 Winners").
  const labels = settings?.rowLabels || {};
  const off = settings?.autoRowsOff || [];
  const rows = useMemo(
    () =>
      [
        ...new Set([
          ...films.map((f) => (f.category || "Films").trim()),
          ...(settings?.rowOrder || []).filter((r) => !off.includes(r)),
          ...["WAIMF 2026 Winners", "FILM6 Originals"].filter((r) => !off.includes(r)),
        ].filter(Boolean)),
      ].sort((a, b) => (labels[a] || a).localeCompare(labels[b] || b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [films, settings],
  );
  const rowLabel = (r) => labels[r] || r;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const test = FILTERS.find(([k]) => k === filter)?.[2] || (() => true);
    const list = films.filter(
      (f) =>
        test(f) &&
        (!row || (f.category || "Films").trim() === row) &&
        (!q || [f.title, f.director, f.category].some((v) => String(v || "").toLowerCase().includes(q))),
    );
    const byTitle = (a, b) => String(a.title || "").localeCompare(String(b.title || ""));
    if (sort === "az") return [...list].sort(byTitle);
    if (sort === "row")
      return [...list].sort(
        (a, b) =>
          String(a.category || "").localeCompare(String(b.category || "")) ||
          (Number(a.order) || 0) - (Number(b.order) || 0) ||
          byTitle(a, b),
      );
    if (filter === "featured" && !row) return [...list].sort(byFeatured);
    if (sort === "newest") return [...list].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return list; // "order": the API already returns the Watch order (order, then newest)
  }, [films, query, filter, row, sort]);

  const update = async (ids, patch, message) => {
    setBusy(true);
    try {
      await Promise.all(ids.map((id) => axios.put(`${base}/film/${id}`, patch)));
      if (message) toast.success(message, { containerId });
      await reload();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save", { containerId });
    } finally {
      setBusy(false);
    }
  };

  // Up/down inside one row: the films of the row are renumbered 10, 20, 30...
  // in their new order (Watch shows lower numbers first, left to right).
  const canReorder = Boolean(row) && sort === "order" && filter === "all" && !query.trim();
  // Featured view: the arrows set the order of the Watch header slideshow.
  const canReorderFeatured = filter === "featured" && !row && !query.trim();
  const moveFeatured = async (film, dir) => {
    const list = films.filter((f) => f.featured).sort(byFeatured);
    const i = list.findIndex((f) => f._id === film._id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    const changes = next.map((f, k) => [f, (k + 1) * 10]).filter(([f, o]) => Number(f.featuredOrder) !== o);
    setBusy(true);
    try {
      await Promise.all(changes.map(([f, o]) => axios.put(`${base}/film/${f._id}`, { featuredOrder: o })));
      await reload();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save the order", { containerId });
    } finally {
      setBusy(false);
    }
  };
  const arrows = canReorder || canReorderFeatured;
  const moveInRow = async (film, dir) => {
    const list = films.filter((f) => (f.category || "Films").trim() === row);
    const i = list.findIndex((f) => f._id === film._id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    const changes = next.map((f, k) => [f, (k + 1) * 10]).filter(([f, o]) => Number(f.order) !== o);
    setBusy(true);
    try {
      await Promise.all(changes.map(([f, o]) => axios.put(`${base}/film/${f._id}`, { order: o })));
      await reload();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save the order", { containerId });
    } finally {
      setBusy(false);
    }
  };

  const toggleSelect = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allShownSelected = shown.length > 0 && shown.every((f) => selected.has(f._id));
  const selectAllShown = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allShownSelected) shown.forEach((f) => next.delete(f._id));
      else shown.forEach((f) => next.add(f._id));
      return next;
    });

  const ids = [...selected];
  const bulk = async (patch, message) => {
    await update(ids, patch, message);
    setSelected(new Set());
  };

  const chip = (active) =>
    `px-3 py-1.5 text-sm border ${active ? "bg-black text-white border-black" : "bg-white text-black border-gray-400 hover:border-black"}`;

  return (
    <div className="mt-8">
      <h2 className="text-black font-semibold mb-3">CATALOGUE ({films.length})</h2>

      <div className="flex flex-wrap items-center gap-3">
        <input
          className="border border-black px-3 py-2 outline-0 w-full md:w-72 text-black"
          placeholder="Search a title, director or row..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="border border-black px-3 py-2 text-black"
          value={row}
          onChange={(e) => {
            setRow(e.target.value);
            if (e.target.value) setSort("order");
          }}
        >
          <option value="">All rows</option>
          {rows.map((r) => (
            <option key={r} value={r}>
              {rowLabel(r)}
            </option>
          ))}
        </select>
        <select className="border border-black px-3 py-2 text-black" value={sort} onChange={(e) => setSort(e.target.value)}>
          {SORTS.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map(([k, label, test]) => (
          <button key={k} type="button" className={chip(filter === k)} onClick={() => setFilter(k)}>
            {label} ({films.filter(test).length})
          </button>
        ))}
      </div>

      <p className="mt-2 text-xs text-gray-500">
        {canReorderFeatured
          ? "Featured films: use the arrows to set the order of the Watch header slideshow (top of the list = first slide)."
          : canReorder
          ? "Use the arrows to set the order of the films in this row on Watch: top of the list = first on the left."
          : "To change the order of the films inside a row, pick the row in the menu above (sorted by \"Order on Watch\", All films, no search): up/down arrows appear."}
      </p>

      {selected.size > 0 && (
        <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2 border border-yellow-400 bg-yellow-50 p-3 text-black">
          <b className="mr-2">{selected.size} selected</b>
          <button type="button" disabled={busy} className="border border-black bg-white px-3 py-1 text-sm" onClick={() => bulk({ published: true }, "Shown on Watch")}>
            Show
          </button>
          <button type="button" disabled={busy} className="border border-black bg-white px-3 py-1 text-sm" onClick={() => bulk({ published: false }, "Hidden from Watch")}>
            Hide
          </button>
          <button type="button" disabled={busy} className="border border-black bg-white px-3 py-1 text-sm" onClick={() => bulk({ featured: true }, "Featured in the header")}>
            Feature
          </button>
          <button type="button" disabled={busy} className="border border-black bg-white px-3 py-1 text-sm" onClick={() => bulk({ featured: false }, "No longer featured")}>
            Unfeature
          </button>
          <span className="ml-2 text-sm">Move to row:</span>
          <input
            list="film6tv-rows"
            className="border border-black px-2 py-1 text-sm w-44"
            placeholder="Row name"
            value={bulkRow}
            onChange={(e) => setBulkRow(e.target.value)}
          />
          <button
            type="button"
            disabled={busy || !bulkRow.trim()}
            className="border border-black bg-white px-3 py-1 text-sm disabled:opacity-40"
            onClick={() => {
              const typed = bulkRow.trim();
              const target = rows.find((r) => rowLabel(r).toLowerCase() === typed.toLowerCase()) || typed;
              bulk({ category: target }, `Moved to "${rowLabel(target)}"`).then(() => setBulkRow(""));
            }}
          >
            Move
          </button>
          <button type="button" className="ml-auto text-sm underline" onClick={() => setSelected(new Set())}>
            Clear selection
          </button>
        </div>
      )}

      <datalist id="film6tv-rows">
        {rows.map((r) => (
          <option key={r} value={rowLabel(r)} />
        ))}
      </datalist>

      {films.length === 0 ? (
        <p className="mt-4 text-gray-500">No films yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto border border-gray-300">
          <table className="w-full text-sm text-black">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="p-2 w-8">
                  <input type="checkbox" checked={allShownSelected} onChange={selectAllShown} aria-label="Select all shown" />
                </th>
                {arrows && <th className="p-2 w-20 text-center">Order</th>}
                <th className="p-2">Film</th>
                <th className="p-2">Row</th>
                <th className="p-2 text-center">On Watch</th>
                <th className="p-2 text-center">Featured</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((film, idx) => {
                const poster = posterOf(film, settings);
                const visible = film.published !== false;
                return (
                  <tr key={film._id} className={`border-t border-gray-200 ${visible ? "" : "bg-gray-50 text-gray-500"}`}>
                    <td className="p-2">
                      <input type="checkbox" checked={selected.has(film._id)} onChange={() => toggleSelect(film._id)} aria-label={`Select ${film.title}`} />
                    </td>
                    {arrows && (
                      <td className="p-2 text-center whitespace-nowrap">
                        <button
                          type="button"
                          aria-label="Move up (more to the left on Watch)"
                          title="Earlier in the row (more to the left on Watch)"
                          disabled={busy || idx === 0}
                          onClick={() => (canReorderFeatured ? moveFeatured(film, -1) : moveInRow(film, -1))}
                          className="mr-1 h-7 w-7 border border-black text-black disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          aria-label="Move down (more to the right on Watch)"
                          title="Later in the row (more to the right on Watch)"
                          disabled={busy || idx === shown.length - 1}
                          onClick={() => (canReorderFeatured ? moveFeatured(film, 1) : moveInRow(film, 1))}
                          className="h-7 w-7 border border-black text-black disabled:opacity-30"
                        >
                          ↓
                        </button>
                      </td>
                    )}
                    <td className="p-2">
                      <div className="flex items-center gap-3">
                        <div className="h-[45px] w-[80px] shrink-0 overflow-hidden bg-gray-200">
                          {poster && <img src={poster} alt="" loading="lazy" className={`h-full w-full object-cover ${visible ? "" : "opacity-50"}`} />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate max-w-[340px]">{film.title}</div>
                          <div className="text-xs text-gray-500">
                            {[film.director, film.duration, film.provider === "bunny" ? "Bunny" : "YouTube"].filter(Boolean).join(" · ")}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-2">
                      <select
                        key={`${film._id}-${film.category || ""}`}
                        value={film.category || ""}
                        disabled={busy}
                        className="border border-gray-300 px-2 py-1 w-44 bg-white"
                        onChange={(e) => {
                          let v = e.target.value;
                          if (v === "__new__") {
                            v = (window.prompt("Name of the new row:") || "").trim().slice(0, 80);
                            if (!v) {
                              e.target.value = film.category || "";
                              return;
                            }
                          }
                          if (v && v !== (film.category || "")) update([film._id], { category: v }, `Moved to "${rowLabel(v)}"`);
                        }}
                      >
                        {!rows.includes(film.category || "") && <option value={film.category || ""}>{film.category || "(no row)"}</option>}
                        {rows.map((r) => (
                          <option key={r} value={r}>
                            {rowLabel(r)}
                          </option>
                        ))}
                        <option value="__new__">+ New row…</option>
                      </select>
                    </td>
                    <td className="p-2 text-center">
                      <Switch on={visible} label={visible ? "Shown on Watch - click to hide" : "Hidden - click to show"} onClick={() => update([film._id], { published: !visible })} />
                    </td>
                    <td className="p-2 text-center">
                      <Switch on={Boolean(film.featured)} onColor="bg-yellow-500" label="Featured in the Watch header" onClick={() => update([film._id], { featured: !film.featured })} />
                    </td>
                    <td className="p-2 whitespace-nowrap text-right">
                      <button type="button" onClick={() => onEdit(film)} className="border border-black px-3 py-1 text-sm mr-2">
                        Edit
                      </button>
                      <button type="button" onClick={() => onDelete(film)} className="bg-red-500 text-white px-3 py-1 text-sm">
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {shown.length === 0 && <p className="p-4 text-gray-500">No film matches.</p>}
        </div>
      )}
      <p className="mt-2 text-xs text-gray-500">
        On Watch off = hidden from the website (a hidden WAIMF film also hides its winner entry). Featured = shown in the big
        Watch header; tick one film and the header shows only that one.
      </p>
    </div>
  );
};

export default Catalogue;
