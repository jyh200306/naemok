// 로컬 확인용 정적 서버. npm start 후 http://localhost:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(new URL('.', import.meta.url)), 'site');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp' };
const port = process.env.PORT || 4173;
createServer(async (q, s) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '') || 'index.html';
  try { const b = await readFile(join(root, path)); s.writeHead(200, { 'content-type': `${types[extname(path)] || 'text/plain'}; charset=utf-8` }); s.end(b); }
  catch { s.writeHead(404); s.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
