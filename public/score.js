const FIT = { native: 100, import: 70, unknown: 35, none: 0 };
export const fitScore = (a, plat) => plat ? FIT[a.platforms[plat]] : Math.max(...Object.values(a.platforms).map(v => FIT[v]));

export function priceScore(a) {
  if (a.price.kind === 'free') return 100;
  if (a.price.kind === 'subscription') return 50;
  if (a.price.cny == null) return 40;
  return Math.max(0, Math.round(100 - 28 * Math.log10(1 + a.price.cny))); // ¥10≈71 ¥100≈44 ¥1000≈16
}

// Weighted total. Unknown quality counts as 40; match not rated yet counts as 50.
export function total(a, plat, w) {
  const s = [[a.relevance ?? 50, w.relevance], [fitScore(a, plat), w.platform], [a.quality.score ?? 40, w.quality], [priceScore(a), w.price]];
  const sum = s.reduce((x, [, k]) => x + k, 0);
  return sum ? Math.round(s.reduce((x, [v, k]) => x + v * k, 0) / sum) : 0;
}

export function visible(a, f) {
  if (f.hiddenSites?.has(a.source)) return false;
  if (f.hideIrrelevant && a.relevance != null && a.relevance < 30) return false;
  if (f.platform) {
    const fit = a.platforms[f.platform];
    if (fit === 'none') return false;
    if (f.fit === 'native' && fit !== 'native') return false;
    if (f.fit === 'usable' && fit === 'unknown') return false;
  }
  if (f.minQuality && (a.quality.score ?? -1) < f.minQuality) return false;
  if (f.freeOnly) return a.price.kind === 'free';
  if (f.maxPrice != null) return a.price.cny == null ? !!f.keepUnknown : a.price.cny <= f.maxPrice;
  return true;
}
