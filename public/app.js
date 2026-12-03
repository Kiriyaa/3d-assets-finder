import { total, visible } from './score.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
let assets = new Map(), query = '', run = 0, pending = false, searching = false;
const FIT = { native: '原生', import: '可导入', unknown: '未知', none: '不支持' };
const NAME = { ue: 'UE', max: 'Max', blender: 'Blender' };

function priceText({ kind, amount, currency, cny }) {
  if (kind === 'free') return '免费';
  if (kind === 'subscription') return '需订阅';
  if (kind !== 'paid') return '价格看原页';
  return currency === 'CNY' ? `¥${amount}` : currency === 'USD' ? `$${amount}（约 ¥${cny}）` : `${amount}（外币）`;
}

function card(a, score) {
  const c = el('article', 'card'), pic = el('div', 'pic', a.image ? '' : a.source), b = el('div', 'b');
  if (a.image) {
    const i = el('img');
    i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer';
    i.onerror = () => { i.remove(); pic.textContent = a.source; };
    i.src = a.image;
    pic.append(i);
  }
  const link = el('a', '', a.title);
  link.href = a.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
  const r1 = el('div', 'row');
  r1.append(el('span', 'price', priceText(a.price)), el('span', 'score', `${score} 分`));
  const fits = el('div', 'fits');
  for (const k in NAME) fits.append(el('span', a.platforms[k], `${NAME[k]} ${FIT[a.platforms[k]]}`));
  b.append(link, r1, fits, el('div', 'mut', a.quality.score == null ? '质量：来源没给数据' : `质量 ${a.quality.score}`));
  if (a.quality.why.length) b.append(el('div', 'mut', a.quality.why.join(' · ')));
  b.append(el('div', 'mut', a.relevance != null ? `匹配 ${a.relevance}：${a.reason}` : searching ? '匹配度计算中…' : '匹配度未知'));
  b.append(el('div', 'mut', [a.source, a.license].filter(Boolean).join(' · ')));
  c.append(pic, b);
  return c;
}

const hiddenSites = new Set(); // 换一次搜索也保留选择
function drawSites() {
  const n = new Map();
  for (const a of assets.values()) n.set(a.source, (n.get(a.source) ?? 0) + 1);
  const names = [...n].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  const key = JSON.stringify(names), box = $('sites');
  if (box.dataset.key !== key) { // 没变化就不重建，免得丢失键盘焦点
    box.dataset.key = key;
    box.replaceChildren(...(names.length ? names.map(([s, c]) => {
      const l = el('label'), i = el('input');
      i.type = 'checkbox'; i.value = s;
      i.addEventListener('change', () => { hiddenSites[i.checked ? 'delete' : 'add'](s); redraw(); });
      l.append(i, ' ' + s, el('span', 'n', c));
      return l;
    }) : [el('p', 'mut', '搜索后显示')]));
  }
  box.querySelectorAll('input').forEach(i => { i.checked = !hiddenSites.has(i.value); });
}
$('sall').addEventListener('click', () => { hiddenSites.clear(); redraw(); });
$('snone').addEventListener('click', () => { for (const a of assets.values()) hiddenSites.add(a.source); redraw(); });

function draw() {
  pending = false;
  drawSites();
  const platform = document.querySelector('[name=p]:checked').value, mq = +$('mq').value;
  $('fit').disabled = !platform;
  $('mqv').textContent = mq || '不限';
  const f = {
    hiddenSites, platform, fit: $('fit').value, minQuality: mq, freeOnly: $('free').checked,
    maxPrice: $('mp').value === '' ? null : +$('mp').value, keepUnknown: $('ku').checked, hideIrrelevant: $('hi').checked,
  };
  const w = { relevance: +$('wr').value, platform: +$('wp').value, quality: +$('wq').value, price: +$('wc').value };
  const list = [...assets.values()].filter(a => visible(a, f)).map(a => [a, total(a, platform, w)]).sort((x, y) => y[1] - x[1]);
  $('grid').replaceChildren(...list.map(([a, s]) => card(a, s)));
  $('count').textContent = assets.size ? `显示 ${list.length} / 共 ${assets.size} 个` : '';
}
const redraw = () => { if (!pending) { pending = true; setTimeout(draw, 100); } };
document.querySelector('aside').addEventListener('input', redraw);

function status(e) {
  let s = [...$('status').children].find(x => x.dataset.n === e.name);
  if (!s) { s = el('span'); s.dataset.n = e.name; $('status').append(s); }
  s.className = e.state;
  s.textContent = `${e.name}：${{ running: '搜索中…', ok: `${e.count} 个`, error: '失败', skip: '跳过' }[e.state]}${e.note ? `（${e.note}）` : ''}`;
}

function quickLinks(zh, en) {
  const z = encodeURIComponent(zh + ' 3D模型'), e = encodeURIComponent(en);
  const sites = [
    ['淘宝', `https://s.taobao.com/search?q=${z}`], ['闲鱼', `https://www.goofish.com/search?q=${z}`],
    ['Fab', `https://www.fab.com/search?q=${e}`], ['CGTrader', `https://www.cgtrader.com/3d-models?keywords=${e}`],
  ];
  $('links').replaceChildren(...sites.map(([n, u]) => {
    const a = el('a', '', n);
    a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  }));
}

function handle(e) {
  if (e.type === 'query') { $('kw').textContent = `关键词：${e.zh} / ${e.en}`; quickLinks(e.zh, e.en); if (e.platform) { document.querySelector(`[name=p][value=${e.platform}]`).checked = true; redraw(); } }
  else if (e.type === 'status') status(e);
  else if (e.type === 'assets') { e.assets.forEach(a => assets.set(a.id, a)); redraw(); }
  else if (e.type === 'ranks') { e.ranks.forEach(r => Object.assign(assets.get(r.id) ?? {}, r)); redraw(); }
  else if (e.type === 'fatal') status({ name: '搜索', state: 'error', note: e.note });
}
const post = (url, data) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });

$('form').addEventListener('submit', async ev => {
  ev.preventDefault();
  query = $('q').value.trim();
  if (!query || searching) return;
  run++; assets = new Map(); searching = true;
  $('status').replaceChildren(); $('pmsg').textContent = '';
  $('kw').textContent = '正在理解需求…'; $('go').disabled = true; draw();
  try {
    const r = await post('/api/search', { query });
    if (!r.ok) throw new Error((await r.json()).error);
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
  } catch (e) {
    $('kw').textContent = '';
    status({ name: '搜索', state: 'error', note: e.message });
  }
  searching = false; $('go').disabled = false; redraw();
});

$('paste').addEventListener('paste', async ev => {
  ev.preventDefault();
  if (!query) { $('pmsg').textContent = '请先搜索一次。'; return; }
  const html = ev.clipboardData.getData('text/html'), text = ev.clipboardData.getData('text/plain').slice(0, 60000);
  const doc = new DOMParser().parseFromString(html, 'text/html'), m = new Map();
  doc.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href').replace(/^\/\//, 'https://'), t = a.textContent.replace(/\s+/g, ' ').trim();
    if (/^https?:/.test(h) && t.length > 3 && !m.has(h)) m.set(h, t);
  });
  if (!m.size) { $('pmsg').textContent = '没有找到商品链接。请复制整个网页，不要只复制文字。'; return; }
  const me = run;
  $('pmsg').textContent = '识别中…';
  try {
    const r = await post('/api/import', { query, text, links: [...m].slice(0, 400).map(([href, t]) => ({ href, text: t })) }), d = await r.json();
    if (!r.ok) throw new Error(d.error);
    if (me !== run) return;
    d.assets.forEach(a => assets.set(a.id, a));
    $('pmsg').textContent = `已加入 ${d.assets.length} 个`;
    redraw();
  } catch (e) { if (me === run) $('pmsg').textContent = '失败：' + e.message; }
});
