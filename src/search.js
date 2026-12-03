import * as src from './sources.js';
import * as ai from './ai.js';

const cache = new Map();
const TTL = 36e5;

// emit 依次发出 query / status / assets / ranks / done 事件
export async function search(text, emit) {
  const hit = cache.get(text);
  if (hit && Date.now() - hit.t < TTL) { hit.events.forEach(emit); return; }
  const events = [], send = e => { events.push(e); emit(e); };
  let q, clean = true;
  try { q = await ai.understand(text); } catch (e) {
    clean = false;
    send({ type: 'status', name: 'AI 理解需求', state: 'error', note: ai.explain(e) + '；改用原文搜索' });
    q = { en: text, core: text, zh: text, platform: null };
  }
  q.text = text;
  send({ type: 'query', en: q.en, zh: q.zh, platform: q.platform });

  const jobs = [
    ['Sketchfab', src.broaden(src.sketchfab)], ['BlenderKit', src.broaden(src.blenderkit)], ['Poly Haven', src.broaden(src.polyhaven)], ['3dsky', src.broaden(src.sky)], ['爱给网', src.aigei],
    ['英文网站', (x, note) => ai.webSearch(x, 'en', note)], ['中文网站', (x, note) => ai.webSearch(x, 'zh', note)],
    ...(src.taobaoEnabled() ? [['淘宝', src.taobao]] : []),
  ];
  const seen = new Set();
  await Promise.all(jobs.map(async ([name, fn]) => {
    const notes = [];
    send({ type: 'status', name, state: 'running' });
    try {
      const list = (await fn(q, n => notes.push(n))).filter(a => !seen.has(a.id) && seen.add(a.id));
      if (list.length) send({ type: 'assets', assets: list });
      send({ type: 'status', name, state: 'ok', count: list.length, note: notes.join('；') });
      if (list.length) try { send({ type: 'ranks', ranks: await ai.rank(text, list) }); } catch (e) {
        clean = false;
        send({ type: 'status', name: `${name} 匹配度`, state: 'error', note: ai.explain(e) });
      }
    } catch (e) {
      clean = false;
      send({ type: 'status', name, state: 'error', note: ai.explain(e) });
    }
  }));
  if (!src.taobaoEnabled()) send({ type: 'status', name: '淘宝', state: 'skip', note: '没有官方接口密钥，请用下方的粘贴功能' });
  send({ type: 'done' });
  console.log('Claude 累计用量', JSON.stringify(ai.usage));
  if (clean) {
    if (cache.size > 50) cache.delete(cache.keys().next().value);
    cache.set(text, { t: Date.now(), events });
  }
}

export async function importPasted(query, text, links) {
  const list = await ai.extractPasted(text, links);
  const by = new Map((await ai.rank(query, list)).map(r => [r.id, r]));
  return list.map(a => ({ ...a, ...by.get(a.id) }));
}
