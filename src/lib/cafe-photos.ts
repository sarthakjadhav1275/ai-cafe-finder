/**
 * Deterministic mapping from Mumbai cafe slug to cohesive local cafe photography
 * stored in /public/cafes/*.jpg (zero external hotlinks or broken stock URLs).
 */
const PHOTO_BY_SLUG: Record<string, string> = {
  "quiet-leaf-bandra": "/cafes/cozy-study.jpg",
  "kora-study-house-fort": "/cafes/minimal-desk.jpg",
  "hearth-and-crumb-colaba": "/cafes/bakery-date.jpg",
  "millhouse-espresso-lower-parel": "/cafes/espresso-bar.jpg",
  "verandah-brew-juhu": "/cafes/outdoor-garden.jpg",
  "mono-roast-powai": "/cafes/minimal-desk.jpg",
  "amber-corner-khar": "/cafes/outdoor-garden.jpg",
  "solstice-bar-versova": "/cafes/quiet-corner.jpg",
  "cinder-social-bandra": "/cafes/espresso-bar.jpg",
  "linen-and-steam-dadar": "/cafes/quiet-corner.jpg",
  "terracotta-courtyard-colaba": "/cafes/outdoor-garden.jpg",
  "grid-desk-andheri": "/cafes/minimal-desk.jpg",
  "banyan-press-matunga": "/cafes/quiet-corner.jpg",
  "signal-coffee-bkc": "/cafes/espresso-bar.jpg",
  "velvet-roast-worli": "/cafes/bakery-date.jpg",
  "drift-kiosk-carter": "/cafes/espresso-bar.jpg",
  "cedar-room-malabar": "/cafes/quiet-corner.jpg",
  "brick-patio-chembur": "/cafes/outdoor-garden.jpg",
};

const FALLBACK_PHOTOS = [
  "/cafes/cozy-study.jpg",
  "/cafes/minimal-desk.jpg",
  "/cafes/bakery-date.jpg",
  "/cafes/quiet-corner.jpg",
  "/cafes/outdoor-garden.jpg",
  "/cafes/espresso-bar.jpg",
];

export function getCafePhoto(slug: string, vibes?: string[], seating?: string[]): string {
  if (PHOTO_BY_SLUG[slug]) return PHOTO_BY_SLUG[slug];
  if (seating?.includes("outdoor")) return "/cafes/outdoor-garden.jpg";
  if (vibes?.includes("minimal")) return "/cafes/minimal-desk.jpg";
  if (vibes?.includes("lively")) return "/cafes/espresso-bar.jpg";
  if (vibes?.includes("cozy")) return "/cafes/bakery-date.jpg";
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash + slug.charCodeAt(i)) % FALLBACK_PHOTOS.length;
  return FALLBACK_PHOTOS[hash];
}

export function getCafeGallery(slug: string, vibes?: string[], seating?: string[]): string[] {
  const primary = getCafePhoto(slug, vibes, seating);
  const rest = FALLBACK_PHOTOS.filter((p) => p !== primary);
  return [primary, rest[0], rest[1]];
}
