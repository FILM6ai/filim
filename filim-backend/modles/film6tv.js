import mongoose from "mongoose";

// The page furniture for FILM6 TV - everything that is not a film.
//
// A single document. Kept apart from the films so that editing a headline can
// never touch the catalogue, and so the page has something to render before any
// film exists.
const Film6TvSchema = new mongoose.Schema(
  {
    hero: {
      title: { type: String, default: "FILM6 TV" },
      description: { type: String, default: "" },
      // Optional background. A film can be featured instead - see `featured`
      // on the film model.
      bgImage: { type: String, default: "" },
      alt: { type: String, default: "" },
    },

    // The block aimed at film-makers: the reason this page exists before the
    // festival.
    cta: {
      title: { type: String, default: "Get your film on FILM6 TV" },
      description: { type: String, default: "" },
      buttonText: { type: String, default: "Submit your film" },
      buttonLink: { type: String, default: "/contact" },
    },

    // Deliberately empty and deliberately his. Anything a film-maker is asked
    // to agree to has to be written by FILM6, not invented here, so this is a
    // slot rather than a default. The page hides the block when it is blank.
    legalText: { type: String, default: "" },

    // Bunny Stream video library id. Stored once, not per film.
    bunnyLibraryId: { type: String, default: "" },
    // The library's pull-zone host (e.g. vz-xxxxxxxx-xxx.b-cdn.net). Bunny
    // posters and hover previews live there; it is NOT derivable from the id.
    bunnyCdnHost: { type: String, default: "" },
    // The library's API key, used only by the panel's "Import from Bunny".
    // A secret: `select: false` keeps it out of every read, including the
    // public settings endpoint; the backend loads it explicitly when needed.
    // BUNNY_API_KEY in the environment takes priority when set.
    bunnyApiKey: { type: String, default: "", select: false },

    // The order the rows appear in on the page. A category not listed here
    // still renders, after these.
    rowOrder: [{ type: String }],
    // Display names for rows: { "WAIMF 2026 Winners": "Festival Winners" }.
    // Lets the automatic rows be renamed; panel rows are renamed by moving
    // their films (admin > Rows on Watch).
    rowLabels: { type: mongoose.Schema.Types.Mixed, default: {} },
    // Rows not shown on Watch (their films stay in the catalogue).
    hiddenRows: [{ type: String }],
    // "About the film" text for the films that are not in the catalogue (WAIMF
    // winners from the festival data, FILM6 Originals from the home page),
    // keyed by the film's Watch slug: { "monkey-king-legend": "..." }.
    // A catalogue film uses its own Synopsis field first.
    synopses: { type: mongoose.Schema.Types.Mixed, default: {} },
    // Automatic rows switched off for good (made into normal rows whose films
    // are in the catalogue): "FILM6 Originals" and/or "WAIMF 2026 Winners".
    autoRowsOff: [{ type: String }],
  },
  { timestamps: true },
);

const film6tvSchema =
  mongoose.models.film6tv || mongoose.model("film6tv", Film6TvSchema);
export default film6tvSchema;
