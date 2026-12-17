// FrontEnd/constants/backdropImages.js
//
// Maps a backdrop's `image` key to a bundled asset.
//
// Why a static object instead of building the path at runtime: Metro resolves
// require() at BUILD time, so the argument has to be a literal string. Passing
// a template literal with the key interpolated into the path throws instead.
//
// Every key here must have a matching file in FrontEnd/assets/backdrops/.
// If you delete a file, comment its line out too or the bundler fails.

const IMAGES = {
  bar:      require("../assets/backdrops/bar.png"),
  cafe:     require("../assets/backdrops/cafe.png"),
  clinic:   require("../assets/backdrops/clinic.png"),
  dining:   require("../assets/backdrops/dining.png"),
  garage:   require("../assets/backdrops/garage.png"),
  gym:      require("../assets/backdrops/gym.png"),
  harbour:  require("../assets/backdrops/harbour.png"),
  kitchen:  require("../assets/backdrops/kitchen.png"),
  office:   require("../assets/backdrops/office.png"),
  outdoors: require("../assets/backdrops/outdoors.png"),
  retail:   require("../assets/backdrops/retail.png"),
  sea:      require("../assets/backdrops/sea.png"),
  site:     require("../assets/backdrops/site.png"),
  wellness: require("../assets/backdrops/wellness.png"),
  workshop: require("../assets/backdrops/workshop.png"),
};

/**
 * Resolve a backdrop's photo asset.
 * Returns null when the key has no bundled image, which tells JobBackdrop to
 * fall back to the tiled-icon motif rather than render an empty ImageBackground.
 */
export function backdropImage(key) {
  if (!key) return null;
  return IMAGES[key] ?? null;
}

/** True when every backdrop image is present. Used by the dev-time check. */
export function imageKeys() {
  return Object.keys(IMAGES);
}

export default IMAGES;
