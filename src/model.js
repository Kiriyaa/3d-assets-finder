// Shared asset shape, plus the scoring that does not depend on AI.
export const USD_CNY = Number(process.env.USD_CNY) || 7.1;

const ENGINE = {
  ue: { native: ['unreal'], import: ['fbx', 'gltf', 'glb', 'obj', 'usd', 'usdz', 'abc'] },
  max: { native: ['max'], import: ['fbx', 'obj', '3ds', 'usd', 'abc', 'dae', 'gltf', 'glb'] },
  blender: { native: ['blend'], import: ['fbx', 'obj', 'gltf', 'glb', 'usd', 'usdz', 'abc', 'dae', 'stl'] },
};

export function normFormat(f) {
  const s = String(f).toLowerCase().replace(/^\./, '').trim();
  if (/unreal|\bue ?[45]?\b|uasset|uproject/.test(s)) return 'unreal';
  if (/3d ?s? ?max|^max\b/.test(s)) return 'max';
  if (/blend/.test(s)) return 'blend';
  if (/glb/.test(s)) return 'glb';
  if (/gltf/.test(s)) return 'gltf';
  return s.match(/^(fbx|obj|3ds|usdz?|abc|dae|stl|c4d|ma|mb)\b/)?.[1] ?? s;
}

// native = opens directly, import = needs importing, none = no known format works, unknown = formats not known
export function platformFit(formats) {
  const out = {};
  for (const [k, v] of Object.entries(ENGINE))
    out[k] = !formats.length ? 'unknown'
      : formats.some(f => v.native.includes(f)) ? 'native'
      : formats.some(f => v.import.includes(f)) ? 'import' : 'none';
  return out;
}

// signals: rating(0-5), ratingCount, likes, downloads, faces, texture(px), verified
// Uses only data the source provides. Returns a null score when there is none, rather than guessing.
// `why` holds {k, v, n} facts; the page turns them into text.
export function quality(s = {}) {
  const parts = [], why = [];
  if (s.rating > 0 && s.ratingCount > 0) {
    // Pull towards 3.5 when there are few ratings, so one 5-star vote is not a perfect score
    const r = (s.rating * s.ratingCount + 3.5 * 3) / (s.ratingCount + 3);
    parts.push([r * 20, 3]);
    why.push({ k: 'rating', v: (+s.rating).toFixed(1), n: s.ratingCount });
  }
  const pop = (n, full, label) => {
    if (!(n > 0)) return;
    parts.push([Math.min(100, 30 + 70 * Math.log10(n + 1) / full), 1.5]);
    why.push({ k: label, v: n });
  };
  pop(s.likes, 3.3, 'likes');
  pop(s.downloads, 5, 'downloads');
  if (s.texture > 0) {
    parts.push([s.texture >= 4096 ? 95 : s.texture >= 2048 ? 80 : s.texture >= 1024 ? 60 : 35, 1]);
    why.push({ k: 'texture', v: s.texture });
  }
  if (s.verified) { parts.push([85, 1]); why.push({ k: 'verified' }); }
  if (s.faces > 0) why.push({ k: 'faces', v: s.faces }); // shown only: what counts as good depends on the use
  const w = parts.reduce((a, p) => a + p[1], 0);
  return { score: w ? Math.round(parts.reduce((a, p) => a + p[0] * p[1], 0) / w) : null, why };
}

export function safeUrl(u) {
  try {
    const x = new URL(String(u).startsWith('//') ? 'https:' + u : u);
    return /^https?:$/.test(x.protocol) ? x.href : null;
  } catch { return null; }
}

export function toCny(amount, currency) {
  if (amount == null || !Number.isFinite(+amount)) return null;
  if (+amount === 0) return 0;
  if (currency === 'CNY') return +amount;
  if (currency === 'USD') return Math.round(amount * USD_CNY * 100) / 100;
  return null; // other currencies are not converted
}

// Formats stated in the title
export function titleFormats(t) {
  const out = [...String(t).matchAll(/(?<![a-z])(fbx|obj|blend|glb|gltf|c4d|ue ?[45]|unreal|3d ?s ?max|max)(?![a-z])/gi)].map(m => normFormat(m[1]));
  if (/su模型|sketchup/i.test(t)) out.push('skp');
  return out;
}

// Name sites by URL, so the AI cannot give one site several names. Chinese names are in public/i18n.js.
const SITES = {
  'taobao.com': 'Taobao', 'tmall.com': 'Tmall', 'goofish.com': 'Goofish', 'fab.com': 'Fab', 'cgtrader.com': 'CGTrader', 'turbosquid.com': 'TurboSquid',
  'artstation.com': 'ArtStation', 'superhivemarket.com': 'Superhive', 'free3d.com': 'Free3D', '3dexport.com': '3DExport', 'renderhub.com': 'RenderHub',
  'gumroad.com': 'Gumroad', 'cgmodel.com': 'CGModel', 'znzmo.com': 'Znzmo', 'om.cn': 'Om', '3d66.com': '3D66', 'cgjoy.com': 'CGJOY',
  'cgsoso.com': 'CGSoso', '51render.com': '51render', 'sketchfab.com': 'Sketchfab', 'blenderkit.com': 'BlenderKit', 'polyhaven.com': 'Poly Haven',
  '3dsky.org': '3dsky', 'aigei.com': 'Aigei',
};
export function siteName(url, fallback) {
  const h = new URL(url).hostname;
  const k = Object.keys(SITES).find(d => h === d || h.endsWith('.' + d));
  return k ? SITES[k] : fallback || h.replace(/^www./, '');
}

// price: {kind:'free'|'paid'|'subscription'|'unknown', amount, currency}
export function makeAsset(a) {
  const url = safeUrl(a.url);
  if (!url || !a.title) return null;
  const formats = [...new Set([...(a.formats ?? []).map(normFormat), ...titleFormats(a.title)])];
  const p = a.price ?? { kind: 'unknown' };
  const kind = p.kind === 'paid' && p.amount == null ? 'unknown' : p.kind;
  return {
    id: url, url, title: String(a.title).slice(0, 200), source: siteName(url, a.source), image: safeUrl(a.image),
    tags: (a.tags ?? []).slice(0, 12), formats, platforms: platformFit(formats),
    quality: quality(a.signals), license: a.license ?? null,
    price: {
      kind, amount: kind === 'paid' ? p.amount : null, currency: p.currency ?? null,
      cny: kind === 'free' ? 0 : kind === 'paid' ? toCny(p.amount, p.currency) : null,
    },
    relevance: null, reasonZh: null, reasonEn: null,
  };
}
