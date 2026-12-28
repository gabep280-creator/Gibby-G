// Local preview with the same clean URLs a static host gives you.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const port = process.env.PORT || 4321;
http.createServer((req, res) => {
  const p = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = [p === '/' ? '/index.html' : p, `${p}.html`].map((f) => path.join(dist, f)).find((f) => f.startsWith(dist) && fs.existsSync(f) && fs.statSync(f).isFile());
  const send = file ?? path.join(dist, '404.html');
  res.writeHead(file ? 200 : 404, { 'Content-Type': types[path.extname(send)] ?? 'application/octet-stream' });
  fs.createReadStream(send).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
