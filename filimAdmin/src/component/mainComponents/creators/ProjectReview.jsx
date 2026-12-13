"use client";

import axios from "axios";
import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { BACKEND_URL } from "@/utils/backend";

// Projects presented for funding in the Creator Space. Setting a status (and
// an optional message) is what the creator sees in "My projects".

const api = `${BACKEND_URL}/api/creatoradmin`;
const containerId = "creator-review";
const STATUSES = [
  ["under_review", "Under review"],
  ["shortlisted", "Shortlisted"],
  ["funded", "Funded"],
  ["not_selected", "Not selected"],
];
const LABEL = Object.fromEntries(STATUSES);
const COLOR = {
  under_review: "bg-yellow-100 text-yellow-800",
  shortlisted: "bg-blue-100 text-blue-800",
  funded: "bg-green-100 text-green-800",
  not_selected: "bg-gray-200 text-gray-700",
};
const FORMAT = { feature: "Feature film", short: "Short film", series: "Series", documentary: "Documentary", music_video: "Music video", other: "Other" };
const STAGE = { development: "Development", pre_production: "Pre-production", production: "Production", post_production: "Post-production" };
const input = "border border-black px-3 py-2 outline-0 w-full text-black";
const money = (n, c) => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n || 0);
  } catch {
    return `${n || 0} ${c}`;
  }
};

const Row = ({ label, children }) =>
  children ? (
    <div className="mt-2 text-sm text-black">
      <span className="font-semibold">{label}: </span>
      <span className="whitespace-pre-line">{children}</span>
    </div>
  ) : null;

const ProjectCard = ({ project, onChanged }) => {
  const [status, setStatus] = useState(project.status);
  const [message, setMessage] = useState(project.message || "");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const changed = status !== project.status || message !== (project.message || "");
  const c = project.creator;

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await axios.patch(`${api}/projects/${project.id}`, { status, message });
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
      onChanged();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not save", { containerId });
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${project.title}" for good? The creator will no longer see it.`)) return;
    try {
      await axios.delete(`${api}/projects/${project.id}`);
      onChanged();
    } catch {
      toast.error("Could not delete", { containerId });
    }
  };

  return (
    <div className="border border-gray-300 bg-white p-4">
      <div className="flex gap-4">
        <div className="h-36 w-24 shrink-0 bg-gray-200 overflow-hidden">
          {project.poster && <img src={project.poster} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-black">{project.title}</h3>
              <p className="text-sm text-gray-600">
                {[
                  FORMAT[project.format],
                  project.orientation === "vertical" ? "Vertical 9:16" : "Horizontal 16:9",
                  STAGE[project.stage],
                  project.genre,
                  project.productionDuration && `${project.productionDuration} production`,
                  `sent ${new Date(project.createdAt).toLocaleDateString()}`,
                  project.acceptedTermsAt && `Terms accepted ${new Date(project.acceptedTermsAt).toLocaleDateString()}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 ${COLOR[project.status]}`}>{LABEL[project.status]}</span>
          </div>
          {c && (
            <p className="mt-2 text-sm text-black">
              <b>{c.name}</b> · {c.email}
              {c.country ? ` · ${c.country}` : ""}
            </p>
          )}
          {project.logline && <p className="mt-2 text-sm italic text-black">{project.logline}</p>}
          <p className="mt-2 text-sm text-black">
            <b>Budget</b> {money(project.totalBudget, project.currency)} · <b>Looking for</b> {money(project.amountSought, project.currency)}
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-sm">
            {project.trailerUrl && (
              <a href={project.trailerUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">
                Trailer
              </a>
            )}
            {project.pitchDeckUrl && (
              <a href={project.pitchDeckUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">
                Pitch deck
              </a>
            )}
            <button type="button" onClick={() => setOpen(!open)} className="underline text-black">
              {open ? "Hide details" : "Synopsis, funding use, team"}
            </button>
          </div>
          {open && (
            <div className="mt-2 border-t border-gray-200 pt-2">
              <Row label="Synopsis">{project.synopsis}</Row>
              <Row label="Funding for">{project.fundingUse}</Row>
              <Row label="Team">{project.team}</Row>
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3">
        <div>
          <label className="text-sm text-black font-medium">Status</label>
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map(([v, l]) => (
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
        <button type="button" onClick={save} disabled={!changed || saving} className="bg-yellow-400 text-black font-semibold px-5 py-2 disabled:opacity-40">
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={remove} className="text-sm text-red-600 underline">
          Delete
        </button>
      </div>
    </div>
  );
};

const ProjectReview = () => {
  const [filter, setFilter] = useState("under_review");
  const [data, setData] = useState(null);
  const load = useCallback(
    () =>
      axios
        .get(`${api}/projects`, { params: filter ? { status: filter } : {} })
        .then(({ data }) => setData(data))
        .catch(() => toast.error("Could not load the projects", { containerId })),
    [filter],
  );
  useEffect(() => {
    load();
  }, [load]);
  const tab = (active) => `px-4 py-2 border border-black text-sm font-semibold ${active ? "bg-yellow-400" : "bg-white"} text-black`;

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-2">
        {[...STATUSES, ["", "All"]].map(([v, l]) => (
          <button key={v || "all"} type="button" className={tab(filter === v)} onClick={() => setFilter(v)}>
            {l}
            {v && data?.counts ? ` (${data.counts[v] ?? 0})` : ""}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-4">
        {!data ? (
          <p className="text-black">Loading...</p>
        ) : !data.projects.length ? (
          <p className="text-black">No project here.</p>
        ) : (
          data.projects.map((p) => <ProjectCard key={`${p.id}-${p.status}-${p.message}`} project={p} onChanged={load} />)
        )}
      </div>
    </>
  );
};

export default ProjectReview;
