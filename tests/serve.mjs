// Tiny static server for local play and tests: node tests/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
export const serve = port => http.createServer(async (q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'))); if (!p.startsWith(root + path.sep)) { r.writeHead(403).end(); return; } try { const b = await fs.readFile(p); r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } }).listen(port, '127.0.0.1');
if (process.argv[1] === import.meta.filename) { const p = +process.argv[2] || 8080; serve(p); console.log(`Aurelia Bay: http://localhost:${p}/`); }
