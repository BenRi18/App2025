// BackEnd/utils/notifyCompatible.js
// When a job is posted, ping users whose personality fits it well and who are
// within reach. Fire-and-forget: never blocks or fails the posting request.
//
// Every gate here answers the same question in a different way: would this
// person actually want their phone to buzz right now? Fit, distance, the hour
// where they're standing, how many we've already sent today, and whether they
// already told us they don't want this kind of work.
import User from "../models/User.js";
import { traitCompatibility, inferArchetype, resolveListingTarget } from "./traitMatch.js";
import { buildRoleProfile } from "../config/listingQuestions.js";
import { findTown, haversineKm, TRAVEL_LIMITS } from "./matchScore.js";
import { shiftScore } from "./fitSignals.js";
import { sendPush } from "./pushNotifications.js";

const DEFAULT_FIT_THRESHOLD = 0.75;              // notify at ≥75% compatibility
const DEFAULT_DAILY_CAP     = 5;
const DEFAULT_QUIET_START   = 22;                // 22:00 local
const DEFAULT_QUIET_END     = 8;                 // 08:00 local
const LIVE_FRESH_MS = 24 * 60 * 60 * 1000;       // live position trusted for 24h
const MAX_NOTIFY    = 100;                       // safety cap per posting

// ─── Time helpers ─────────────────────────────────────────────────────────────

/**
 * The hour and calendar date where the USER is, not where the server or the
 * business is. tz_offset is minutes ahead of UTC as the device reported it.
 *
 * Shifting the instant and then reading UTC fields is the trick that avoids
 * needing a timezone database on the server.
 */
export function localNow(tzOffsetMin, now = Date.now()) {
  const offset = Number.isFinite(tzOffsetMin) ? tzOffsetMin : 0;
  const shifted = new Date(now + offset * 60_000);
  return {
    hour: shifted.getUTCHours(),
    date: shifted.toISOString().slice(0, 10),     // YYYY-MM-DD, local
  };
}

/** Quiet windows normally wrap midnight (22 → 8), so this can't be a range test. */
export function inQuietHours(hour, start, end) {
  const s = Number.isFinite(start) ? start : DEFAULT_QUIET_START;
  const e = Number.isFinite(end)   ? end   : DEFAULT_QUIET_END;
  if (s === e) return false;                      // window disabled
  return s < e ? (hour >= s && hour < e) : (hour >= s || hour < e);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export async function notifyCompatibleUsers(job, business) {
  try {
    const jobObj = job.toJSON?.() ?? job;
    const rp = jobObj.role_answers?.length ? buildRoleProfile(jobObj.role_answers) : null;
    const { traits: roleTarget, importance } = resolveListingTarget(jobObj, rp);
    if (!roleTarget || Object.keys(roleTarget).length === 0) return;

    const jobCoords = (job.location?.lat != null && job.location?.lng != null)
      ? [job.location.lat, job.location.lng]
      : (business?.location?.lat != null
          ? [business.location.lat, business.location.lng]
          : findTown((business?.city ?? "").toLowerCase()));   // legacy seed data

    const jobArchetype = jobObj.archetype ?? inferArchetype(jobObj);
    const businessId   = business?._id?.toString();

    // Stream instead of loading every matching user into memory — at worldwide
    // scale a plain .find() here would grow without bound. The freshness filter
    // and the opt-out run in the database so they narrow before we ever touch
    // the documents.
    const cursor = User
      .find({
        traits:        { $exists: true },
        expoPushToken: { $exists: true, $ne: null },
        "last_location.at": { $gte: new Date(Date.now() - LIVE_FRESH_MS) },
        "notification_prefs.enabled": { $ne: false },
      })
      .select("traits expoPushToken travel_distance last_location notification_prefs " +
              "shift_pattern muted_archetypes hidden_businesses")
      .lean()
      .cursor();

    let sent = 0;
    for (let u = await cursor.next(); u; u = await cursor.next()) {
      if (sent >= MAX_NOTIFY) { await cursor.close(); break; }

      const prefs = u.notification_prefs ?? {};

      // ── Did they already tell us no? ──────────────────────────────────────
      // Muting an archetype in the feed and then being pushed about it is the
      // kind of inconsistency that gets an app uninstalled.
      if (jobArchetype && u.muted_archetypes?.includes(jobArchetype)) continue;
      if (businessId && u.hidden_businesses?.some((b) => b?.toString() === businessId)) continue;

      // ── Their clock, not ours ─────────────────────────────────────────────
      const { hour, date } = localNow(prefs.tz_offset);
      if (inQuietHours(hour, prefs.quiet_start, prefs.quiet_end)) continue;

      // ── Daily cap ─────────────────────────────────────────────────────────
      // The counter resets when the local date rolls over, so someone who
      // flies to another timezone gets a fresh allowance at their new midnight.
      const cap = Number.isFinite(prefs.daily_cap) ? prefs.daily_cap : DEFAULT_DAILY_CAP;
      const alreadyToday = prefs.sent_date === date ? (prefs.sent_today ?? 0) : 0;
      if (alreadyToday >= cap) continue;

      // ── Fit ───────────────────────────────────────────────────────────────
      const threshold = Number.isFinite(prefs.threshold) ? prefs.threshold : DEFAULT_FIT_THRESHOLD;
      const fit = traitCompatibility(u.traits, roleTarget, importance);
      if (fit < threshold) continue;

      // A role they are flatly unavailable for isn't worth a buzz, however
      // well it fits them. 0.5 is "nobody said", which still passes.
      if (shiftScore(u, jobObj) < 0.34) continue;

      // ── Distance ──────────────────────────────────────────────────────────
      // Worldwide rule: we only ping people we can place. A user's position
      // comes from their device (fresh last_location); no position on file →
      // no ping (they'll still see the job in their feed).
      if (jobCoords) {
        const fresh = u.last_location?.lat != null &&
                      u.last_location?.at &&
                      Date.now() - new Date(u.last_location.at).getTime() < LIVE_FRESH_MS;
        if (!fresh) continue;
        const km    = haversineKm([u.last_location.lat, u.last_location.lng], jobCoords);
        const limit = TRAVEL_LIMITS[(u.travel_distance ?? "").toLowerCase()] ?? 15;
        if (km > Math.max(limit === Infinity ? 50 : limit, 5)) continue;
      }

      sendPush(
        u.expoPushToken,
        "A job that fits you just dropped 🎯",
        `${business.business_name} is hiring: "${job.job_title}" — ${Math.round(fit * 100)}% match for you`,
        { type: "compatible_job", jobId: job._id.toString() }
      );
      sent++;

      // Bump the counter, resetting it when the local day has rolled over.
      // A pipeline update does both in one atomic write, so two postings
      // landing together can't both read a stale count and reset it.
      //
      // This is best-effort: the read above and this write aren't one
      // transaction, so a burst of simultaneous postings could overshoot the
      // cap by a notification or two. That's an acceptable slip for a comfort
      // setting — it bounds the volume without needing a lock.
      User.updateOne({ _id: u._id }, [{
        $set: {
          "notification_prefs.sent_today": {
            $cond: [
              { $eq: ["$notification_prefs.sent_date", date] },
              { $add: [{ $ifNull: ["$notification_prefs.sent_today", 0] }, 1] },
              1,
            ],
          },
          "notification_prefs.sent_date": date,
        },
      }]).catch(() => {});   // never let bookkeeping break the send loop
    }
    if (sent) console.log(`🎯 Compatible-job pings sent: ${sent} for "${job.job_title}"`);
  } catch (err) {
    console.warn("notifyCompatibleUsers failed:", err.message);
  }
}
