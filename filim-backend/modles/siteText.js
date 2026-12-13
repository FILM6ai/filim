import mongoose from "mongoose";

// FILM6 V2 texts: the small words the new design adds around the panel's own
// content (eyebrows, buttons, the landing page's Featured box, the Creator
// Space page, the cookie notice...).
//
// One document: { pages: { home: { heroEyebrow: "...", ... }, creators: {...} } }.
// Only what was edited is stored; anything missing shows the default below.
// SITE_TEXT_FIELDS is the single list of what can be edited: the admin builds
// its form from it and the API refuses any key that is not on it.

const f = (key, label, def = "", type = "text", help = "") => ({ key, label, default: def, type, help });

export const SITE_TEXT_FIELDS = [
  {
    page: "home",
    title: "Home",
    groups: [
      {
        title: "Header",
        fields: [
          f("heroEyebrow", "Small line above the title", "AI film studio"),
          f("heroWatchText", "Button 1 (white) text", "Watch FILM6"),
          f("heroWatchLink", "Button 1 (white) link", "/watch"),
          f("heroButton1Text", "Button 2 text", "Present your film"),
          f("heroButton1Link", "Button 2 link", "/creators"),
          f("heroButton2Text", "Button 3 text", "Our productions", "text", "Leave empty to hide the button."),
          f("heroButton2Link", "Button 3 link", "/production"),
        ],
      },
      {
        title: "Featured box (right of the header)",
        fields: [
          f("featuredShow", "Show the box", "yes", "yesno"),
          f("featuredLabel", "Small label", "Featured"),
          f("featuredTitle", "Title", "", "text", "Empty = the title of the Home > Videos section."),
          f("featuredText", "Text", "", "textarea", "Empty = the description of the Home > Videos section."),
          f("featuredButtonText", "Button text", "Play"),
          f(
            "featuredLink",
            "YouTube link or page link",
            "",
            "text",
            "A YouTube or Bunny link (the Bunny \"Video play URL\") plays in the page. Any other link (e.g. /production) opens it. Empty = the Home > Videos video.",
          ),
        ],
      },
      {
        title: "Moving words band",
        fields: [
          f(
            "marquee",
            "Words (one per line)",
            "Human vision\nAI cinema\nOriginal worlds\nWAIMF festival\nPresent your film",
            "textarea",
          ),
        ],
      },
      {
        title: "\"Present your film\" band",
        fields: [
          f("presentEyebrow", "Small line", "Creator space"),
          f("presentTitle", "Title (white part)", "Present your"),
          f("presentTitleAccent", "Title (blue part)", "film."),
          f(
            "presentText",
            "Text",
            "A few minutes, no risk. Selected films join the FILM6 streaming catalogue and our opportunities for creators.",
            "textarea",
          ),
          f("presentButtonText", "Button text", "Present your film"),
          f("presentButtonLink", "Button link", "/creators"),
          f("presentNote", "Small note under the button", "Free for creators"),
        ],
      },
      {
        title: "Small lines above each section",
        fields: [
          f("advanceEyebrow", "Section 1 (Advance)", "FILM6"),
          f("toplistEyebrow", "Section 2 (Top list)", "Studio"),
          f("videosEyebrow", "Video 1", "Production"),
          f("robotEyebrow", "Section 3 (Robot)", "Production"),
          f("competateEyebrow", "Section 4 (Competate)", "Festival"),
          f("videos2Eyebrow", "Video 2", "Watch"),
        ],
      },
    ],
  },
  {
    page: "creators",
    title: "Creator Space",
    groups: [
      {
        title: "Header",
        fields: [
          f("eyebrow", "Small line above the title", "Creator space"),
          f("title", "Title (white part)", "Present your"),
          f("titleAccent", "Title (blue part)", "film."),
          f(
            "text",
            "Text",
            "The FILM6 Creator Space is where AI filmmakers present their films to join the FILM6 streaming catalogue. Selected films are shown on FILM6 and open the door to our opportunities for creators.",
            "textarea",
          ),
          f("button1Text", "Button 1 text", "Present your film", "text", "Logged-in creators see \"Go to my space\" instead of both buttons."),
          f("button1Link", "Button 1 link", "/creators/join"),
          f("button2Text", "Button 2 text", "Log in", "text", "Leave empty to hide the button."),
          f("button2Link", "Button 2 link", "/creators/login"),
        ],
      },
      {
        title: "The 4 steps",
        fields: [
          f("step1Title", "Step 1 title", "Create your profile"),
          f("step1Text", "Step 1 text", "Photo, short bio and your links: your page as a creator on FILM6.", "textarea"),
          f("step2Title", "Step 2 title", "Present your film"),
          f(
            "step2Text",
            "Step 2 text",
            "Title, duration, logline and a link to watch it. That is all we need to review it.",
            "textarea",
          ),
          f("step3Title", "Step 3 title", "Follow the status"),
          f(
            "step3Text",
            "Step 3 text",
            "Under review, accepted or not selected: you always see where your film stands.",
            "textarea",
          ),
          f("step4Title", "Step 4 title", "Opportunities"),
          f(
            "step4Text",
            "Step 4 text",
            "Submit your work to open calls: WAIMF entries, AI credits, gigs and cash prizes.",
            "textarea",
          ),
        ],
      },
      {
        title: "Films row (under the steps)",
        fields: [
          f("catalogueTitle", "Row title", "Discover the catalogue"),
          f("catalogueLink", "Link text (to Watch)", "See all on Watch"),
        ],
      },
    ],
  },
  {
    page: "studio",
    title: "Studio",
    groups: [
      {
        title: "Header",
        fields: [
          f("heroEyebrow", "Small line above the title", "Studio"),
          f("button1Text", "Button 1 text", "Creator Space"),
          f("button1Link", "Button 1 link", "/creators"),
          f("button2Text", "Button 2 text", "Our productions", "text", "Leave empty to hide the button."),
          f("button2Link", "Button 2 link", "/production"),
          f("universesEyebrow", "Small line above the universes", "FILM6 Studio"),
        ],
      },
      {
        title: "Small lines above each section",
        fields: [
          f("videosEyebrow", "Video 1", "Studio"),
          f("toplistEyebrow", "Section 2", "Studio"),
          f("competateEyebrow", "Section 3", "Worlds"),
          f("toplist2Eyebrow", "Section 4", "Genres"),
          f("videos2Eyebrow", "Video 2", "Create"),
          f("competate2Eyebrow", "Section 5", "Open source"),
          f("toplist3Eyebrow", "Section 6", "Science fiction"),
          f("competate3Eyebrow", "Section 7", "Animation"),
        ],
      },
    ],
  },
  {
    page: "production",
    title: "Production",
    groups: [
      {
        title: "Header",
        fields: [
          f("heroEyebrow", "Small line above the title", "Production"),
          f("buttonText", "Button text", "Work with us", "text", "Leave empty to hide the button."),
          f("buttonLink", "Button link", "/contact"),
        ],
      },
      {
        title: "Small lines above each section",
        fields: [
          f("advanceEyebrow", "Section 1", "AI production"),
          f("toplistEyebrow", "Section 2", "Full service"),
          f("videosEyebrow", "Video 1", "Production"),
          f("robotEyebrow", "Section 3", "Open source"),
          f("competateEyebrow", "Section 4", "Interactive"),
          f("videos2Eyebrow", "Video 2", "Create"),
        ],
      },
    ],
  },
  {
    page: "festival",
    title: "Festival",
    groups: [
      {
        title: "Header",
        fields: [
          f("heroEyebrow", "Small line above the title", "WAIMF Festival"),
          f("button2Text", "Second button text", "waimf.org", "text", "The first button is the one set in Pages > Festival. Leave empty to hide."),
          f("button2Link", "Second button link", "https://www.waimf.org"),
        ],
      },
      {
        title: "Small lines above each section",
        fields: [
          f("advanceEyebrow", "Section 1", "WAIMF"),
          f("toplistEyebrow", "Section 2", "Next edition"),
          f("videosEyebrow", "Video 1", "WAIMF"),
          f("robotEyebrow", "Section 3", "Selection"),
          f("videos3Eyebrow", "Video 2", "WAIMF"),
          f("competateEyebrow", "Section 4", "Awards"),
          f("videos4Eyebrow", "Video 3", "Winners"),
          f("videos2Eyebrow", "Last video", "Winners"),
        ],
      },
    ],
  },
  {
    page: "news",
    title: "News",
    groups: [
      {
        title: "Header",
        fields: [
          f("heroEyebrow", "Small line above the title", "News"),
          f("videoEyebrow", "Small line above the video", "Video"),
        ],
      },
    ],
  },
  {
    page: "cookies",
    title: "Cookie notice",
    groups: [
      {
        title: "Cookie notice",
        fields: [
          f("title", "Title", "Cookies on FILM6"),
          f(
            "text",
            "Text",
            "We use cookies to improve your experience, analyse site traffic and personalise content.",
            "textarea",
          ),
          f("acceptText", "Accept button", "Accept"),
          f("declineText", "Decline button", "Decline"),
          f("linkText", "Link text", "Privacy Policy", "text", "Leave empty to hide the link."),
          f("linkUrl", "Link", "/privacy"),
        ],
      },
    ],
  },
];

// page -> Set of allowed keys, for validating saves.
export const SITE_TEXT_KEYS = Object.fromEntries(
  SITE_TEXT_FIELDS.map((p) => [p.page, new Set(p.groups.flatMap((g) => g.fields.map((x) => x.key)))]),
);

const SiteTextSchema = new mongoose.Schema(
  { pages: { type: mongoose.Schema.Types.Mixed, default: {} } },
  { timestamps: true, minimize: false },
);

export default mongoose.models.SiteText || mongoose.model("SiteText", SiteTextSchema);
