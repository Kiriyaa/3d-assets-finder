import * as src from './sources.js';
import * as ai from './ai.js';

const cache = new Map();
const TTL = 36e5;

// Emits query / status / assets / ranks / done events
export async function search(text, model, emit) {
  const key = `${model}:${text}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL) { hit.events.forEach(emit); return; }
  const events = [], send = e => { events.push(e); emit(e); };
  let q, clean = true;
  try { q = await ai.understand(text, model); } catch (e) {
    clean = false;
    send({ type: 'status', name: 'understand', state: 'error', notes: [ai.explain(e)] });
    q = { en: text, core: text, zh: text, platform: null };
  }
  q.text = text;
  q.model = model;
  send({ type: 'query', en: q.en, zh: q.zh, platform: q.platform, model });

  const jobs = [
    ['Sketchfab', src.broaden(src.sketchfab)], ['BlenderKit', src.broaden(src.blenderkit)], ['Poly Haven', src.broaden(src.polyhaven)], ['3dsky', src.broaden(src.sky)], ['Aigei', src.aigei],
    ['web-en', (x, note) => ai.webSearch(x, 'en', note)], ['web-zh', (x, note) => ai.webSearch(x, 'zh', note)],
    ...(src.taobaoEnabled() ? [['Taobao', src.taobao]] : []),
  ];
  const seen = new Set();
  await Promise.all(jobs.map(async ([name, fn]) => {
    const notes = [];
    send({ type: 'status', name, state: 'running' });
    try {
      const list = (await fn(q, n => notes.push(n))).filter(a => !seen.has(a.id) && seen.add(a.id));
      if (list.length) send({ type: 'assets', assets: list });
      send({ type: 'status', name, state: 'ok', count: list.length, notes });
      if (list.length) try { send({ type: 'ranks', ranks: await ai.rank(text, list, model) }); } catch (e) {
        clean = false;
        send({ type: 'status', name: `rank:${name}`, state: 'error', notes: [ai.explain(e)] });
      }
    } catch (e) {
      clean = false;
      send({ type: 'status', name, state: 'error', notes: [ai.explain(e)] });
    }
  }));
  if (!src.taobaoEnabled()) send({ type: 'status', name: 'Taobao', state: 'skip', notes: [{ code: 'taobao_paste' }] });
  send({ type: 'done' });
  console.log('Claude usage so far', JSON.stringify(ai.usage));
  if (clean) {
    if (cache.size > 50) cache.delete(cache.keys().next().value);
    cache.set(key, { t: Date.now(), events });
  }
}

export async function importPasted(query, text, links, model) {
  const list = await ai.extractPasted(text, links, model);
  const by = new Map((await ai.rank(query, list, model)).map(r => [r.id, r]));
  return list.map(a => ({ ...a, ...by.get(a.id) }));
}
