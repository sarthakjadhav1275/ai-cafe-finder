import type { CleanCafeFilters } from "@/lib/cafe-rules";

/**
 * Deterministic natural-language -> raw filter extractor.
 * Used as the offline/local fallback whenever OpenAI is unconfigured or user consent is disabled.
 * Output intentionally flows through `cleanFilters()` just like live model output.
 */
export function parseQueryRuleBased(query: string): CleanCafeFilters & Record<string, unknown> {
  const text = query.toLowerCase();
  const raw: Record<string, unknown> = {};

  // Explicit numeric cues (e.g. "wifi 4+", "wifi >= 4", "noise max 2", "noise <= 2")
  const wifiNum = text.match(/wi-?fi\s*(?:>=?|at\s*least|min|minimum)?\s*(\d+)/);
  if (wifiNum) {
    raw.wifi_min = Number.parseInt(wifiNum[1], 10);
  } else if (
    /\b(fast|strong|great|reliable|high[- ]?speed|solid|good|fiber|video\s*calls?|zoom|deep\s*work)\s*(?:wi-?fi|internet)?\b/.test(
      text
    ) &&
    /\b(wi-?fi|internet|video\s*calls?|zoom|work|working|study|studying|coding|laptop|remote)\b/.test(
      text
    )
  ) {
    raw.wifi_min = /\b(fast|fiber|video\s*calls?|zoom|high[- ]?speed)\b/.test(text) ? 4 : 4;
  } else if (/\b(decent|okay|ok|usable)\s+wi-?fi\b/.test(text)) {
    raw.wifi_min = 3;
  } else if (/\b(study|studying|work|working|coding|laptop)\b/.test(text) && !/\bno\s+wi-?fi\b/.test(text)) {
    raw.wifi_min = 4;
  }

  // Noise cues
  const noiseNum = text.match(/noise\s*(?:<=?|under|max|at\s*most|below)?\s*(\d+)/);
  if (noiseNum) {
    raw.noise_max = Number.parseInt(noiseNum[1], 10);
  } else if (/\b(silent|library|hushed|ultra[- ]?quiet|dead\s*quiet|very\s*quiet)\b/.test(text)) {
    raw.noise_max = 1;
  } else if (/\b(quiet|calm|peaceful|focused?|study|studying|reading|calls?|deep\s*work)\b/.test(text) && !/\bnot\s+quiet\b/.test(text)) {
    raw.noise_max = 2;
  } else if (/\b(moderate|balanced|date|dates|catch[- ]?up|chat)\b/.test(text)) {
    raw.noise_max = 3;
  } else if (/\b(buzz|buzzy|lively|energetic|social|loud|vibrant)\b/.test(text)) {
    raw.noise_max = 5;
  }

  // Outlets cues
  if (/\b(no\s+outlets?|don'?t\s+need\s+outlets?|unplugged|offline)\b/.test(text)) {
    raw.outlets = false;
  } else if (
    /\b(outlets?|plugs?|plug[- ]?in|charg(?:e|ing|er)|power|sockets?|laptop|study|studying|work|working|coding|all[- ]?day)\b/.test(
      text
    )
  ) {
    raw.outlets = true;
  }

  // Vibe allowlist matching
  const vibes = new Set<string>();
  if (/\b(cozy|cosy|warm|intimate|comfortable|comfy|homely|date|dates|rainy|snug)\b/.test(text)) {
    vibes.add("cozy");
  }
  if (/\b(quiet|calm|peaceful|silent|library|focused?|study|studying|reading|chill)\b/.test(text)) {
    vibes.add("quiet");
  }
  if (/\b(lively|buzzy|energetic|social|vibrant|loud|upbeat|friends|group|hangout)\b/.test(text)) {
    vibes.add("lively");
  }
  if (/\b(minimal|minimalist|clean|modern|aesthetic|sleek|bright|scandi|spacious)\b/.test(text)) {
    vibes.add("minimal");
  }
  if (vibes.size > 0) {
    raw.vibe = Array.from(vibes);
  }

  // Seating allowlist matching
  const seating = new Set<string>();
  if (/\b(sofa|sofas|couch|couches|lounge|armchair|plush)\b/.test(text)) {
    seating.add("sofa");
  }
  if (/\b(bar|counter|window\s*bar|high[- ]?top|stool|solo)\b/.test(text)) {
    seating.add("bar");
  }
  if (/\b(table|tables|desk|desks|booth|communal)\b/.test(text)) {
    seating.add("table");
  }
  if (/\b(outdoor|patio|terrace|garden|courtyard|balcony|open[- ]?air|outside)\b/.test(text)) {
    seating.add("outdoor");
  }
  if (seating.size > 0) {
    raw.seating = Array.from(seating);
  }

  return raw;
}
