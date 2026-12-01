import SiteText, { SITE_TEXT_FIELDS, SITE_TEXT_KEYS } from "../modles/siteText.js";

const MAX_LENGTH = 5000;

// Public: the field list (with defaults) and what has been edited. The site
// reads `pages`; the admin also uses `fields` to build its form.
export const getSiteText = async (req, res) => {
  try {
    const doc = await SiteText.findOne({}).lean();
    res.set("Cache-Control", "no-store");
    return res.status(200).json({ success: true, fields: SITE_TEXT_FIELDS, pages: doc?.pages || {} });
  } catch (error) {
    console.error("getSiteText:", error);
    return res.status(500).json({ success: false, message: "Could not load the texts" });
  }
};

// Signed-in (the global write gate): saves one page's texts. Only keys on the
// field list are kept; an empty value means "use the default" and is removed.
export const updateSiteText = async (req, res) => {
  try {
    const { page, values } = req.body || {};
    const allowed = typeof page === "string" && Object.hasOwn(SITE_TEXT_KEYS, page) ? SITE_TEXT_KEYS[page] : null;
    if (!allowed) return res.status(400).json({ success: false, message: "Unknown page" });
    if (!values || typeof values !== "object" || Array.isArray(values)) {
      return res.status(400).json({ success: false, message: "Nothing to save" });
    }

    const set = {};
    const unset = {};
    for (const [key, raw] of Object.entries(values)) {
      if (!allowed.has(key)) continue;
      const value = String(raw ?? "").slice(0, MAX_LENGTH);
      if (value.trim() === "") unset[`pages.${page}.${key}`] = "";
      else set[`pages.${page}.${key}`] = value;
    }

    const update = {};
    if (Object.keys(set).length) update.$set = set;
    if (Object.keys(unset).length) update.$unset = unset;
    if (!Object.keys(update).length) return res.status(400).json({ success: false, message: "Nothing to save" });

    const doc = await SiteText.findOneAndUpdate({}, update, { new: true, upsert: true }).lean();
    return res.status(200).json({ success: true, pages: doc?.pages || {} });
  } catch (error) {
    console.error("updateSiteText:", error);
    return res.status(500).json({ success: false, message: "Could not save the texts" });
  }
};
