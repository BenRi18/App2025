#!/usr/bin/env node
// verifyPatch.js — confirm this patch actually landed.
//
// Run from the repo root:   node verifyPatch.js
//
// Exists because several previous zips were only partly applied, leaving the
// repo in a state that looked fine until something threw at runtime. This
// checks the files are present AND that the wiring inside them is real, rather
// than just that a file with the right name exists.

const fs = require("fs");
const path = require("path");

const root = process.cwd();
const R = (p) => fs.readFileSync(path.join(root, p), "utf8");
const exists = (p) => fs.existsSync(path.join(root, p));

let pass = 0, fail = 0;
function chk(label, cond, hint = "") {
  if (cond) { pass++; console.log("  ok   " + label); }
  else      { fail++; console.log("  FAIL " + label + (hint ? "  -> " + hint : "")); }
}
function section(name) { console.log("\n" + name); }

// ── Files present ─────────────────────────────────────────────────────────────
section("Files");
const NEW_FILES = [
  "BackEnd/utils/fitSignals.js",
  "FrontEnd/constants/themes.js",
  "FrontEnd/constants/backdropImages.js",
  "FrontEnd/context/ThemeContext.js",
  "FrontEnd/components/BloomAvatar.js",
  "FrontEnd/components/WhyModal.js",
  "FrontEnd/screens/user/AvailabilityScreen.js",
  "FrontEnd/screens/user/NotificationSettingsScreen.js",
  "FrontEnd/screens/user/AppearanceScreen.js",
];
for (const f of NEW_FILES) chk(f, exists(f), "file missing — unzip did not fully apply");

const IMAGES = ["bar","cafe","clinic","dining","garage","gym","harbour","kitchen",
                "office","outdoors","retail","sea","site","wellness","workshop"];
const missingImgs = IMAGES.filter((n) => !exists(`FrontEnd/assets/backdrops/${n}.png`));
chk(`all 15 backdrop images present`, missingImgs.length === 0, `missing: ${missingImgs.join(", ")}`);

if (fail > 0) {
  console.log(`\n${fail} file(s) missing — fix those before trusting the checks below.\n`);
}

// ── Backend wiring ────────────────────────────────────────────────────────────
section("Backend");
try {
  const user = R("BackEnd/models/User.js");
  chk("User.shift_pattern",      user.includes("shift_pattern:"));
  chk("User.notification_prefs", user.includes("notification_prefs:"));
  chk("User.theme",              user.includes("theme:"));
  chk("start-timing enum intact", user.includes('"within-a-month"'),
      "the old `availability` field should NOT have been replaced");

  const jl = R("BackEnd/models/JobListing.js");
  chk("Listing.shift_pattern",      jl.includes("shift_pattern:"));
  chk("Listing.languages_required", jl.includes("languages_required:"));
  chk("geo default:undefined kept", (jl.match(/default: undefined/g) || []).length >= 2,
      "without this every insert fails on the 2dsphere index");

  const ms = R("BackEnd/utils/matchScore.js");
  chk("matchScore uses fitSignals", ms.includes('from "./fitSignals.js"'));
  chk("match_explain emitted",      ms.includes("match_explain:"));
  const weights = [...ms.matchAll(/^\s{2}(\w+):\s+(\d+),/gm)].map((m) => Number(m[2]));
  const sum = weights.reduce((a, b) => a + b, 0);
  chk(`weights sum to 100 (got ${sum})`, sum === 100);

  const nc = R("BackEnd/utils/notifyCompatible.js");
  chk("quiet hours honoured", nc.includes("inQuietHours"));
  chk("daily cap honoured",   nc.includes("alreadyToday >= cap"));
  chk("user threshold used",  nc.includes("prefs.threshold"));

  const auth = R("BackEnd/routes/auth.js");
  chk("PUT /auth/me writes languages",     auth.includes('"languages"'));
  chk("PUT /auth/me writes shift_pattern", auth.includes('"shift_pattern"'));
  chk("sent_today not client-writable",    !auth.includes('"notification_prefs.sent_today"'),
      "the daily cap would be resettable from the app");

  for (const f of ["routes/jobs.js", "routes/matches.js", "routes/questionnaire.js"]) {
    const lines = R("BackEnd/" + f).split("\n")
      .filter((l) => l.includes("new: true") && !l.trim().startsWith("//"));
    chk(`${f} free of deprecated new:true`, lines.length === 0);
  }
} catch (e) {
  console.log("  FAIL could not read a backend file: " + e.message);
  fail++;
}

// ── Frontend wiring ───────────────────────────────────────────────────────────
section("Frontend");
try {
  const app = R("FrontEnd/App.js");
  chk("ThemeProvider mounted", app.includes("<ThemeProvider>"));
  chk("ThemeProvider inside AuthProvider",
      app.indexOf("<AuthProvider>") < app.indexOf("<ThemeProvider>"),
      "the theme is derived from the signed-in user");

  const ua = R("FrontEnd/screens/UserApp.js");
  for (const s of ["Availability", "Notifications", "Appearance", "EditProfile", "ChangePassword"]) {
    chk(`${s} screen registered`, ua.includes(`name="${s}"`));
  }

  const ss = R("FrontEnd/screens/user/SwipeScreen.js");
  chk("deck passes onWhy",   ss.includes("onWhy={setWhyItem}"));
  chk("one WhyModal mounted", (ss.match(/<WhyModal/g) || []).length === 1);

  const jb = R("FrontEnd/components/JobBackdrop.js");
  chk("photo mode present",        jb.includes("ImageBackground"));
  chk("motif fallback preserved",  jb.includes("function Motif"));
  chk("thumbnails keep their size", jb.includes("CARD_HEIGHT_FLOOR"),
      "without this, picker thumbnails stretch to 176px");

  const bim = R("FrontEnd/constants/backdropImages.js");
  const reqs = [...bim.matchAll(/require\("\.\.\/assets\/backdrops\/(\w+)\.png"\)/g)].map((m) => m[1]);
  const broken = reqs.filter((n) => !exists(`FrontEnd/assets/backdrops/${n}.png`));
  chk("every require() points at a real image", broken.length === 0, broken.join(", "));

  const bd = R("FrontEnd/constants/backdrops.js");
  chk("all 29 backdrops carry an image key", (bd.match(/image: "/g) || []).length === 29);
} catch (e) {
  console.log("  FAIL could not read a frontend file: " + e.message);
  fail++;
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) {
  console.log("Re-extract the zip over the repo root, overwriting when asked.\n");
  process.exit(1);
}
console.log("Patch applied cleanly.\n");
