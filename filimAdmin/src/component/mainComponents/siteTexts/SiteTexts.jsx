"use client";

import axios from "axios";
import React, { useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { BACKEND_URL } from "@/utils/backend";

// NEW DESIGN TEXTS (FILM6 V2): the small words the new design adds around the
// page content - buttons, small lines above titles, the landing page's
// Featured box, the Creator Space page, the cookie notice.
//
// The list of fields comes from the backend (modles/siteText.js), so the form
// always matches what the website reads. An empty box shows the default.
const SiteTexts = () => {
  const [fields, setFields] = useState([]);
  const [pages, setPages] = useState({});
  const [active, setActive] = useState("home");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const endpoint = `${BACKEND_URL}/api/sitetext`;
  const containerId = "site-texts";

  useEffect(() => {
    axios
      .get(endpoint)
      .then(({ data }) => {
        setFields(data?.fields || []);
        setPages(data?.pages || {});
      })
      .catch(() => toast.error("Could not load the texts", { containerId }))
      .finally(() => setLoading(false));
  }, [endpoint]);

  const page = fields.find((p) => p.page === active);
  const values = pages[active] || {};
  const setValue = (key, value) => setPages({ ...pages, [active]: { ...values, [key]: value } });

  const handleSave = async () => {
    if (!page) return;
    setSaving(true);
    try {
      // Every field of the page is sent: an empty one goes back to its default.
      const payload = {};
      for (const g of page.groups) for (const f of g.fields) payload[f.key] = values[f.key] ?? "";
      const { data } = await axios.put(endpoint, { page: active, values: payload });
      setPages(data?.pages || pages);
      toast.success(`${page.title} texts saved`, { containerId });
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save", { containerId });
    } finally {
      setSaving(false);
    }
  };

  const input = "border border-black px-3 py-2 outline-0 w-full";

  return (
    <div className="p-6 bg-white">
      <ToastContainer containerId={containerId} position="top-right" autoClose={3000} />
      <h1 className="text-2xl font-bold text-black">New design texts</h1>
      <p className="text-sm text-gray-600 mt-1 max-w-3xl">
        Buttons, small lines above titles and the other short texts of the new design. The big content of each page
        (titles, pictures, sections) is still edited in Pages. Leave a box empty to use the text shown in grey.
      </p>

      {loading ? (
        <p className="mt-6 text-black">Loading...</p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {fields.map((p) => (
              <button
                key={p.page}
                type="button"
                onClick={() => setActive(p.page)}
                className={`px-4 py-2 border border-black text-sm font-semibold ${
                  active === p.page ? "bg-yellow-400 text-black" : "bg-white text-black"
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>

          {page?.groups.map((g) => (
            <div key={g.title} className="mt-6 border border-yellow-400 p-4">
              <h2 className="text-black font-semibold mb-3 uppercase">{g.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {g.fields.map((f) => {
                  const value = values[f.key] ?? "";
                  const wide = f.type === "textarea";
                  return (
                    <div key={f.key} className={wide ? "md:col-span-2" : ""}>
                      <label className="text-black text-sm font-medium">{f.label}</label>
                      {f.type === "yesno" ? (
                        <select className={input} value={value || f.default} onChange={(e) => setValue(f.key, e.target.value)}>
                          <option value="yes">Yes</option>
                          <option value="no">No</option>
                        </select>
                      ) : f.type === "textarea" ? (
                        <textarea
                          className={input}
                          rows={Math.min(6, Math.max(3, String(f.default).split("\n").length))}
                          placeholder={f.default}
                          value={value}
                          onChange={(e) => setValue(f.key, e.target.value)}
                        />
                      ) : (
                        <input
                          className={input}
                          placeholder={f.default}
                          value={value}
                          onChange={(e) => setValue(f.key, e.target.value)}
                        />
                      )}
                      {f.help && <p className="text-xs text-gray-500 mt-1">{f.help}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mt-6">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !page}
              className="bg-yellow-400 text-black font-semibold px-6 py-2 disabled:opacity-50"
            >
              {saving ? "Saving..." : `Save ${page?.title || ""} texts`}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default SiteTexts;
