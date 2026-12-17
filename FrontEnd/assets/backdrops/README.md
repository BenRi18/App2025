# Job backdrops

15 illustrated scenes, 1200×750, indexed PNG, 142KB for the whole set.

29 backdrops share these 15 images. Several backdrops point at the same file
and stay distinct through their own `bg` / `muted` / `accent` wash — a
`kitchen-heat` card and a `stone-oven` card use `kitchen.png` but read as
different cards because the scrim tint and eyebrow colour differ.

| image | used by |
|---|---|
| `bar` | sunset-shift, night-shift, stage, front-row |
| `cafe` | cafe-morning |
| `clinic` | clinic |
| `dining` | fine-dining |
| `garage` | engine, open-road |
| `gym` | training-floor |
| `harbour` | harbour |
| `kitchen` | kitchen-heat, stone-oven |
| `office` | circuit, front-desk, clean-lines |
| `outdoors` | terrace, trail |
| `retail` | storefront, market, the-round |
| `sea` | deep-blue, shoreline |
| `site` | site, current |
| `wellness` | studio, quiet-hours |
| `workshop` | workshop, fresh-coat |

## Swapping in real photographs

Drop a replacement at the same path and filename. Nothing else changes —
`backdropImages.js` resolves by filename, not by what's inside.

What a replacement needs:

- **1200×750** (8:5). The card crops to roughly 2:1, centred, so about 60px
  comes off the top and bottom. Keep the subject clear of those edges.
- **Subject in the upper half.** The bottom third carries the job title under
  a 68% scrim and goes nearly black.
- **Mid-tone, not high-key.** The scrim only darkens; it can't rescue a blown-out
  sky, and a very bright photo fights the white title.
- **No faces.** A recognisable person on a job card implies they work there.
- Keep it under ~120KB. JPEG q80 for real photographs; indexed PNG is smaller
  for flat art.

Free sources that permit commercial use without attribution: Unsplash, Pexels,
Pixabay. Check each licence at download — they do change.

## Removing an image

Comment out its line in `constants/backdropImages.js`. Every backdrop pointing
at it falls back to the tiled-icon motif automatically. Deleting the file
without commenting the line out will break the bundler.
