// 统一的素材格式，以及不依赖 AI 的评分。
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

// native=直接打开, import=需导入, none=已知格式都不支持, unknown=不知道有什么格式
export function platformFit(formats) {
  const out = {};
  for (const [k, v] of Object.entries(ENGINE))
    out[k] = !formats.length ? 'unknown'
      : formats.some(f => v.native.includes(f)) ? 'native'
      : formats.some(f => v.import.includes(f)) ? 'import' : 'none';
  return out;
}

// signals: rating(0-5), ratingCount, likes, downloads, faces, texture(px), verified
// 只用来源给出的数据；没有任何数据时返回 null，不猜。
export function quality(s = {}) {
  const parts = [], why = [];
  if (s.rating > 0 && s.ratingCount > 0) {
    // 评价少时向 3.5 分靠拢，避免一条五星就满分
    const r = (s.rating * s.ratingCount + 3.5 * 3) / (s.ratingCount + 3);
    parts.push([r * 20, 3]);
    why.push(`评分 ${(+s.rating).toFixed(1)}（${s.ratingCount} 条）`);
  }
  const pop = (n, full, label) => {
    if (!(n > 0)) return;
    parts.push([Math.min(100, 30 + 70 * Math.log10(n + 1) / full), 1.5]);
    why.push(`${label} ${n}`);
  };
  pop(s.likes, 3.3, '点赞');
  pop(s.downloads, 5, '下载');
  if (s.texture > 0) {
    parts.push([s.texture >= 4096 ? 95 : s.texture >= 2048 ? 80 : s.texture >= 1024 ? 60 : 35, 1]);
    why.push(`贴图 ${s.texture}px`);
  }
  if (s.verified) { parts.push([85, 1]); why.push('平台审核/精选'); }
  if (s.faces > 0) why.push(`面数 ${s.faces}`); // 只展示：多少算好取决于用途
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
  return null; // 其他货币不换算
}

// 标题里明确写出的格式
export function titleFormats(t) {
  const out = [...String(t).matchAll(/(?<![a-z])(fbx|obj|blend|glb|gltf|c4d|ue ?[45]|unreal|3d ?s ?max|max)(?![a-z])/gi)].map(m => normFormat(m[1]));
  if (/su模型|sketchup/i.test(t)) out.push('skp');
  return out;
}

// 按网址统一网站名，避免 AI 给同一网站起不同名字
const SITES = {
  'taobao.com': '淘宝', 'tmall.com': '天猫', 'goofish.com': '闲鱼', 'fab.com': 'Fab', 'cgtrader.com': 'CGTrader', 'turbosquid.com': 'TurboSquid',
  'artstation.com': 'ArtStation', 'superhivemarket.com': 'Superhive', 'free3d.com': 'Free3D', '3dexport.com': '3DExport', 'renderhub.com': 'RenderHub',
  'gumroad.com': 'Gumroad', 'cgmodel.com': 'CG模型网', 'znzmo.com': '知末', 'om.cn': '欧模网', '3d66.com': '3D溜溜网', 'cgjoy.com': 'CGJOY',
  'cgsoso.com': 'CG搜搜', '51render.com': '51render', 'sketchfab.com': 'Sketchfab', 'blenderkit.com': 'BlenderKit', 'polyhaven.com': 'Poly Haven',
  '3dsky.org': '3dsky', 'aigei.com': '爱给网',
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
    relevance: null, reason: null,
  };
}
