"use client";

import axios from "axios";
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { BACKEND_URL } from "@/utils/backend";

// Who is emailed when a creator presents a film or a project. Emails go out
// through Resend (resend.com); the API key is write-only - once saved it is
// never shown again, only "a key is saved".
const api = `${BACKEND_URL}/api/creatoradmin/notify`;
const containerId = "creator-review";
const input = "border border-black px-3 py-2 outline-0 w-full text-black";

const NotifySettings = () => {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(null);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios
      .get(api)
      .then(({ data }) => setN(data.notify))
      .catch(() => {});
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await axios.put(api, { notifyEmails: n.notifyEmails, fromAddress: n.fromAddress, enabled: n.enabled, resendApiKey: key });
      setN(data.notify);
      setKey("");
      toast.success("Notification settings saved", { containerId });
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not save", { containerId });
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    try {
      const { data } = await axios.post(`${api}/test`);
      toast.success(data.message, { containerId });
    } catch (e) {
      toast.error(e?.response?.data?.message || "Test failed", { containerId });
    } finally {
      setBusy(false);
    }
  };

  if (!n) return null;
  const active = n.hasKey && n.notifyEmails && n.enabled;

  return (
    <div className="mt-4 border border-yellow-400 bg-white p-4 text-black">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left">
        <span className="font-semibold">EMAIL NOTIFICATIONS</span>
        <span className="text-sm">
          {active ? <span className="text-green-700">On - {n.notifyEmails}</span> : <span className="text-gray-500">Not set up yet</span>}
          <span className="ml-3 underline">{open ? "Close" : "Set up"}</span>
        </span>
      </button>
      {open && (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-gray-600">
            Get an email each time a creator presents a film or a project. The menu badge next to &quot;Creator Space&quot; also
            shows how many are waiting for review.
          </p>
          <div>
            <label className="text-sm font-medium">Send notifications to (one or more emails, comma separated)</label>
            <input className={input} value={n.notifyEmails} onChange={(e) => setN({ ...n, notifyEmails: e.target.value })} placeholder="contact@film6.ai" />
          </div>
          <div>
            <label className="text-sm font-medium">Sender</label>
            <input className={input} value={n.fromAddress} onChange={(e) => setN({ ...n, fromAddress: e.target.value })} placeholder="FILM6 <noreply@film6.ai>" />
            <p className="text-xs text-gray-500 mt-1">Must be on a domain verified in your Resend account (e.g. film6.ai).</p>
          </div>
          <div>
            <label className="text-sm font-medium">Resend API key</label>
            <input className={input} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={n.hasKey ? "A key is saved - paste a new one to replace it" : "re_..."} />
            {n.hasKey && <p className="text-xs text-green-700 mt-1">A key is saved.</p>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={n.enabled} onChange={(e) => setN({ ...n, enabled: e.target.checked })} /> Notifications on
          </label>
          <div className="flex gap-3">
            <button type="button" onClick={save} disabled={busy} className="bg-yellow-400 px-5 py-2 font-semibold disabled:opacity-50">
              Save
            </button>
            <button type="button" onClick={test} disabled={busy || !n.hasKey} className="border border-black px-5 py-2 disabled:opacity-40">
              Send a test email
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotifySettings;
