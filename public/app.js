import { total, visible } from './score.js';
import { detectLang, translate, siteLabel } from './i18n.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const store = { get(k) { try { return localStorage[k]; } catch { return null; } }, set(k, v) { try { localStorage[k] = v; } catch { /* storage may be off */ } } };
let lang = detectLang(store.get('lang'), navigator.language);
const t = (k, v) => translate(lang, k, v);
const site = s => siteLabel(lang, s);

let assets = new Map(), query = '', run = 0, pending = false, searching = false, searched = false;
let keywords = null, statuses = new Map(), pasteMsg = null;
const hiddenSites = new Set(); // kept between searches
const NAME = { ue: 'UE', max: 'Max', blender: 'Blender' };
const FIT = { native: 'native', import: 'import', unknown: 'unknown', none: 'unsupported' };

const model = () => document.querySelector('[name=m]:checked').value;
const note = n => t(n.code, { d: n.detail ?? '' });

function priceNode({ kind, amount, currency, cny }) {
  const p = el('div', kind === 'free' ? 'price free' : 'price');
  if (kind === 'free') p.textContent = t('pFree');
  else if (kind === 'subscription') p.textContent = t('pSub');
  else if (kind !== 'paid') p.textContent = t('pUnknown');
  else if (currency === 'CNY') p.textContent = `¥${amount}`;
  else if (currency === 'USD') p.append(`$${amount} `, el('small', '', t('pAbout', { v: cny })));
  else p.append(`${amount} `, el('small', '', t('pForeign')));
  return p;
}

function bar(box, label, v) {
  const track = el('div', 'bar'), fill = el('i');
  fill.style.width = `${v ?? 0}%`;
  track.append(fill);
  box.append(el('span', '', label), track, el('b', '', v ?? '–'));
}

function card(a, score) {
  const c = el('article', 'card'), pic = el('div', 'pic', site(a.source)), b = el('div', 'b');
  if (a.image) {
    const i = el('img');
    i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer';
    i.onload = () => i.classList.toggle('fit', i.naturalWidth / i.naturalHeight < 1.15); // do not crop square renders
    i.onerror = () => i.remove();
    i.src = a.image;
    pic.append(i);
  }
  const sc = el('span', 'score', score);
  sc.title = t('scoreLabel');
  sc.setAttribute('aria-label', `${t('scoreLabel')} ${score}`);
  pic.append(sc);
  const link = el('a', '', a.title);
  link.href = a.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.title = a.title;
  const fits = el('div', 'fits');
  for (const k in NAME) fits.append(el('span', a.platforms[k], `${NAME[k]} ${t(FIT[a.platforms[k]])}`));
  const bars = el('div', 'bars');
  bar(bars, t('match'), a.relevance);
  bar(bars, t('quality'), a.quality.score);
  b.append(link, priceNode(a.price), fits, bars);
  const reason = lang === 'zh' ? a.reasonZh : a.reasonEn;
  b.append(el('div', 'mut', reason || (a.relevance != null ? '' : t(searching ? 'matchPending' : 'matchUnknown'))));
  const num = v => typeof v === 'number' ? v.toLocaleString('en-US') : v;
  const facts = a.quality.why.map(w => t(w.k, { v: w.k === 'texture' ? w.v : num(w.v), n: w.n })).join(' · ');
  b.append(el('div', 'mut', facts || t('qNone')));
  b.append(el('div', 'mut foot', [site(a.source), a.license].filter(Boolean).join(' · ')));
  c.append(pic, b);
  return c;
}

function drawSites() {
  const n = new Map();
  for (const a of assets.values()) n.set(a.source, (n.get(a.source) ?? 0) + 1);
  const names = [...n].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  const key = lang + JSON.stringify(names), box = $('sites');
  if (box.dataset.key !== key) { // rebuild only on change, to keep keyboard focus
    box.dataset.key = key;
    box.replaceChildren(...(names.length ? names.map(([s, c]) => {
      const l = el('label'), i = el('input');
      i.type = 'checkbox'; i.value = s;
      i.addEventListener('change', () => { hiddenSites[i.checked ? 'delete' : 'add'](s); redraw(); });
      l.append(i, ' ' + site(s), el('span', 'n', c));
      return l;
    }) : [el('p', 'mut', t('sitesEmpty'))]));
  }
  box.querySelectorAll('input').forEach(i => { i.checked = !hiddenSites.has(i.value); });
}

function drawEmpty(shown) {
  const box = $('empty'), [h, p] = box.children;
  box.hidden = shown > 0 || searching;
  if (box.hidden) return;
  h.textContent = searched ? t(assets.size ? 'noVisible' : 'noResults') : t('emptyTitle');
  p.textContent = searched ? '' : t('emptyText');
  p.hidden = searched;
  $('examples').replaceChildren(...(searched ? [] : ['ex1', 'ex2', 'ex3'].map(k => {
    const b = el('button', '', t(k));
    b.type = 'button';
    b.addEventListener('click', () => { $('q').value = t(k); $('form').requestSubmit(); });
    return b;
  })));
}

function draw() {
  pending = false;
  drawSites();
  const platform = document.querySelector('[name=p]:checked').value, mq = +$('mq').value;
  $('fit').disabled = !platform;
  $('mqv').textContent = mq || t('any');
  const f = {
    hiddenSites, platform, fit: $('fit').value, minQuality: mq, freeOnly: $('free').checked,
    maxPrice: $('mp').value === '' ? null : +$('mp').value, keepUnknown: $('ku').checked, hideIrrelevant: $('hi').checked,
  };
  const w = { relevance: +$('wr').value, platform: +$('wp').value, quality: +$('wq').value, price: +$('wc').value };
  const list = [...assets.values()].filter(a => visible(a, f)).map(a => [a, total(a, platform, w)]).sort((x, y) => y[1] - x[1]);
  $('grid').replaceChildren(...(searching && !assets.size ? Array.from({ length: 8 }, () => el('div', 'skel')) : list.map(([a, s]) => card(a, s))));
  $('count').textContent = assets.size ? t('count', { a: list.length, b: assets.size }) : '';
  drawEmpty(list.length);
}
const redraw = () => { if (!pending) { pending = true; setTimeout(draw, 100); } };

function statusName(n) {
  if (n.startsWith('rank:')) return t('rankOf', { s: statusName(n.slice(5)) });
  const k = { understand: 'understand', 'web-en': 'webEn', 'web-zh': 'webZh', search: 'searchName' }[n];
  return k ? t(k) : site(n);
}
function drawHead() {
  $('go').textContent = t(searching ? 'searching' : 'search');
  $('go').disabled = searching;
  $('kw').textContent = keywords ? `${t('keywords')}: ${keywords.zh} / ${keywords.en} · ${keywords.model === 'opus' ? 'Opus' : 'Haiku'}` : searching ? t('understanding') : '';
  const label = e => ({ running: t('stRunning'), ok: e.count, error: t('stError'), skip: t('stSkip') })[e.state];
  $('status').replaceChildren(...[...statuses.values()].map(e => {
    const notes = (e.notes ?? []).map(note).join('; ');
    return el('span', e.state, `${statusName(e.name)} ${label(e)}${notes ? ` (${notes})` : ''}`);
  }));
  $('pmsg').textContent = pasteMsg ? pasteMsg() : '';
  if (!keywords) { $('links').textContent = t('firstSearch'); return; }
  const z = encodeURIComponent(keywords.zh + ' 3D模型'), e = encodeURIComponent(keywords.en);
  const sites = [
    ['Taobao', `https://s.taobao.com/search?q=${z}`], ['Goofish', `https://www.goofish.com/search?q=${z}`],
    ['Fab', `https://www.fab.com/search?q=${e}`], ['CGTrader', `https://www.cgtrader.com/3d-models?keywords=${e}`],
  ];
  $('links').replaceChildren(...sites.map(([n, u]) => {
    const a = el('a', '', site(n));
    a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  }));
}
function setPaste(fn) { pasteMsg = fn; drawHead(); }

function setLang(l) {
  lang = l;
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.dataset.i); });
  document.querySelectorAll('[data-i-ph]').forEach(e => { e.placeholder = t(e.dataset.iPh); });
  document.querySelectorAll('[data-i-aria]').forEach(e => e.setAttribute('aria-label', t(e.dataset.iAria)));
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  drawHead();
  draw();
}

function handle(e) {
  if (e.type === 'query') {
    keywords = e;
    if (e.platform) document.querySelector(`[name=p][value=${e.platform}]`).checked = true;
    redraw();
  } else if (e.type === 'status') statuses.set(e.name, e);
  else if (e.type === 'assets') { e.assets.forEach(a => assets.set(a.id, a)); redraw(); }
  else if (e.type === 'ranks') { e.ranks.forEach(r => Object.assign(assets.get(r.id) ?? {}, r)); redraw(); }
  else if (e.type === 'fatal') statuses.set('search', { name: 'search', state: 'error', notes: e.notes });
  drawHead();
}
const post = async (url, data) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
  if (!r.ok) throw (await r.json()).error;
  return r;
};
const asNote = e => e?.code && typeof e.code === 'string' ? e : { code: 'other', detail: e?.message ?? String(e) };

$('form').addEventListener('submit', async ev => {
  ev.preventDefault();
  query = $('q').value.trim();
  if (!query || searching) return;
  run++; assets = new Map(); statuses = new Map(); keywords = null; pasteMsg = null; searching = searched = true;
  drawHead(); draw();
  try {
    const r = await post('/api/search', { query, model: model() });
    const rd = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    for (;;) {
      const { value, done } = await rd.read();
      if (done) break;
      buf += value;
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const l of lines) if (l) handle(JSON.parse(l));
    }
  } catch (e) { handle({ type: 'fatal', notes: [asNote(e)] }); }
  searching = false;
  drawHead(); redraw();
});

$('paste').addEventListener('paste', async ev => {
  ev.preventDefault();
  if (!query) { setPaste(() => t('pasteFirst')); return; }
  const html = ev.clipboardData.getData('text/html'), text = ev.clipboardData.getData('text/plain').slice(0, 60000);
  const doc = new DOMParser().parseFromString(html, 'text/html'), m = new Map();
  doc.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href').replace(/^\/\//, 'https://'), s = a.textContent.replace(/\s+/g, ' ').trim();
    if (/^https?:/.test(h) && s.length > 3 && !m.has(h)) m.set(h, s);
  });
  if (!m.size) { setPaste(() => t('pasteNoLinks')); return; }
  const me = run;
  setPaste(() => t('pasting'));
  try {
    const d = await (await post('/api/import', { query, model: model(), text, links: [...m].slice(0, 400).map(([href, s]) => ({ href, text: s })) })).json();
    if (me !== run) return;
    d.assets.forEach(a => assets.set(a.id, a));
    setPaste(() => t('pasted', { n: d.assets.length }));
    redraw();
  } catch (e) { if (me === run) setPaste(() => t('pasteFail', { e: note(asNote(e)) })); }
});

$('filters').addEventListener('input', redraw);
$('sall').addEventListener('click', () => { hiddenSites.clear(); redraw(); });
$('snone').addEventListener('click', () => { for (const a of assets.values()) hiddenSites.add(a.source); redraw(); });
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { store.set('lang', b.dataset.lang); setLang(b.dataset.lang); }));
if (store.get('model') === 'opus') document.querySelector('[name=m][value=opus]').checked = true;
document.querySelectorAll('[name=m]').forEach(i => i.addEventListener('change', () => store.set('model', model())));
const narrow = matchMedia('(max-width:800px)');
const syncFilters = () => { $('filters').open = !narrow.matches; };
narrow.addEventListener('change', syncFilters);
syncFilters();
setLang(lang);
window.ready = true;
