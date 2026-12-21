// BackEnd/utils/fitSignals.js
// Two matching signals that work the same way: both compare a set the user
// declared against a set the listing requires, and both return 0..1.
//
//   shiftScore     — when the person can work   vs  when the role needs cover
//   languageScore  — what they speak            vs  what the role needs
//
// Kept together because they share the normalise-then-overlap shape, and kept
// out of matchScore.js so they can be unit-tested without the whole ranker.
//
// Both degrade to a neutral 0.5 when either side hasn't declared anything.
// That is deliberate: a user who skipped the availability step should not be
// pushed below someone who filled it in badly.

// ─── Vocabularies ─────────────────────────────────────────────────────────────

export const DAYS  = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const TIMES = ["morning", "afternoon", "evening", "night"];

// Day groups the UI offers as one tap. Expanded before scoring so a user who
// picked "weekends" and a listing that listed sat+sun still overlap.
const DAY_GROUPS = {
  weekdays: ["mon", "tue", "wed", "thu", "fri"],
  weekends: ["sat", "sun"],
  any:      DAYS,
  all:      DAYS,
};

const TIME_ALIASES = {
  am:        "morning",
  pm:        "afternoon",
  day:       "afternoon",
  daytime:   "afternoon",
  evenings:  "evening",
  nights:    "night",
  overnight: "night",
  late:      "night",
};

const norm = (s) => (s ?? "").toString().trim().toLowerCase();

/** Expand groups and aliases, dedupe, drop anything not in the vocabulary. */
function expand(list, vocab, groups = {}, aliases = {}) {
  if (!Array.isArray(list)) return [];
  const out = new Set();
  for (const raw of list) {
    const key = norm(raw);
    if (!key) continue;
    if (groups[key]) { groups[key].forEach((v) => out.add(v)); continue; }
    const resolved = aliases[key] ?? key;
    if (vocab.includes(resolved)) out.add(resolved);
  }
  return [...out];
}

export const expandDays  = (list) => expand(list, DAYS,  DAY_GROUPS, {});
export const expandTimes = (list) => expand(list, TIMES, {},         TIME_ALIASES);

// ─── Shift matching ───────────────────────────────────────────────────────────

/**
 * How well the user's availability covers what the role needs.
 *
 * Scored as coverage of the ROLE's requirement, not raw overlap: a role that
 * needs Saturday evenings only should score 1.0 for someone free all week, and
 * a role needing five evenings should score low for someone free on one. Days
 * and times are scored separately and averaged — being free the right days but
 * the wrong part of the day is a genuine half-match.
 *
 * `seasonal` is a one-way gate: a role flagged seasonal is penalised for a
 * user who said they want year-round work, but never the other way round.
 */
export function shiftScore(user, job) {
  const need = job?.shift_pattern;
  const have = user?.shift_pattern;

  const needDays  = expandDays(need?.days);
  const needTimes = expandTimes(need?.times);
  const haveDays  = expandDays(have?.days);
  const haveTimes = expandTimes(have?.times);

  // Either side silent → no information, stay neutral.
  const roleSaid = needDays.length  || needTimes.length;
  const userSaid = haveDays.length  || haveTimes.length;
  if (!roleSaid || !userSaid) return 0.5;

  const coverage = (required, offered) => {
    if (required.length === 0) return null;        // role doesn't care
    if (offered.length  === 0) return null;        // user didn't say
    const hits = required.filter((r) => offered.includes(r)).length;
    return hits / required.length;
  };

  const dayCover  = coverage(needDays,  haveDays);
  const timeCover = coverage(needTimes, haveTimes);

  const scores = [dayCover, timeCover].filter((v) => v !== null);
  if (scores.length === 0) return 0.5;

  let score = scores.reduce((s, v) => s + v, 0) / scores.length;

  // Seasonal mismatch: the role is a season's work, the user wants permanent.
  if (need?.seasonal === true && have?.seasonal === false) {
    score *= 0.6;
  }

  // Start date: a role needing someone now, from someone not free for months.
  if (need?.start_date && have?.start_date) {
    const gapDays =
      (new Date(have.start_date).getTime() - new Date(need.start_date).getTime()) / 86_400_000;
    if (gapDays > 30) score *= 0.7;
    else if (gapDays > 7) score *= 0.9;
  }

  return Math.max(0, Math.min(1, score));
}

// ─── Language matching ────────────────────────────────────────────────────────

// Normalises the spellings people actually type, in the languages that matter
// for a tourist economy. Anything unrecognised is kept as-is and compared
// literally, so an unusual language still matches itself.
const LANGUAGE_ALIASES = {
  english: "en", eng: "en", inglés: "en", ingles: "en", englisch: "en",
  spanish: "es", español: "es", espanol: "es", castellano: "es", castilian: "es", spanisch: "es",
  german: "de", deutsch: "de", alemán: "de", aleman: "de",
  french: "fr", français: "fr", francais: "fr", francés: "fr", frances: "fr",
  italian: "it", italiano: "it",
  portuguese: "pt", português: "pt", portugues: "pt",
  dutch: "nl", nederlands: "nl", holandés: "nl", holandes: "nl",
  polish: "pl", polski: "pl",
  russian: "ru", русский: "ru",
  arabic: "ar", chinese: "zh", mandarin: "zh",
  catalan: "ca", català: "ca", galician: "gl", basque: "eu", euskara: "eu",
  romanian: "ro", swedish: "sv", norwegian: "no", danish: "da", finnish: "fi",
};

/** "Español" / "spanish" / "es" all collapse to the same token. */
export function normalizeLanguage(value) {
  const key = norm(value);
  if (!key) return null;
  if (LANGUAGE_ALIASES[key]) return LANGUAGE_ALIASES[key];
  if (key.length === 2) return key;              // already a code
  return key;                                     // unknown — compare literally
}

export function normalizeLanguages(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map(normalizeLanguage).filter(Boolean))];
}

/**
 * Coverage of the role's required languages by the user's own.
 *
 * Missing one of two required languages is a real gap, so this is strictly
 * proportional rather than "any overlap wins". Extra languages the role
 * didn't ask for neither help nor hurt — speaking six languages shouldn't
 * outrank someone who speaks the two that matter.
 */
export function languageScore(user, job) {
  const need = normalizeLanguages(job?.languages_required);
  if (need.length === 0) return 0.5;             // role didn't specify

  const have = normalizeLanguages(user?.languages);
  if (have.length === 0) return 0.4;             // role cares, user hasn't said

  const hits = need.filter((l) => have.includes(l)).length;
  return hits / need.length;
}

/** Human-readable overlap, for the "why am I seeing this" panel. */
export function sharedLanguages(user, job) {
  const need = normalizeLanguages(job?.languages_required);
  const have = normalizeLanguages(user?.languages);
  return need.filter((l) => have.includes(l));
}
