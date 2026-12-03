// Sources we can read directly. Each returns Asset[] or throws; search.js reports errors.
import crypto from 'node:crypto';
import { makeAsset } from './model.js';
import { AppError } from './errors.js';

const UA = 'AssetSearch/0.1 (personal search tool)';
async function get(url, type = 'json') {
  const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new AppError('http', String(r.status));
  return r[type]();
}
const enc = encodeURIComponent;
const clean = list => list.map(makeAsset).filter(Boolean);
const decode = s => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// If there are too few results, search again with just the subject
export const broaden = fn => async q => {
  const a = await fn(q);
  if (a.length >= 8 || q.core === q.en) return a;
  return [...a, ...await fn({ ...q, en: q.core })].slice(0, 30);
};

export async function sketchfab(q) {
  const d = await get(`https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=24&q=${enc(q.en)}`);
  return clean(d.results.map(m => ({
    source: 'Sketchfab', title: m.name, url: `https://sketchfab.com/models/${m.uid}`,
    image: [...(m.thumbnails?.images ?? [])].sort((a, b) => Math.abs(a.width - 400) - Math.abs(b.width - 400))[0]?.url,
    tags: m.tags?.map(t => t.name), formats: ['glb', 'gltf'], license: m.license?.label,
    price: { kind: 'free' }, signals: { likes: m.likeCount, faces: m.faceCount, verified: !!m.staffpickedAt },
  })));
}

export async function blenderkit(q) {
  const d = await get(`https://www.blenderkit.com/api/v1/search/?query=${enc(q.en)}+asset_type:model&page_size=24`);
  return clean(d.results.slice(0, 24).map(m => {
    const p = m.dictParameters ?? {};
    return {
      source: 'BlenderKit', title: m.displayName || m.name, url: `https://www.blenderkit.com/asset-gallery-detail/${m.assetBaseId}/`,
      image: m.thumbnailMiddleUrl, tags: m.tags, formats: ['blend'], license: m.license,
      price: m.isFree ? { kind: 'free' } : m.isForSale && m.basePrice != null ? { kind: 'paid', amount: +m.basePrice, currency: 'USD' } : { kind: 'subscription' },
      // BlenderKit quality is out of 10
      signals: { rating: (m.ratingsAverage?.quality ?? 0) / 2, ratingCount: m.ratingsCount?.quality, faces: p.faceCount, texture: p.textureResolutionMax, verified: m.verificationStatus === 'validated' },
    };
  }));
}

let ph;
export async function polyhaven(q) {
  if (!ph || Date.now() - ph.t > 864e5) ph = { t: Date.now(), d: await get('https://api.polyhaven.com/assets?t=models') };
  const words = q.en.toLowerCase().split(/\W+/).filter(w => w.length > 2);
  const need = Math.max(1, Math.ceil(words.length / 2));
  return clean(Object.entries(ph.d).map(([id, m]) => {
    const hay = new Set([m.name, ...(m.tags ?? []), ...(m.categories ?? [])].join(' ').toLowerCase().split(/\W+/));
    return { id, m, hit: words.filter(w => hay.has(w) || hay.has(w + 's') || hay.has(w.replace(/s$/, ''))).length };
  }).filter(x => x.hit >= need).sort((a, b) => b.hit - a.hit).slice(0, 12).map(({ id, m }) => ({
    source: 'Poly Haven', title: m.name, url: `https://polyhaven.com/a/${id}`, image: m.thumbnail_url, tags: m.tags,
    formats: ['blend', 'fbx', 'gltf', 'usd'], license: 'CC0', price: { kind: 'free' },
    signals: { downloads: m.download_count, faces: m.polycount, texture: Math.max(...(m.max_resolution ?? [0])) },
  })));
}

export function parse3dsky(html) {
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let d; try { d = JSON.parse(m[1]); } catch { continue; }
    const list = (d['@graph'] ?? [d]).find(x => x['@type'] === 'ItemList');
    if (list) return clean(list.itemListElement.slice(0, 24).map(({ item: i }) => ({
      source: '3dsky', title: i.name, url: i.url, image: i.image, formats: ['max'],
      price: i.offers ? +i.offers.price === 0 ? { kind: 'free' } : { kind: 'paid', amount: +i.offers.price, currency: i.offers.priceCurrency } : undefined,
    })));
  }
  return [];
}
export const sky = async q => parse3dsky(await get(`https://3dsky.org/3dmodels?query=${enc(q.en)}`, 'text'));

export function parseAigei(html) {
  return clean(html.split(/(?=<div id="unitBox_item-)/).filter(b => b.startsWith('<div id="unitBox_item-')).slice(0, 24).map(b => {
    const a = b.match(/<div class="item-view-url"[^>]*>\s*<a href="([^"]+)"[^>]*?title="([^"]*)"/);
    if (!a) return {};
    const img = b.match(/src="(\/\/s\d[^"]+)"/)?.[1];
    return { source: 'Aigei', title: decode(a[2]), url: new URL(a[1], 'https://www.aigei.com').href, image: img && decode(img) };
  }));
}
let aigeiNext = 0;
export async function aigei(q) {
  // robots.txt asks for 10 seconds between requests
  const wait = aigeiNext - Date.now();
  aigeiNext = Math.max(Date.now(), aigeiNext) + 10000;
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  return parseAigei(await get(`https://www.aigei.com/s?q=${enc(q.zh)}&type=3d`, 'text'));
}

export function taobaoSign(params, secret) {
  const s = Object.keys(params).sort().map(k => k + params[k]).join('');
  return crypto.createHash('md5').update(secret + s + secret, 'utf8').digest('hex').toUpperCase();
}
export const taobaoEnabled = () => !!(process.env.TAOBAO_APP_KEY && process.env.TAOBAO_APP_SECRET && process.env.TAOBAO_ADZONE_ID);
// Not tested with real keys
export async function taobao(q) {
  const p = {
    method: 'taobao.tbk.dg.material.optional.upgrade', app_key: process.env.TAOBAO_APP_KEY, sign_method: 'md5', format: 'json', v: '2.0',
    timestamp: new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 19).replace('T', ' '),
    adzone_id: process.env.TAOBAO_ADZONE_ID, q: q.zh + ' 3D模型', page_size: '30',
  };
  p.sign = taobaoSign(p, process.env.TAOBAO_APP_SECRET);
  const d = await get(`https://eco.taobao.com/router/rest?${new URLSearchParams(p)}`);
  if (d.error_response) throw new AppError('other', d.error_response.sub_msg || d.error_response.msg);
  const list = Object.values(d)[0]?.result_list?.map_data ?? [];
  return clean(list.map(m => {
    const b = m.item_basic_info ?? {}, pr = m.price_promotion_info ?? {}, amount = pr.final_promotion_price ?? pr.zk_final_price;
    return {
      source: 'Taobao', title: b.title, url: m.publish_info?.click_url, image: b.pict_url,
      price: amount != null ? { kind: 'paid', amount: +amount, currency: 'CNY' } : undefined,
    };
  }));
}
