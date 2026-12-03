import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { search, importPasted } from './search.js';
import { explain, MODELS } from './ai.js';
import { AppError } from './errors.js';

const PORT = Number(process.env.PORT) || 5173;
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

async function body(req) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    if ((n += c.length) > 2e6) throw new AppError('too_large', '', 413);
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) ?? {}; } catch { throw new AppError('bad_request', '', 400); }
}
const json = (res, code, d) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(d)); };

http.createServer(async (req, res) => {
  try {
    if (!HOSTS.has(req.headers.host)) return json(res, 403, { error: { code: 'local_only' } });
    const path = new URL(req.url, 'http://x').pathname;
    // Any file in public/ (flat names only), so a new file needs no server restart
    const file = path === '/' ? ['', 'index.html', 'html'] : path.match(/^[/]([a-z0-9_-]+[.](html|js|css))$/i);
    if (req.method === 'GET' && file) {
      const data = await readFile(new URL('../public/' + file[1], import.meta.url)).catch(() => null);
      if (!data) return json(res, 404, { error: { code: 'bad_request' } });
      res.writeHead(200, { 'content-type': TYPES[file[2]] + '; charset=utf-8', 'cache-control': 'no-cache' });
      return res.end(data);
    }
    // Require JSON so other web pages cannot call this server and spend your credits
    if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] ?? '')) return json(res, 404, { error: { code: 'bad_request' } });
    const b = await body(req);
    const query = String(b.query ?? '').trim().slice(0, 500);
    if (!query) return json(res, 400, { error: { code: 'empty' } });
    const model = b.model ?? 'haiku';
    if (!Object.hasOwn(MODELS, model)) return json(res, 400, { error: { code: 'bad_request' } });
    if (path === '/api/search') {
      res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8' });
      await search(query, model, e => { if (!res.destroyed) res.write(JSON.stringify(e) + '\n'); });
      return res.end();
    }
    if (path === '/api/import') {
      const links = (Array.isArray(b.links) ? b.links : []).filter(l => URL.canParse(l?.href) && /^https?:/.test(l.href))
        .slice(0, 400).map(l => ({ href: String(l.href), text: String(l.text ?? '').slice(0, 150) }));
      if (!links.length) return json(res, 400, { error: { code: 'no_links' } });
      return json(res, 200, { assets: await importPasted(query, String(b.text ?? ''), links, model) });
    }
    json(res, 404, { error: { code: 'bad_request' } });
  } catch (e) {
    if (res.headersSent) res.end(JSON.stringify({ type: 'fatal', notes: [explain(e)] }) + '\n');
    else json(res, e.status ?? 500, { error: explain(e) });
  }
}).on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.error(`Port ${PORT} is already in use. An older copy of this app may still be running: close it, or set PORT in .env.`);
  process.exit(1);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
