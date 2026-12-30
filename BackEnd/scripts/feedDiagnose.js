// BackEnd/scripts/feedDiagnose.js — why does a user's swipe deck show so few jobs?
//
// Read-only: it changes nothing in the database. It repeats the filters that
// GET /jobs/feed applies and reports, for every job listing, the first one
// that hides it from this user.
//
//   node scripts/feedDiagnose.js user@email.com              (uses the user's last app location)
//   node scripts/feedDiagnose.js user@email.com 28.92 -13.66 (or give lat lng yourself)
//
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../db.js";
import User from "../models/User.js";
import Business from "../models/Business.js";
import JobListing from "../models/JobListing.js";
import Swipe from "../models/Swipe.js";

// Keep in step with FEED_RADIUS_KM in routes/jobs.js
const FEED_RADIUS_KM = { "5km": 15, "10km": 25, "25km": 50, "any": 100 };
const FEED_LIMIT = 50;

function km(a, b) {
  const R = 6371, rad = x => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function main() {
  const [email, latArg, lngArg] = process.argv.slice(2);
  if (!email) {
    console.log("Usage: node scripts/feedDiagnose.js <user email> [lat lng]");
    process.exit(1);
  }

  await connectDB();

  const user = await User.findOne({ email: email.toLowerCase() })
    .select("name email role travel_distance last_location hidden_businesses muted_archetypes");
  if (!user) { console.log(`❌ No user with email ${email}`); return done(); }
  if (user.role && user.role !== "user") {
    console.log(`❌ ${email} has role "${user.role}" — only "user" accounts get a feed (403 otherwise).`);
    return done();
  }

  // Position: given on the command line, else the last one the app sent
  let pos = null, posSource = "none";
  if (latArg != null && lngArg != null) {
    pos = [Number(latArg), Number(lngArg)]; posSource = "command line";
  } else if (user.last_location?.lat != null) {
    pos = [user.last_location.lat, user.last_location.lng];
    posSource = `last app location (${user.last_location.at?.toISOString?.() ?? "unknown time"})`;
  }

  const radiusKm = FEED_RADIUS_KM[(user.travel_distance ?? "").toLowerCase()] ?? 50;

  console.log(`\n👤 ${user.name ?? ""} <${user.email}>`);
  console.log(`   travel_distance: ${user.travel_distance ?? "(not set)"} → feed radius ${radiusKm} km`);
  console.log(`   position: ${pos ? pos.map(n => n.toFixed(4)).join(", ") : "unknown"} — ${posSource}`);
  if (!pos) console.log("   (without a position the app's feed uses newest-first with no distance limit)");

  // What the feed filters on
  const swipes = await Swipe.find({ user_id: user._id }).select("business_id job_id direction");
  const swipedJob = new Map(), legacyBiz = new Set();
  for (const s of swipes) {
    if (s.job_id) swipedJob.set(String(s.job_id), s.direction);
    // Same rule as the feed: only a job-less APPLICATION hides a whole business
    else if (s.direction === "right") legacyBiz.add(String(s.business_id));
  }
  const hidden = new Set((user.hidden_businesses ?? []).map(String));
  const muted  = new Set(user.muted_archetypes ?? []);

  const jobs = await JobListing.find({})
    .select("job_title business_id is_active archetype geo location createdAt");
  const bizIds = [...new Set(jobs.map(j => String(j.business_id)))];
  const bizMap = new Map(
    (await Business.find({ _id: { $in: bizIds } }).select("business_name"))
      .map(b => [String(b._id), b.business_name])
  );

  const reasons = {};
  const rows = [];
  let shown = 0;
  for (const j of jobs) {
    const id = String(j._id), biz = String(j.business_id);
    const coords = j.geo?.coordinates?.length === 2 ? [j.geo.coordinates[1], j.geo.coordinates[0]] : null;
    const dist = pos && coords ? km(pos, coords) : null;

    let why = null;
    if (!j.is_active)                    why = "listing is paused (is_active: false)";
    else if (swipedJob.has(id))          why = `already swiped ${swipedJob.get(id)}`;
    else if (legacyBiz.has(biz))         why = "old business-level application hides all this business's jobs";
    else if (hidden.has(biz))            why = "business hidden by user (\"Hide …\")";
    else if (j.archetype && muted.has(j.archetype)) why = `archetype "${j.archetype}" muted by user`;
    else if (pos && !coords)             why = "listing has no geo coordinates (invisible to the distance search)";
    else if (pos && dist > radiusKm)     why = `too far: ${dist.toFixed(0)} km (radius ${radiusKm} km)`;
    else if (!bizMap.has(biz))           why = "its business no longer exists";

    if (why) {
      // Group "too far: 12 km" and "swiped left/right" into one line each
      const key = why.startsWith("too far") ? `too far (over ${radiusKm} km)`
                : why.startsWith("already swiped") ? "already swiped (left or right)"
                : why;
      reasons[key] = (reasons[key] ?? 0) + 1;
    } else shown++;
    rows.push({ title: j.job_title, business: bizMap.get(biz) ?? "?", dist, why });
  }

  console.log(`\n📋 ${jobs.length} job listings in the database`);
  console.log(`   ✅ would appear in the feed: ${Math.min(shown, FEED_LIMIT)}${shown > FEED_LIMIT ? ` (of ${shown}; the feed caps at ${FEED_LIMIT})` : ""}`);
  for (const [why, n] of Object.entries(reasons).sort((a, b) => b[1] - a[1])) {
    console.log(`   ❌ ${String(n).padStart(4)}  ${why}`);
  }

  console.log("\n   Per listing:");
  for (const r of rows.sort((a, b) => (a.why ? 1 : 0) - (b.why ? 1 : 0))) {
    const d = r.dist != null ? `${r.dist.toFixed(1)} km` : "—";
    console.log(`   ${r.why ? "❌" : "✅"} ${r.title}  ·  ${r.business}  ·  ${d}${r.why ? `  →  ${r.why}` : ""}`);
  }

  // Cross-check against the real query the route runs
  if (pos) {
    try {
      const real = await JobListing.countDocuments({
        is_active: true,
        _id: { $nin: [...swipedJob.keys()] },
        business_id: { $nin: [...legacyBiz, ...hidden] },
        ...(muted.size ? { archetype: { $nin: [...muted] } } : {}),
        geo: { $geoWithin: { $centerSphere: [[pos[1], pos[0]], radiusKm / 6371] } },
      });
      console.log(`\n🔎 Database distance query agrees: ${real} listing(s) match before the business check.`);
    } catch (err) {
      console.log(`\n⚠️  The distance query itself failed — the 2dsphere index may be missing. Run node scripts/syncIndexes.js\n   ${err.message}`);
    }
  }
  return done();
}

async function done() {
  await mongoose.connection.close();
  process.exit(0);
}

main().catch(err => { console.error("Diagnose failed:", err); process.exit(1); });
