import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { search, importPasted } from './search.js';
import { explain } from './ai.js';

const PORT = Number(process.env.PORT) || 5173;
const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/score.js': ['score.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

async function body(req) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    if ((n += c.length) > 2e6) throw Object.assign(new Error('内容太大'), { status: 413 });
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) ?? {}; } catch { throw Object.assign(new Error('请求格式错误'), { status: 400 }); }
}
const json = (res, code, d) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(d)); };

http.createServer(async (req, res) => {
  try {
    if (!HOSTS.has(req.headers.host)) return json(res, 403, { error: '仅限本机访问' });
    const path = new URL(req.url, 'http://x').pathname;
    if (req.method === 'GET' && FILES[path]) {
      const [f, t] = FILES[path];
      const data = await readFile(new URL('../public/' + f, import.meta.url));
      res.writeHead(200, { 'content-type': t + '; charset=utf-8', 'cache-control': 'no-cache' });
      return res.end(data);
    }
    // 要求 JSON 类型：防止其他网页偷偷调用本服务花你的额度
    if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] ?? '')) return json(res, 404, { error: 'not found' });
    const b = await body(req);
    const query = String(b.query ?? '').trim().slice(0, 500);
    if (!query) return json(res, 400, { error: '请输入描述' });
    if (path === '/api/search') {
      res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8' });
      await search(query, e => { if (!res.destroyed) res.write(JSON.stringify(e) + '\n'); });
      return res.end();
    }
    if (path === '/api/import') {
      const links = (Array.isArray(b.links) ? b.links : []).filter(l => URL.canParse(l?.href) && /^https?:/.test(l.href))
        .slice(0, 400).map(l => ({ href: String(l.href), text: String(l.text ?? '').slice(0, 150) }));
      if (!links.length) return json(res, 400, { error: '粘贴内容里没有链接' });
      return json(res, 200, { assets: await importPasted(query, String(b.text ?? ''), links) });
    }
    json(res, 404, { error: 'not found' });
  } catch (e) {
    if (res.headersSent) res.end(JSON.stringify({ type: 'fatal', note: explain(e) }) + '\n');
    else json(res, e.status ?? 500, { error: explain(e) });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
