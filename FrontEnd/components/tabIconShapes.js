// FrontEnd/components/tabIconShapes.js
//
// The JobSwipe tab icons, as plain data on a 24×24 grid.
//
// Kept as data (not JSX) so the same geometry can be drawn by TabIcon.js in
// the app and rendered to an image for design review — one source of truth.
//
// Colour tokens:  "C" = the tab's colour (theme primary when active, muted
// when idle), "A" = the theme accent, "W" = the card colour, used for
// details cut out of a filled shape. "none" stays transparent.
//
// Every icon has an idle (outline) and an active (filled) form. All sit on
// the same optical box — roughly 3..21 on both axes — so they line up.

const S = { strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };

export const TAB_ICON_SHAPES = {
  // Dashboard — the swipe deck: a card behind a card, with the brand's
  // horizon dash on the front one.
  deck: (active) => [
    ["rect", { x: 8.4, y: 3.4, width: 11, height: 13.6, rx: 2.4, transform: "rotate(9 13.9 10.2)", fill: "none", stroke: "C", ...S, opacity: active ? 0.55 : 1 }],
    ["rect", { x: 4.2, y: 6.2, width: 11.8, height: 14.6, rx: 2.4, fill: active ? "C" : "W", stroke: "C", ...S }],
    ["path", { d: "M7.2 17.1h3", stroke: active ? "A" : "C", ...S, strokeWidth: 2.2 }],
    ["path", { d: "M11.4 17.1h1.5", stroke: active ? "W" : "C", ...S, strokeWidth: 1.4, opacity: 0.8 }],
  ],

  // Applications — a paper plane: what you sent
  sent: (active) => [
    ["path", { d: "M20.6 3.4 3.6 10.2l6.9 3.3 3.3 6.9z", fill: active ? "C" : "none", stroke: "C", ...S }],
    ["path", { d: "m20.6 3.4-10.1 10.1", stroke: active ? "W" : "C", ...S }],
  ],

  // Messages — a speech bubble with three dots
  chat: (active) => [
    ["path", { d: "M4 6.4A2.9 2.9 0 0 1 6.9 3.5h10.2A2.9 2.9 0 0 1 20 6.4v7.2a2.9 2.9 0 0 1-2.9 2.9h-6.3L6.2 20.4v-3.9h.7A2.9 2.9 0 0 1 4 13.6z", fill: active ? "C" : "none", stroke: "C", ...S }],
    ["circle", { cx: 8.4, cy: 10, r: 1.15, fill: active ? "W" : "C" }],
    ["circle", { cx: 12, cy: 10, r: 1.15, fill: active ? "W" : "C" }],
    ["circle", { cx: 15.6, cy: 10, r: 1.15, fill: active ? "W" : "C" }],
  ],

  // Profile (seeker) — a person
  person: (active) => [
    ["circle", { cx: 12, cy: 8, r: 4, fill: active ? "C" : "none", stroke: "C", ...S }],
    ["path", { d: "M4.6 20.4c.8-3.7 3.8-6.1 7.4-6.1s6.6 2.4 7.4 6.1z", fill: active ? "C" : "none", stroke: "C", ...S }],
  ],

  // Jobs (business) — a briefcase
  briefcase: (active) => [
    ["path", { d: "M9 7V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6V7", fill: "none", stroke: "C", ...S }],
    ["rect", { x: 3.2, y: 7, width: 17.6, height: 13, rx: 2.6, fill: active ? "C" : "none", stroke: "C", ...S }],
    ["path", { d: "M3.4 12.4h17.2", stroke: active ? "W" : "C", ...S }],
    ["path", { d: "M10.6 12.4v1.8h2.8v-1.8", stroke: active ? "W" : "C", ...S, fill: "none" }],
  ],

  // Applicants (business) — two people
  people: (active) => [
    ["circle", { cx: 9, cy: 8.3, r: 3.4, fill: active ? "C" : "none", stroke: "C", ...S }],
    ["path", { d: "M2.9 20c.7-3.3 3.1-5.5 6.1-5.5s5.4 2.2 6.1 5.5z", fill: active ? "C" : "none", stroke: "C", ...S }],
    ["circle", { cx: 16.6, cy: 8.9, r: 2.6, fill: "none", stroke: "C", ...S, opacity: active ? 0.7 : 1 }],
    ["path", { d: "M16.4 14.6c2.4.2 4 2.2 4.7 5.2", fill: "none", stroke: "C", ...S, opacity: active ? 0.7 : 1 }],
  ],

  // Matches (business) — a heart
  heart: (active) => [
    ["path", { d: "M12 20.2s-8.4-4.9-8.4-10.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.4 2.7c0 6-8.4 10.9-8.4 10.9z", fill: active ? "C" : "none", stroke: "C", ...S }],
    ...(active ? [["path", { d: "M7.6 9.2a2 2 0 0 1 1.6-1.4", stroke: "W", ...S, strokeWidth: 1.5, opacity: 0.85 }]] : []),
  ],

  // Profile (business) — a shopfront with an awning
  store: (active) => [
    ["path", { d: "M5 20.4V11.2M19 20.4V11.2M3.4 20.4h17.2", fill: "none", stroke: "C", ...S }],
    ["path", { d: "M4.6 4h14.8l1.6 4.6a2.4 2.4 0 0 1-4.5 1.2 2.4 2.4 0 0 1-4.5 0 2.4 2.4 0 0 1-4.5 0A2.4 2.4 0 0 1 3 8.6z", fill: active ? "C" : "none", stroke: "C", ...S }],
    ["path", { d: "M10 20.4v-4.6h4v4.6", fill: active ? "C" : "none", stroke: "C", ...S }],
  ],
};

/**
 * Small optical nudges (in grid units) so every icon's ink is centred on the
 * same point — measured from the rendered shapes, not guessed.
 */
export const TAB_ICON_OFFSET = {
  deck:   [-0.1, 0.1],
  sent:   [-0.1, 0.1],
  people: [0, -0.45],
  heart:  [0, -0.4],
  person: [0, -0.2],
  store:  [0, -0.2],
};

/** Which icon each tab uses, by route name. */
export const TAB_ICON_FOR_ROUTE = {
  // Seeker
  Dashboard:    "deck",
  Applications: "sent",
  Messages:     "chat",
  Profile:      "person",
  // Business (Messages shared above; business Profile overridden in BusinessApp)
  Jobs:         "briefcase",
  Applicants:   "people",
  Matches:      "heart",
};
