import filmSchema from "../modles/film.js";
import film6tvSchema from "../modles/film6tv.js";

// FILM6 TV: the film catalogue, and the page furniture around it.
//
// Every write here is field-scoped. None of these handlers rebuilds a document
// from the request body, so a save that carries one field cannot blank the
// rest - which is the trap the page update endpoints on this project fall into.

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Accepts whatever form of YouTube link gets pasted and returns the one form an
// iframe can use. Empty stays empty; anything unrecognisable returns null so the
// caller can refuse it rather than storing something that will never play.
const toEmbedUrl = (input) => {
  const trimmed = String(input || "").trim();
  if (!trimmed) return "";

  const patterns = [
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
  }
  return null;
};

// A film with no playable source would render an empty box on the page, so it
// is refused at the door rather than stored.
const hasSource = (film) =>
  Boolean(film.provider === "bunny" ? film.bunnyVideoId : film.youtubeUrl);

// --- catalogue -------------------------------------------------------------

export const getFilms = async (req, res) => {
  try {
    // The website asks for published films only; the panel asks for everything.
    const includeUnpublished = req.query.all === "1";
    const query = includeUnpublished ? {} : { published: true };
    // ?edition=WAIMF%202026 narrows the catalogue to one festival selection, so
    // a second site can render its own films from this same endpoint without a
    // second database or a second admin screen.
    if (req.query.edition) query.edition = req.query.edition;

    const films = await filmSchema
      .find(query)
      .sort({ order: 1, createdAt: -1 });

    return res.status(200).json({ success: true, films });
  } catch (error) {
    console.error("Error fetching films:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch films" });
  }
};

// FILM6's Bunny Stream library ("FILM6 Watch", 1 Dec 2026). Used whenever the
// saved setting is empty: on 16 Dec a page save blanked both fields and the
// whole Watch page went empty. A save can no longer blank them (see
// updateFilm6Tv) and these keep the films playing in any case. Both values are
// public (they are in every player and image URL).
export const BUNNY_DEFAULTS = {
  libraryId: (process.env.BUNNY_LIBRARY_ID || "827246").trim(),
  cdnHost: (process.env.BUNNY_CDN_HOST || "vz-b79d4108-f0f.b-cdn.net").trim(),
};
const libraryIdOf = (doc) => String(doc?.bunnyLibraryId || "").trim() || BUNNY_DEFAULTS.libraryId;

// A Bunny video as pasted in the panel: the bare id, or any Bunny link that
// contains it (play / embed URL, CDN playlist...). Returns the id or "".
const BUNNY_GUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const bunnyGuidOf = (value) => (String(value || "").match(BUNNY_GUID) || [""])[0].toLowerCase();

// The cover picked in Bunny and the length of one video, for a film added by
// hand. Never blocks the save: anything missing simply stays empty.
const bunnyVideoInfo = async (guid) => {
  try {
    const doc = await film6tvSchema.findOne({}).select("+bunnyApiKey").lean();
    const apiKey = process.env.BUNNY_API_KEY || doc?.bunnyApiKey;
    if (!guid || !apiKey || !libraryIdOf(doc)) return {};
    const r = await fetch(
      `https://video.bunnycdn.com/library/${encodeURIComponent(libraryIdOf(doc))}/videos/${guid}`,
      { headers: { AccessKey: apiKey, accept: "application/json" }, signal: AbortSignal.timeout(8000) },
    );
    if (!r.ok) return {};
    const v = await r.json();
    const name = String(v?.thumbnailFileName || "").trim();
    return {
      bunnyThumbnail: /^[A-Za-z0-9._-]{1,120}$/.test(name) && name !== "thumbnail.jpg" ? name : "",
      duration: v?.length ? bunnyMinutes(v.length) : "",
    };
  } catch {
    return {};
  }
};

export const createFilm = async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title) {
      return res
        .status(400)
        .json({ success: false, message: "A title is required" });
    }

    const provider = body.provider === "bunny" ? "bunny" : "youtube";

    let youtubeUrl = "";
    if (provider === "youtube") {
      youtubeUrl = toEmbedUrl(body.youtubeUrl);
      if (youtubeUrl === null) {
        return res.status(400).json({
          success: false,
          message: "That is not a YouTube link",
        });
      }
    }

    const bunnyVideoId = provider === "bunny" ? bunnyGuidOf(body.bunnyVideoId) : "";
    if (provider === "bunny" && !bunnyVideoId) {
      return res.status(400).json({
        success: false,
        message: "That is not a Bunny video link or id (copy it from the video in your Bunny library)",
      });
    }
    const info = bunnyVideoId ? await bunnyVideoInfo(bunnyVideoId) : {};

    const film = await filmSchema.create({
      title: body.title,
      slug: slugify(body.slug || body.title),
      synopsis: body.synopsis || "",
      director: body.director || "",
      year: body.year || "",
      duration: body.duration || info.duration || "",
      category: body.category || "Films",
      order: Number(body.order) || 0,
      poster: body.poster || "",
      alt: body.alt || "",
      provider,
      youtubeUrl,
      bunnyVideoId,
      bunnyThumbnail: info.bunnyThumbnail || "",
      edition: body.edition || "",
      laurels: Array.isArray(body.laurels) ? body.laurels.filter(Boolean) : [],
      titleImage: body.titleImage || "",
      featured: Boolean(body.featured),
      published: body.published === undefined ? true : Boolean(body.published),
    });

    return res.status(201).json({ success: true, film });
  } catch (error) {
    console.error("Error creating film:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create film" });
  }
};

export const updateFilm = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await filmSchema.findById(id);
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Film not found" });
    }

    const body = req.body || {};
    const set = {};

    // Only fields actually present in the request are written. An absent key
    // leaves what is stored alone.
    // The web address follows the title (Francois, 13 Dec: a renamed film kept
    // its old /watch/ address because the panel sends the old slug back with
    // the form). The previous address is kept in oldSlugs so shared links
    // still work (the site redirects them).
    const pushOld = [];
    if (body.title !== undefined) {
      set.title = body.title;
      const next = slugify(String(body.title || ""));
      if (next && next !== existing.slug) {
        set.slug = next;
        if (existing.slug) pushOld.push(existing.slug);
      }
    }

    for (const field of [
      "synopsis",
      "director",
      "year",
      "duration",
      "category",
      "poster",
      "alt",
      "edition",
      "titleImage",
    ]) {
      if (body[field] !== undefined) set[field] = body[field];
    }

    if (body.order !== undefined) set.order = Number(body.order) || 0;
    if (body.featured !== undefined) set.featured = Boolean(body.featured);
    if (body.featuredOrder !== undefined) set.featuredOrder = Number(body.featuredOrder) || 0;
    if (Array.isArray(body.laurels)) set.laurels = body.laurels.filter(Boolean);
    if (body.published !== undefined) set.published = Boolean(body.published);

    const provider =
      body.provider !== undefined
        ? body.provider === "bunny"
          ? "bunny"
          : "youtube"
        : existing.provider;

    if (body.provider !== undefined) set.provider = provider;

    if (body.youtubeUrl !== undefined) {
      const embed = toEmbedUrl(body.youtubeUrl);
      if (embed === null) {
        return res
          .status(400)
          .json({ success: false, message: "That is not a YouTube link" });
      }
      set.youtubeUrl = embed;
    }

    if (body.bunnyVideoId !== undefined) {
      const guid = bunnyGuidOf(body.bunnyVideoId);
      if (String(body.bunnyVideoId).trim() && !guid) {
        return res.status(400).json({
          success: false,
          message: "That is not a Bunny video link or id (copy it from the video in your Bunny library)",
        });
      }
      set.bunnyVideoId = guid;
      if (guid && guid !== existing.bunnyVideoId) {
        const info = await bunnyVideoInfo(guid);
        set.bunnyThumbnail = info.bunnyThumbnail || "";
        if (!existing.duration && !body.duration && info.duration) set.duration = info.duration;
      }
    }

    const update = { $set: set };
    if (pushOld.length) update.$addToSet = { oldSlugs: { $each: pushOld } };
    const updated = await filmSchema.findByIdAndUpdate(id, update, { new: true });

    // A published film with nothing to play is a broken tile on the website, so
    // the state is checked after the merge rather than per field.
    if (updated.published && !hasSource(updated)) {
      return res.status(200).json({
        success: true,
        film: updated,
        warning:
          "This film is published but has no video set, so it will not appear on the website.",
      });
    }

    return res.status(200).json({ success: true, film: updated });
  } catch (error) {
    console.error("Error updating film:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update film" });
  }
};

export const deleteFilm = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await filmSchema.findByIdAndDelete(id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Film not found" });
    }
    return res.status(200).json({ success: true, message: "Film deleted" });
  } catch (error) {
    console.error("Error deleting film:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to delete film" });
  }
};

// --- page furniture --------------------------------------------------------

export const getFilm6Tv = async (req, res) => {
  try {
    // The page must render before anyone has opened the panel, so the document
    // is created on first read rather than being a prerequisite.
    let doc = await film6tvSchema.findOne({});
    if (!doc) doc = await film6tvSchema.create({});

    // Whether a key is saved, never the key itself.
    const keyed = await film6tvSchema.findById(doc._id).select("+bunnyApiKey").lean();
    const film6tv = {
      ...doc.toObject(),
      bunnyLibraryId: libraryIdOf(doc),
      bunnyCdnHost: String(doc.bunnyCdnHost || "").trim() || BUNNY_DEFAULTS.cdnHost,
      hasBunnyKey: Boolean(keyed?.bunnyApiKey || process.env.BUNNY_API_KEY) };
    return res.status(200).json({ success: true, film6tv });
  } catch (error) {
    console.error("Error fetching FILM6 TV settings:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch FILM6 TV settings" });
  }
};

export const updateFilm6Tv = async (req, res) => {
  try {
    let doc = await film6tvSchema.findOne({});
    if (!doc) doc = await film6tvSchema.create({});

    const body = req.body || {};
    const set = {};

    // Dotted paths so a save carrying only the hero cannot blank the call to
    // action, and vice versa.
    for (const [group, fields] of [
      ["hero", ["title", "description", "bgImage", "alt"]],
      ["cta", ["title", "description", "buttonText", "buttonLink"]],
    ]) {
      if (body[group] && typeof body[group] === "object") {
        for (const field of fields) {
          if (body[group][field] !== undefined) {
            set[`${group}.${field}`] = body[group][field];
          }
        }
      }
    }

    if (body.legalText !== undefined) set.legalText = body.legalText;
    // An empty library ID or CDN host is ignored: emptying them takes every
    // Bunny film off the site (16 Dec), so they can only be replaced.
    if (body.bunnyLibraryId !== undefined && String(body.bunnyLibraryId).trim()) {
      set.bunnyLibraryId = String(body.bunnyLibraryId).trim();
    }
    if (body.bunnyCdnHost !== undefined && String(body.bunnyCdnHost).trim()) {
      // Whatever gets pasted ("https://vz-...b-cdn.net/") becomes the bare host.
      set.bunnyCdnHost = String(body.bunnyCdnHost)
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\/.*$/, "");
    }
    // The key is write-only: an empty value leaves the saved one in place, so
    // saving the page (which never receives the key back) cannot erase it.
    // A browser can autofill a saved login password into this field, which
    // then replaced the real key (9 Dec). So a new key must look like a Bunny
    // key and is checked with Bunny before it replaces the saved one.
    if (typeof body.bunnyApiKey === "string" && body.bunnyApiKey.trim()) {
      const key = body.bunnyApiKey.trim();
      if (!/^[A-Za-z0-9-]{30,100}$/.test(key)) {
        return res.status(400).json({
          success: false,
          message: "That is not a Bunny API key (copy it from Bunny > Stream > your library > API). Nothing was saved.",
        });
      }
      const libraryId = String(body.bunnyLibraryId || "").trim() || libraryIdOf(doc);
      if (libraryId) {
        try {
          const r = await fetch(
            `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos?page=1&itemsPerPage=1`,
            { headers: { AccessKey: key, accept: "application/json" }, signal: AbortSignal.timeout(8000) },
          );
          if (r.status === 401 || r.status === 403) {
            return res.status(400).json({
              success: false,
              message: "Bunny refused this API key for this library ID. Nothing was saved - the previous key is kept.",
            });
          }
        } catch {
          // Bunny unreachable: save it anyway, the import will tell.
        }
      }
      set.bunnyApiKey = key;
    }
    const rowName = (v) => String(v ?? "").trim().slice(0, 80);
    if (Array.isArray(body.rowOrder)) {
      set.rowOrder = [...new Set(body.rowOrder.map(rowName).filter(Boolean))].slice(0, 100);
    }
    if (Array.isArray(body.hiddenRows)) {
      set.hiddenRows = [...new Set(body.hiddenRows.map(rowName).filter(Boolean))].slice(0, 100);
    }
    if (body.rowLabels && typeof body.rowLabels === "object" && !Array.isArray(body.rowLabels)) {
      const labels = {};
      for (const [k, v] of Object.entries(body.rowLabels).slice(0, 100)) {
        const key = rowName(k);
        const val = rowName(v);
        // Mongo keys cannot contain "." or start with "$".
        if (key && val && key !== val && !/[.$]/.test(key)) labels[key] = val;
      }
      set.rowLabels = labels;
    }

    if (Array.isArray(body.autoRowsOff)) {
      const allowed = ["FILM6 Originals", "WAIMF 2026 Winners"];
      set.autoRowsOff = [...new Set(body.autoRowsOff.map(String).filter((r) => allowed.includes(r)))];
    }

    // One film's "About the film" text at a time: { synopsis: { slug, text } }.
    const unset = {};
    if (body.synopsis && typeof body.synopsis === "object") {
      const slug = String(body.synopsis.slug || "").trim();
      if (!/^[a-z0-9-]{1,120}$/.test(slug)) {
        return res.status(400).json({ success: false, message: "Invalid film" });
      }
      const text = String(body.synopsis.text ?? "").trim().slice(0, 5000);
      if (text) set[`synopses.${slug}`] = text;
      else unset[`synopses.${slug}`] = "";
    }

    const update = {};
    if (Object.keys(set).length) update.$set = set;
    if (Object.keys(unset).length) update.$unset = unset;
    const updated = Object.keys(update).length
      ? await film6tvSchema.findByIdAndUpdate(doc._id, update, { new: true })
      : doc;

    return res.status(200).json({ success: true, film6tv: updated });
  } catch (error) {
    console.error("Error updating FILM6 TV settings:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update FILM6 TV settings" });
  }
};

// --- import from Bunny -----------------------------------------------------

// The panel's "Import from Bunny" button. Lists the library's videos through
// the Bunny Stream API and adds every finished one that is not yet in the
// catalogue as a film (provider bunny). Existing films are never touched, so
// pressing it again only picks up new uploads. Returns what it did.
const bunnyMinutes = (seconds) => {
  const s = Math.round(Number(seconds) || 0);
  if (!s) return "";
  const m = Math.floor(s / 60);
  return m >= 1 ? `${m} min` : `${s} s`;
};

export const importFromBunny = async (req, res) => {
  try {
    const doc = await film6tvSchema.findOne({}).select("+bunnyApiKey");
    const libraryId = libraryIdOf(doc);
    const apiKey = process.env.BUNNY_API_KEY || doc?.bunnyApiKey;
    if (!libraryId || !apiKey) {
      return res.status(400).json({
        success: false,
        message: "Save the Bunny library ID and API key first.",
      });
    }

    const videos = [];
    for (let page = 1; page <= 20; page += 1) {
      const r = await fetch(
        `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos?page=${page}&itemsPerPage=100&orderBy=date`,
        { headers: { AccessKey: apiKey, accept: "application/json" } },
      );
      if (r.status === 401 || r.status === 403) {
        return res.status(400).json({ success: false, message: "Bunny refused the API key - check the library ID and key." });
      }
      if (!r.ok) {
        return res.status(502).json({ success: false, message: `Bunny answered ${r.status}.` });
      }
      const data = await r.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      videos.push(...items);
      if (items.length < 100) break;
    }

    const existingFilms = await filmSchema.find({ provider: "bunny" }).select("bunnyVideoId bunnyThumbnail").lean();
    const existing = new Set(existingFilms.map((f) => f.bunnyVideoId));

    // The cover chosen in Bunny: only a plain file name is kept.
    const thumbOf = (v) => {
      const name = String(v?.thumbnailFileName || "").trim();
      return /^[A-Za-z0-9._-]{1,120}$/.test(name) && name !== "thumbnail.jpg" ? name : "";
    };

    // Films already here: pick up a cover changed in Bunny since.
    let coversUpdated = 0;
    const byGuid = new Map(videos.filter((v) => v?.guid).map((v) => [v.guid, v]));
    for (const f of existingFilms) {
      const v = byGuid.get(f.bunnyVideoId);
      if (!v) continue;
      const thumb = thumbOf(v);
      if (thumb !== (f.bunnyThumbnail || "")) {
        await filmSchema.updateOne({ _id: f._id }, { $set: { bunnyThumbnail: thumb } });
        coversUpdated += 1;
      }
    }

    // New imports go to the "New on FILM6" row - under the name it has now if
    // it was renamed with other capitals (e.g. "NEW on FILM6").
    const importRow =
      (await filmSchema.distinct("category")).find((c) => String(c || "").trim().toLowerCase() === "new on film6") ||
      "New on FILM6";

    // Bunny status 4 = finished encoding (3 = still processing, 5 = failed).
    let created = 0;
    let processing = 0;
    let failed = 0;
    for (const v of videos) {
      if (!v?.guid || existing.has(v.guid)) continue;
      if (v.status === 5 || v.status === 6) {
        failed += 1;
        continue;
      }
      if (v.status !== 4) {
        processing += 1;
        continue;
      }
      const title = String(v.title || "").replace(/\.(mp4|mov|m4v|webm|mkv)$/i, "").trim() || "Untitled";
      await filmSchema.create({
        title,
        slug: slugify(title),
        provider: "bunny",
        bunnyVideoId: v.guid,
        bunnyThumbnail: thumbOf(v),
        duration: bunnyMinutes(v.length),
        category: importRow,
        // Imported films start OFF Watch (Francois, 9 Dec): switch each one on
        // in the catalogue once it is ready.
        published: false,
      });
      created += 1;
    }

    return res.status(200).json({
      success: true,
      total: videos.length,
      created,
      processing,
      failed,
      coversUpdated,
      alreadyThere: videos.length - created - processing - failed,
    });
  } catch (error) {
    console.error("Error importing from Bunny:", error);
    return res.status(500).json({ success: false, message: "Import from Bunny failed." });
  }
};
