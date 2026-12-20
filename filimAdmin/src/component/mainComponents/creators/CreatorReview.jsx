"use client";

import axios from "axios";
import React, { useCallback, useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { BACKEND_URL } from "@/utils/backend";
import ProjectReview from "./ProjectReview";
import NotifySettings from "./NotifySettings";

// CREATOR SPACE review (FILM6 V2): the films filmmakers present on film6.ai
// and their accounts. Changing a status (and the optional message) is what the
// creator sees in their space.

const STATUSES = [
  ["under_review", "Under review"],
  // Pre-selected replaces Accepted for films from 20 Dec 2026 (Francois);
  // films accepted before keep "Accepted", which is only offered for them.
  ["preselected", "Pre-selected"],
  ["accepted", "Accepted"],
  ["not_selected", "Not selected"],
];
const STATUS_LABEL = Object.fromEntries(STATUSES);
const STATUS_COLOR = {
  under_review: "bg-yellow-100 text-yellow-800",
  preselected: "bg-green-100 text-green-800",
  accepted: "bg-green-100 text-green-800",
  not_selected: "bg-gray-200 text-gray-700",
};

const containerId = "creator-review";
const api = `${BACKEND_URL}/api/creatoradmin`;
const input = "border border-black px-3 py-2 outline-0 w-full text-black";
const fmt = (d) => (d ? new Date(d).toLocaleDateString() : "");

const FilmCard = ({ film, onSaved, onDeleted }) => {
  const [status, setStatus] = useState(film.status);
  const [message, setMessage] = useState(film.message || "");
  const [saving, setSaving] = useState(false);
  const changed = status !== film.status || message !== (film.message || "");

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await axios.patch(`${api}/films/${film.id}`, { status, message });
      // The creator is emailed when the status or message changed (13 Dec).
      const mail = data?.emailed;
      toast.success(
        mail?.sent
          ? "Saved - the creator sees it in their space and was emailed"
          : mail?.reason === "no_key"
          ? "Saved - the creator sees it in their space (no email yet: Resend not set up)"
          : mail
          ? "Saved - the creator sees it in their space (the email could not be sent)"
          : "Saved - the creator sees it in their space",
        { containerId },
      );
      onSaved();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not save", { containerId });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${film.title}" for good? The creator will no longer see it.`)) return;
    try {
      await axios.delete(`${api}/films/${film.id}`);
      onDeleted();
    } catch {
      toast.error("Could not delete", { containerId });
    }
  };

  const c = film.creator;
  return (
    <div className="border border-gray-300 p-4 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-black">{film.title}</h3>
          <p className="text-sm text-gray-600">
            {[film.duration, film.releaseDate && `released ${film.releaseDate}`, `sent ${fmt(film.createdAt)}`, film.acceptedTermsAt && `Terms accepted ${fmt(film.acceptedTermsAt)}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2 py-1 ${STATUS_COLOR[film.status]}`}>{STATUS_LABEL[film.status]}</span>
      </div>

      {c && (
        <div className="mt-3 flex items-center gap-3">
          {c.photo ? (
            <img src={c.photo} alt="" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <div className="h-9 w-9 rounded-full bg-gray-200" />
          )}
          <div className="text-sm text-black">
            <div className="font-semibold">{c.name}</div>
            <div className="text-gray-600">{c.email}{c.country ? ` · ${c.country}` : ""}</div>
          </div>
        </div>
      )}

      {film.logline && <p className="mt-3 text-sm text-black">{film.logline}</p>}
      <p className="mt-2 text-sm break-all">
        <a href={film.reviewLink} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">
          {film.reviewLink}
        </a>
        {film.reviewPassword && <span className="text-gray-700"> · password: {film.reviewPassword}</span>}
      </p>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3">
        <div>
          <label className="text-sm text-black font-medium">Status</label>
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.filter(([v]) => v !== "accepted" || film.status === "accepted").map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm text-black font-medium">Message to the creator (optional)</label>
          <textarea className={input} rows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={!changed || saving}
          className="bg-yellow-400 text-black font-semibold px-5 py-2 disabled:opacity-40"
        >
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={remove} className="text-sm text-red-600 underline">
          Delete
        </button>
      </div>
    </div>
  );
};

const Creators = () => {
  const [creators, setCreators] = useState(null);
  const [temp, setTemp] = useState(null);

  const load = useCallback(
    () =>
      axios
        .get(`${api}/creators`)
        .then(({ data }) => setCreators(data.creators || []))
        .catch(() => toast.error("Could not load the creators", { containerId })),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (c) => {
    if (!window.confirm(c.disabled ? `Allow ${c.name} to log in again?` : `Block ${c.name}? They will be logged out and cannot log in.`)) return;
    await axios.patch(`${api}/creators/${c.id}`, { disabled: !c.disabled }).catch(() => toast.error("Could not save", { containerId }));
    load();
  };

  const reset = async (c) => {
    if (!window.confirm(`Make a new temporary password for ${c.name}? Their current password stops working.`)) return;
    try {
      const { data } = await axios.post(`${api}/creators/${c.id}/reset-password`);
      setTemp({ name: c.name, email: c.email, password: data.temporaryPassword });
    } catch {
      toast.error("Could not reset the password", { containerId });
    }
  };

  if (!creators) return <p className="mt-6 text-black">Loading...</p>;
  return (
    <div className="mt-6">
      {temp && (
        <div className="mb-4 border border-green-500 bg-green-50 p-4 text-black">
          Temporary password for <b>{temp.name}</b> ({temp.email}): <code className="bg-white px-2 py-1 border">{temp.password}</code>
          <p className="text-sm text-gray-700 mt-1">
            Send it to them; they can change it in their space (Password tab). It is shown only once.
          </p>
        </div>
      )}
      {!creators.length ? (
        <p className="text-black">No creator account yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-black border border-gray-300">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="p-2">Creator</th>
                <th className="p-2">Country</th>
                <th className="p-2">Films</th>
                <th className="p-2">Joined</th>
                <th className="p-2">Last login</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {creators.map((c) => (
                <tr key={c.id} className={`border-t border-gray-200 ${c.disabled ? "opacity-50" : ""}`}>
                  <td className="p-2">
                    <div className="flex items-center gap-2">
                      {c.photo ? <img src={c.photo} alt="" className="h-8 w-8 rounded-full object-cover" /> : <div className="h-8 w-8 rounded-full bg-gray-200" />}
                      <div>
                        <div className="font-semibold">{c.name}{c.disabled ? " (blocked)" : ""}</div>
                        <div className="text-gray-600">{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-2">{c.country}</td>
                  <td className="p-2">{c.films}</td>
                  <td className="p-2">{fmt(c.createdAt)}</td>
                  <td className="p-2">{fmt(c.lastLoginAt)}</td>
                  <td className="p-2 whitespace-nowrap">
                    <button type="button" onClick={() => reset(c)} className="underline mr-3">
                      New password
                    </button>
                    <button type="button" onClick={() => toggle(c)} className="underline text-red-600">
                      {c.disabled ? "Unblock" : "Block"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const CreatorReview = () => {
  const [view, setView] = useState("films");
  const [filter, setFilter] = useState("under_review");
  const [data, setData] = useState(null);

  const load = useCallback(
    () =>
      axios
        .get(`${api}/films`, { params: filter ? { status: filter } : {} })
        .then(({ data }) => setData(data))
        .catch(() => toast.error("Could not load the films", { containerId })),
    [filter],
  );
  useEffect(() => {
    if (view === "films") load();
  }, [view, load]);

  const tab = (active) => `px-4 py-2 border border-black text-sm font-semibold ${active ? "bg-yellow-400" : "bg-white"} text-black`;

  return (
    <div className="p-6 bg-white min-h-screen">
      <ToastContainer containerId={containerId} position="top-right" autoClose={3000} />
      <h1 className="text-2xl font-bold text-black">Creator Space</h1>
      <p className="text-sm text-gray-600 mt-1 max-w-3xl">
        Films and funding projects presented by creators on film6.ai/creators. Set the status (and an optional message): the
        creator sees it in their space.
      </p>

      <NotifySettings />

      <div className="mt-5 flex gap-2">
        <button type="button" className={tab(view === "films")} onClick={() => setView("films")}>
          Films
        </button>
        <button type="button" className={tab(view === "projects")} onClick={() => setView("projects")}>
          Projects (funding)
        </button>
        <button type="button" className={tab(view === "creators")} onClick={() => setView("creators")}>
          Creators
        </button>
      </div>

      {view === "creators" ? (
        <Creators />
      ) : view === "projects" ? (
        <ProjectReview />
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            {[...STATUSES.filter(([v]) => v !== "accepted" || data?.counts?.accepted > 0 || filter === "accepted"), ["", "All"]].map(([v, l]) => (
              <button key={v || "all"} type="button" className={tab(filter === v)} onClick={() => setFilter(v)}>
                {l}
                {v && data?.counts ? ` (${data.counts[v] ?? 0})` : ""}
              </button>
            ))}
          </div>
          <div className="mt-5 space-y-4">
            {!data ? (
              <p className="text-black">Loading...</p>
            ) : !data.films.length ? (
              <p className="text-black">No film here.</p>
            ) : (
              data.films.map((f) => <FilmCard key={`${f.id}-${f.status}-${f.message}`} film={f} onSaved={load} onDeleted={load} />)
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CreatorReview;
