// SEO and link checks on dist/. Exits non-zero on any problem.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const files = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html'));
const url = (f) => (f === 'index.html' ? '/' : `/${f.replace(/\.html$/, '')}`);
const problems = [], titles = new Map(), descs = new Map(), inbound = new Map(files.map((f) => [url(f), new Set()]));
const bad = (f, m) => problems.push(`${url(f)}: ${m}`);
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
for (const f of files) {
  const h = fs.readFileSync(path.join(dist, f), 'utf8');
  const title = decode(h.match(/<title>(.*?)<\/title>/)[1]), desc = decode(h.match(/name="description" content="(.*?)"/)[1]);
  if (title.length > 65) bad(f, `title is ${title.length} characters`);
  if (desc.length > 160) bad(f, `description is ${desc.length} characters`);
  for (const [map, v, k] of [[titles, title, 'title'], [descs, desc, 'description']]) { if (map.has(v)) bad(f, `duplicate ${k} with ${map.get(v)}`); map.set(v, url(f)); }
  if ((h.match(/<h1/g) ?? []).length !== 1) bad(f, 'needs exactly one h1');
  if (/undefined|\[object|\]\(\//.test(h)) bad(f, 'template leak');
  for (const m of h.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  if (/<img(?![^>]*alt="[^"]+")/.test(h)) bad(f, 'image without alt text');
  const ids = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) bad(f, 'duplicate id');
  for (const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const p = m[1];
    if (inbound.has(p)) { if (p !== url(f)) inbound.get(p).add(f); } else if (!fs.existsSync(path.join(dist, p))) bad(f, `broken link ${p}`);
  }
}
for (const [p, from] of inbound) if (p !== '/404' && !from.size) problems.push(`${p}: orphan page`);
// URLs of the site this replaces must all keep working.
for (const p of ['/', '/about', '/book', '/contact', '/locations', '/services', ...['drywall-repair', 'interior-painting', 'electrical-plumbing', 'hvac', 'improvements', 'property-maintenance', 'punch-list', 'turnover', 'exterior-painting'].map((s) => `/services/${s}`)]) if (!inbound.has(p)) problems.push(`old URL missing: ${p}`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`OK: ${files.length} pages, no broken links, orphans or duplicate titles`);
