// FrontEnd/utils/profileStrength.js
//
// The optional extras that make matches better, beyond the hard requirements
// in profileRequirements.js. Every step here has a screen that completes it —
// never count something the user can't fix from inside the app.

export const PROFILE_STEPS = [
  { key: "cv",         label: "Add your CV",            icon: "document-attach-outline",
    done: (u) => !!u?.cv_path },
  { key: "quiz",       label: "Take the 2-minute quiz", icon: "sparkles-outline",
    done: (u) => !!u?.traits && Object.keys(u.traits).length > 0 },
  { key: "shifts",     label: "Set the shifts you want", icon: "calendar-outline",
    done: (u) => (u?.shift_pattern?.days?.length ?? 0) > 0 || (u?.shift_pattern?.times?.length ?? 0) > 0 },
  { key: "photo",      label: "Add a profile photo",    icon: "camera-outline",
    done: (u) => !!u?.avatar_path },
  { key: "experience", label: "Add your experience",    icon: "ribbon-outline",
    done: (u) => !!u?.experience_level },
  { key: "languages",  label: "Add the languages you speak", icon: "language-outline",
    done: (u) => (u?.languages?.length ?? 0) > 0 },
];

/** { value: 0..1, next: first unfinished step | null, done, total } */
export function profileStrength(user) {
  if (!user) return { value: 0, next: null, done: 0, total: PROFILE_STEPS.length };
  const finished = PROFILE_STEPS.filter((s) => s.done(user));
  return {
    value: finished.length / PROFILE_STEPS.length,
    next:  PROFILE_STEPS.find((s) => !s.done(user)) ?? null,
    done:  finished.length,
    total: PROFILE_STEPS.length,
  };
}
