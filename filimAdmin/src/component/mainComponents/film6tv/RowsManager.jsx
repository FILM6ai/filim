"use client";

import axios from "axios";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

// ROWS ON WATCH: the order of the rows down the Watch page, set with up/down
// buttons instead of typing names. A row is the "Row" of the films in it;
// renaming one moves all its films to the new name.
//
// Two rows are filled automatically by the website and cannot be renamed
// here: the WAIMF winners (from the festival data) and FILM6 Originals (the
// home page videos). They can still be placed anywhere in the order.
const AUTO_ROWS = ["WAIMF 2026 Winners", "FILM6 Originals"];
// Bunny imports land in this row; on Watch, an imported film that is a WAIMF
// winner joins the winners row instead.
const IMPORT_ROW = "New on FILM6";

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

  const initial = useMemo(() => {
    const present = new Set([...Object.keys(counts), ...AUTO_ROWS]);
    const saved = (settings?.rowOrder || []).filter((r) => present.has(r));
    const rest = [...present].filter((r) => !saved.includes(r));
    // Rows not placed yet go where the website shows them: panel rows, then
    // the winners, then the originals.
    rest.sort((a, b) => AUTO_ROWS.indexOf(a) - AUTO_ROWS.indexOf(b));
    return [...saved, ...rest];
  }, [counts, settings]);

  const [order, setOrder] = useState(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => setOrder(initial), [initial]);

  const dirty = order.join("|") !== initial.join("|");
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };

  const save = async (list = order) => {
    setSaving(true);
    try {
      await axios.put(`${base}/settings`, { rowOrder: list });
      toast.success("Row order saved", { containerId });
      await reload();
    } catch {
      toast.error("Could not save the order", { containerId });
    } finally {
      setSaving(false);
    }
  };

  const rename = async (row) => {
    const name = (window.prompt(`New name for the row "${row}":`, row) || "").trim();
    if (!name || name === row) return;
    setSaving(true);
    try {
      const ids = films.filter((f) => (f.category || "Films").trim() === row).map((f) => f._id);
      await Promise.all(ids.map((id) => axios.put(`${base}/film/${id}`, { category: name })));
      const list = order.map((r) => (r === row ? name : r)).filter((r, i, a) => a.indexOf(r) === i);
      await axios.put(`${base}/settings`, { rowOrder: list });
      toast.success(`Renamed to "${name}"`, { containerId });
      await reload();
    } catch {
      toast.error("Could not rename the row", { containerId });
    } finally {
      setSaving(false);
    }
  };

  const btn = "border border-black w-8 h-8 text-black disabled:opacity-30";

  return (
    <div className="mt-8 border border-yellow-400 p-4">
      <h2 className="text-black font-semibold">ROWS ON WATCH</h2>
      <p className="text-sm text-gray-600 mt-1 mb-4">
        The order of the rows down the Watch page, top to bottom. Use the arrows, then Save. To put a film in a row,
        change its Row in the catalogue below (or select several films and use &quot;Move to row&quot;).
      </p>
      <ol className="flex flex-col gap-2">
        {order.map((row, i) => {
          const auto = AUTO_ROWS.includes(row);
          return (
            <li key={row} className="flex items-center gap-3 border border-gray-300 bg-white px-3 py-2 text-black">
              <span className="w-6 text-right text-sm text-gray-500">{i + 1}</span>
              <div className="flex gap-1">
                <button type="button" className={btn} disabled={i === 0 || saving} onClick={() => move(i, -1)} aria-label="Move up">
                  ↑
                </button>
                <button type="button" className={btn} disabled={i === order.length - 1 || saving} onClick={() => move(i, 1)} aria-label="Move down">
                  ↓
                </button>
              </div>
              <span className="flex-1 font-medium">
                {row}
                <span className="ml-2 text-xs text-gray-500">
                  {auto
                    ? "automatic"
                    : `${counts[row] || 0} film${counts[row] === 1 ? "" : "s"}${row === IMPORT_ROW ? " · WAIMF winners imported here show in the winners row" : ""}`}
                </span>
              </span>
              {!auto && (
                <button type="button" className="text-sm underline" disabled={saving} onClick={() => rename(row)}>
                  Rename
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={() => save()} disabled={!dirty || saving} className="bg-yellow-400 text-black font-semibold px-6 py-2 disabled:opacity-40">
          {saving ? "Saving..." : "Save row order"}
        </button>
        {dirty && (
          <button type="button" className="text-sm underline text-black" onClick={() => setOrder(initial)}>
            Undo changes
          </button>
        )}
      </div>
    </div>
  );
};

export default RowsManager;
