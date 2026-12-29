// Static site generator. No dependencies: `node build.mjs` writes dist/.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import biz from './site.config.mjs';
import { services } from './content/services.mjs';
import { towns } from './content/cities.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const md = (s) => esc(s).replace(/\[([^\]]+)\]\((\/[^)]*)\)/g, '<a href="$2">$1</a>');
const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
const abs = (p) => biz.url + (p === '/' ? '/' : p);
const hashed = (file) => {
  const buf = fs.readFileSync(path.join(root, 'src', file));
  const name = file.replace(/(\.\w+)$/, `.${createHash('sha256').update(buf).digest('hex').slice(0, 8)}$1`);
  fs.writeFileSync(path.join(out, name), buf);
  return `/${name}`;
};
const css = hashed('style.css');
const js = hashed('site.js');

const svc = Object.fromEntries(services.map((s) => [s.slug, s]));
const hubs = services.filter((s) => !s.parent);
const kids = (slug) => services.filter((s) => s.parent === slug);
const cities = towns.filter((t) => t.page);
const cityBySlug = Object.fromEntries(cities.map((c) => [c.page.slug, c]));
const sPath = (s) => `/services/${s.slug}`;
const cPath = (c) => `/locations/${c.page.slug}`;
const tel = `tel:${biz.phoneE164}`;

/* ---------- images: used only when the file exists in public/images ---------- */
const imageMeta = JSON.parse(fs.readFileSync(path.join(root, 'content/images.json'), 'utf8'));
const img = (key, { cls = '', eager = false, sizes = '100vw', alt } = {}) => {
  const m = imageMeta[key];
  if (!m) return '';
  const set = m.widths.map((w) => `/images/${m.file}-${w}.webp ${w}w`).join(', ');
  const top = m.widths.at(-1);
  return `<img class="${cls}" src="/images/${m.file}-${top}.webp" srcset="${set}" sizes="${sizes}" width="${top}" height="${Math.round(top * m.ratio)}" alt="${esc(alt ?? m.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};

/* ---------- in-depth guides: content/guides/*.md ----------
   `## Heading`, paragraphs, `- list`, `| a | b` tables (first row is the header), and `?? Question` with the answer below. */
const slugify = (h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const guide = (name) => {
  const [body, ...qa] = fs.readFileSync(path.join(root, 'content/guides', `${name}.md`), 'utf8').trim().split(/^\?\? /m);
  const sections = body.split(/^## /m).slice(1).map((s) => {
    const [h, ...rest] = s.split('\n');
    const kind = (l) => (l.startsWith('- ') ? 'ul' : l.startsWith('| ') ? 'table' : 'p');
    const blocks = [];
    let last = '';
    for (const l of rest.map((x) => x.trim())) {
      if (l && last && kind(l) === kind(last)) blocks.at(-1).push(l);
      else if (l) blocks.push([l]);
      last = l;
    }
    const html = blocks.map((lines) => {
      if (lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${md(l.slice(2))}</li>`).join('')}</ul>`;
      if (lines[0].startsWith('| ')) {
        const [head, ...rows] = lines.map((l) => l.slice(2).split(' | '));
        return `<table><thead><tr>${head.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((c, i) => `<td data-label="${esc(head[i])}">${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      }
      return `<p>${md(lines.join(' '))}</p>`;
    }).join('');
    return { h, id: slugify(h), html };
  });
  return { sections, faqs: qa.map((q) => { const [t, ...a] = q.trim().split('\n'); return [t, a.join(' ')]; }) };
};
const guideHtml = (g) => `<section class="band"><div class="wrap guide">${g.sections.map((s) => `<section id="${s.id}"><h2>${esc(s.h)}</h2><div>${s.html}</div></section>`).join('')}</div></section>`;
const toc = (g) => `<nav class="toc" aria-label="On this page"><h2>On this page</h2><ul>${g.sections.map((s) => `<li><a href="#${s.id}">${esc(s.h)}</a></li>`).join('')}</ul></nav>`;

/* ---------- structured data ---------- */
const bizId = `${biz.url}/#business`;
const business = {
  '@type': ['HomeAndConstructionBusiness', 'HVACBusiness'], '@id': bizId, name: biz.name, url: `${biz.url}/`,
  telephone: biz.phoneE164, email: biz.email, priceRange: '$$',
  ...(imageMeta.logo && { logo: `${biz.url}/images/logo.png`, image: `${biz.url}/images/og.jpg` }),
  description: 'Handyman, property maintenance and licensed HVAC service in Lafayette, Louisiana and Acadiana.',
  address: { '@type': 'PostalAddress', addressLocality: 'Lafayette', addressRegion: 'LA', addressCountry: 'US' },
  founder: { '@type': 'Person', name: biz.founder, alumniOf: { '@type': 'CollegeOrUniversity', name: 'Louisiana State University' } },
  openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: biz.hours.days, opens: biz.hours.opens, closes: biz.hours.closes },
  areaServed: towns.map((t) => ({ '@type': 'City', name: `${t.name}, LA` })),
  hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Louisiana State HVAC License', identifier: biz.hvacLicense },
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: hubs.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: abs(sPath(s)) } })) },
  ...((biz.googleProfileUrl || biz.socialUrls.length) && { sameAs: [biz.googleProfileUrl, ...biz.socialUrls].filter(Boolean) }),
};
const faqLd = (faqs) => ({ '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) });
const crumbLd = (crumbs) => ({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })) });

/* ---------- shared pieces ---------- */
const callBtn = (cls = 'btn') => `<a class="${cls}" href="${tel}">Call ${biz.phone}</a>`;
const quoteBtn = (item, label = 'Get a free quote', cls = 'btn btn-red') => `<a class="${cls}" href="/book${item ? `?item=${item}` : ''}">${label}</a>`;
const crumbsHtml = (crumbs) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([n, p], i) => `<li>${i === crumbs.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${p}">${esc(n)}</a>`}</li>`).join('')}</ol></nav>`;
const faqHtml = (faqs, title = 'Common questions') => `<section class="band"><div class="wrap faq"><h2>${esc(title)}</h2><div>${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${md(a)}</p></details>`).join('')}</div></div></section>`;
const linkList = (list) => `<ul class="links">${list.map(([n, p]) => `<li><a href="${p}">${esc(n)}</a></li>`).join('')}</ul>`;
const cta = (title, text, item) => `<section class="cta"><div class="wrap"><div><h2>${esc(title)}</h2><p>${esc(text)}</p></div><div class="btns">${quoteBtn(item)}${callBtn('btn btn-line')}</div></div></section>`;
const reviewsHtml = (filter = () => true) => {
  const list = biz.reviews.filter(filter).slice(0, 3);
  if (!list.length) return '';
  return `<section class="band"><div class="wrap"><h2>What customers say</h2><div class="reviews">${list.map((r) => `<figure><blockquote>${esc(r.quote)}</blockquote><figcaption>${esc(r.name)}${r.city ? `, ${esc(r.city)}` : ''}</figcaption></figure>`).join('')}</div>${biz.googleProfileUrl ? `<p><a href="${esc(biz.googleProfileUrl)}">Read our reviews on Google</a></p>` : ''}</div></section>`;
};
const directory = () => `<div class="directory">${hubs.map((h) => `<div class="trade photo-card">${img(h.image, { cls: 'photo', sizes: '(min-width:1120px) 370px, (min-width:560px) 45vw, 100vw' })}<h3><a href="${sPath(h)}">${esc(h.name)}</a></h3><p>${esc(h.lead)}</p>${kids(h.slug).length ? linkList(kids(h.slug).map((k) => [k.nav, sPath(k)])) : ''}</div>`).join('')}</div>`;
const photoCards = (list) => `<div class="directory">${list.map((k) => `<div class="trade photo-card">${img(k.image, { cls: 'photo', sizes: '(min-width:1120px) 370px, (min-width:560px) 45vw, 100vw' })}<h3><a href="${sPath(k)}">${esc(k.name)}</a></h3><p>${esc(k.lead)}</p></div>`).join('')}</div>`;
const zipForm = () => `<form class="zip" data-zip><label for="zip">Check your zip code</label><div><input id="zip" name="zip" inputmode="numeric" autocomplete="postal-code" pattern="[0-9]{5}" maxlength="5" required placeholder="70501"><button class="btn">Check</button></div><p role="status" aria-live="polite"></p></form>`;

/* ---------- service area map, drawn from real coordinates ---------- */
const areaMap = () => {
  const W = 760, H = 600, x = (lng) => 60 + ((lng + 92.68) / 0.95) * 640, y = (lat) => 30 + ((30.56 - lat) / 0.65) * 530;
  const line = (pts) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${x(b).toFixed(1)} ${y(a).toFixed(1)}`).join('');
  const i10 = line([[30.235, -92.68], [30.23, -92.55], [30.224, -92.375], [30.245, -92.268], [30.246, -92.185], [30.25, -92.095], [30.253, -92.02], [30.283, -91.899], [30.33, -91.74]]);
  const i49 = line([[30.253, -92.02], [30.317, -92.03], [30.415, -92.055], [30.53, -92.065], [30.57, -92.07]]);
  const us90 = line([[30.253, -92.02], [30.224, -92.012], [30.147, -91.955], [30.06, -91.88], [30.0, -91.84], [29.95, -91.75]]);
  const dot = (t) => {
    const cx = x(t.lng), cy = y(t.lat), r = t.name === 'Lafayette' ? 11 : t.tier === 1 ? 7 : 5;
    const [dx, dy, anchor] = { r: [r + 6, 5, 'start'], l: [-r - 6, 5, 'end'], t: [0, -r - 6, 'middle'], b: [0, r + 17, 'middle'] }[t.label];
    const g = `<g class="t${t.tier}${t.name === 'Lafayette' ? ' home' : ''}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}"/><text x="${(cx + dx).toFixed(1)}" y="${(cy + dy).toFixed(1)}" text-anchor="${anchor}">${t.name}</text></g>`;
    return t.page ? `<a href="${cPath(t)}">${g}</a>` : g;
  };
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="group" aria-label="Map of the towns we serve around Lafayette, Louisiana"><path class="road" d="${i10}"/><path class="road" d="${i49}"/><path class="road" d="${us90}"/><text class="shield" x="${x(-92.5).toFixed(0)}" y="${(y(30.228) - 10).toFixed(0)}">I-10</text><text class="shield" x="${(x(-92.063) + 12).toFixed(0)}" y="${y(30.475).toFixed(0)}">I-49</text><text class="shield" x="${(x(-91.84) + 16).toFixed(0)}" y="${y(30.045).toFixed(0)}">US 90</text>${towns.map(dot).join('')}</svg>`;
};

/* ---------- quote form ---------- */
const quoteForm = () => `<form class="quote" data-quote method="post" action="${esc(biz.formEndpoint || `mailto:${biz.email}`)}" data-endpoint="${esc(biz.formEndpoint)}" data-email="${esc(biz.email)}">
<fieldset class="picks"><legend>What needs doing?</legend><p class="hint">Pick everything that applies.</p>${hubs.map((h) => `<div class="pickrow">${[h, ...kids(h.slug)].map((s) => `<label class="pick"><input type="checkbox" name="item" value="${s.slug}" data-label="${esc(s.name)}"><span>${esc(s.nav)}</span></label>`).join('')}</div>`).join('')}</fieldset>
<div class="two"><label>Full name<input name="name" autocomplete="name" required></label><label>Phone number<input name="phone" type="tel" autocomplete="tel" required></label>
<label>Email address<input name="email" type="email" autocomplete="email" required></label><label>Property address<input name="address" autocomplete="street-address" required></label>
<label>How soon?<select name="urgency"><option>Emergency (within 24 hours)</option><option>High (1 to 3 days)</option><option selected>Normal (within a week)</option><option>Low (planning phase)</option></select></label>
<label>Best time for a visit<select name="time"><option>Anytime</option><option>Morning (8am to 12pm)</option><option>Afternoon (12pm to 4pm)</option><option>Evening (4pm to 6pm)</option></select></label></div>
<label>Details<textarea name="notes" rows="4" placeholder="Anything that helps us quote: room, size, age of the unit, access"></textarea></label>
<label class="trap" aria-hidden="true">Company<input name="company" tabindex="-1" autocomplete="off"></label>
<button class="btn btn-red">Request my estimate</button><p class="hint">By sending this form, you agree to be contacted about your request. See our <a href="/privacy">privacy policy</a>.</p><p class="status" role="status" aria-live="polite"></p></form>`;

/* ---------- page shell ---------- */
const pages = [];
const page = ({ path: p, title, desc, body, ld = [], index = true, crumbs }) => {
  const graph = { '@context': 'https://schema.org', '@graph': [business, ...(crumbs ? [crumbLd(crumbs)] : []), ...ld] };
  const nav = [['Services', '/services'], ['Property Managers', '/property-managers'], ['Service Areas', '/locations'], ['About', '/about'], ['Contact', '/contact']];
  const cur = (h) => (p === h ? ' aria-current="page"' : p.startsWith(`${h}/`) ? ' class="in"' : '');
  const brand = imageMeta.logo ? `<img src="/images/logo.webp" width="${imageMeta.logo.w}" height="${imageMeta.logo.h}" alt="${biz.name}">` : biz.name;
  const html = `<!doctype html>
<html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${index ? `<link rel="canonical" href="${abs(p)}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="${biz.name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(p)}">${imageMeta.logo ? `<meta property="og:image" content="${biz.url}/images/og.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/images/icon.png">` : ''}
<meta name="theme-color" content="#0b1f4d"><link rel="preload" href="/fonts/barlow-condensed-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${css}">
<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script><script src="${js}" defer></script></head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="brand" href="/">${brand}</a><button class="menu" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Main">${nav.map(([n, h]) => `<a href="${h}"${cur(h)}>${n}</a>`).join('')}</nav><a class="topcall" href="${tel}">${biz.phone}</a></div></header>
<main id="main">${crumbs ? `<div class="wrap">${crumbsHtml(crumbs)}</div>` : ''}${body}</main>
<footer><div class="wrap foot"><div><p class="footname">${biz.name}</p><p><a href="${tel}">${biz.phone}</a><br><a href="mailto:${biz.email}">${biz.email}</a></p><p>${biz.hoursText}<br>Lafayette, LA and Acadiana</p><p>Licensed and insured<br>State HVAC License ${biz.hvacLicense}</p></div>
<div><h2>Services</h2>${linkList(hubs.map((h) => [h.nav, sPath(h)]))}</div><div><h2>Service areas</h2>${linkList([['Lafayette', '/'], ...cities.map((c) => [c.name, cPath(c)]), ['All service areas', '/locations']])}</div><div><h2>Company</h2>${linkList([['About', '/about'], ['Property managers', '/property-managers'], ['Contact', '/contact'], ['Free quote', '/book'], ['Privacy', '/privacy']])}</div></div>
<div class="wrap legal">© ${new Date().getFullYear()} ${biz.name}</div></footer>
<div class="bar"><a href="${tel}">Call now</a><a href="/book">Free quote</a></div></body></html>`;
  const file = path.join(out, p === '/' ? 'index.html' : `${p.slice(1)}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (index) pages.push(p);
};
const T = (s) => `${s} | ${biz.name}`;
const home = ['Home', '/'];

/* ---------- homepage: primary category + main city ---------- */
const homeFaqs = [
  ['What types of properties do you work on?', 'Residential homes, rental properties and light commercial spaces. Most of our clients are property managers, investors and homeowners.'],
  ['How quickly can you start a job?', 'Most jobs can be scheduled within 24 to 48 hours, depending on availability and scope.'],
  ['Do I need to hire different contractors for different jobs?', 'No. We handle repairs, upgrades, painting and [HVAC work](/services/hvac), so you have one team to coordinate with.'],
  ['Do you handle full property turnovers?', 'Yes. Our [make-ready service](/services/turnover) covers repairs, touch-ups, fixture replacement and more.'],
  ['Do you offer HVAC or mini-split service?', 'Yes. We hold Louisiana State HVAC License CL04785 and [install mini-splits](/services/mini-split-installation).'],
  ['Do you provide free estimates?', 'Yes, for most projects. Send us your list or call and we will give you a clear quote.'],
];
const quick = ['drywall-repair', 'ac-repair', 'leak-repair', 'interior-painting', 'ceiling-fan-installation', 'door-carpentry-repair', 'flooring-installation', 'turnover'];
page({
  path: '/', title: T('Handyman in Lafayette, LA'),
  desc: `Handyman in Lafayette, LA for repairs, painting, rental turnovers and licensed HVAC. One local, insured team. Free estimates: ${biz.phone}.`,
  ld: [{ '@type': 'WebSite', '@id': `${biz.url}/#website`, url: `${biz.url}/`, name: biz.name, publisher: { '@id': bizId } }, faqLd(homeFaqs)],
  body: `<section class="hero">${img('hero', { cls: 'bg', eager: true })}<div class="wrap"><div class="herotext"><h1>Handyman in Lafayette, LA</h1><p class="lead">One local team for repairs, painting, rental make-readies and licensed HVAC. Give us the whole list and stop juggling contractors.</p><div class="btns">${quoteBtn('')}${callBtn('btn btn-line')}</div><p class="facts">Licensed and insured. State HVAC License ${biz.hvacLicense}. Most jobs scheduled within 24 to 48 hours.</p></div>
<form class="ticket" action="/book" method="get"><h2>Start your punch list</h2><p>Check what needs doing. We will quote it all together.</p>${quick.map((s) => `<label><input type="checkbox" name="item" value="${s}"><span>${esc(svc[s].nav)}</span></label>`).join('')}<button class="btn btn-red">Quote this list</button></form></div></section>
<section class="band"><div class="wrap"><div class="head"><h2>What we fix, install and maintain</h2><p>Built for property managers, investors and builders, and just as useful to homeowners with a list on the fridge.</p></div>${directory()}</div></section>
<section class="panels">${[
    ['ac-repair', '/services/hvac', 'AC down? We are licensed for that.', `State HVAC License ${biz.hvacLicense}. Repair, maintenance and mini-splits, all in-house.`, 'See HVAC services'],
    ['scene-cottage', '/property-managers', 'One contact for every rental', 'Turnovers, repairs and maintenance for property managers and investors.', 'For property managers'],
  ].map(([k, href, h, t, l]) => `<a class="panel" href="${href}">${img(k, { cls: 'bg', sizes: '(min-width:800px) 50vw, 100vw' })}<div><h2>${esc(h)}</h2><p>${esc(t)}</p><span>${esc(l)}</span></div></a>`).join('')}</section>
<section class="band tint"><div class="wrap split">${img('team', { cls: 'photo', sizes: '(min-width:900px) 45vw, 100vw' })}<div><h2>Engineers who like fixing houses</h2><p>${biz.name} was founded in Lafayette by a husband-and-wife team. Both are lifelong South Louisiana residents and LSU mechanical engineering graduates.</p><p>That training shows up in the work. We look for the reason something failed, fix that, and explain it in plain language.</p><p><a href="/about">Meet Mason and the company</a></p></div></div></section>
<section class="band"><div class="wrap split wide"><div><h2>Serving Lafayette and Acadiana</h2><p>We are based in Lafayette and work across the parish and the towns around it.</p>${linkList(cities.map((c) => [`Handyman in ${c.name}`, cPath(c)]))}${zipForm()}</div>${areaMap()}</div></section>
${guideHtml(guide('page-home'))}${reviewsHtml()}${faqHtml(homeFaqs)}${cta('Ready to clear the list?', 'Tell us what needs doing and we will send a clear, free estimate.')}`,
});

/* ---------- services ---------- */
const servicesGuide = guide('page-services');
page({
  path: '/services', ld: [faqLd(servicesGuide.faqs)], title: T('Handyman Services in Lafayette, LA'), crumbs: [home, ['Services', '/services']],
  desc: 'All handyman, painting, repair, turnover and licensed HVAC services from Cajun Handyman Solutions in Lafayette, LA and Acadiana.',
  body: `<section class="pagehead"><div class="wrap"><h1>Handyman and HVAC services in Lafayette, LA</h1><p class="lead">Start with the trade you need, or go straight to the specific repair.</p></div></section><section class="band"><div class="wrap">${directory()}</div></section>${guideHtml(servicesGuide)}${faqHtml(servicesGuide.faqs)}${cta('Have a mixed list?', 'Most people do. Send it all and we will quote it together.')}`,
});

for (const s of services) {
  const parent = s.parent && svc[s.parent];
  const crumbs = [home, ['Services', '/services'], ...(parent ? [[parent.nav, sPath(parent)]] : []), [s.nav, sPath(s)]];
  const related = parent ? kids(s.parent).filter((k) => k !== s) : kids(s.slug);
  const relTitle = parent ? `More ${parent.nav.toLowerCase().replace('hvac', 'HVAC')} services` : `Specific ${s.nav.toLowerCase().replace('hvac', 'HVAC')} jobs`;
  const steps = s.steps ?? parent.steps;
  const g = guide(s.slug);
  const faqs = [...s.faqs, ...g.faqs];
  const cards = related.length ? related : hubs.filter((h) => h !== s).slice((hubs.indexOf(s) + 2) % 6, (hubs.indexOf(s) + 2) % 6 + 3);
  const h1 = `${s.name} in Lafayette, LA`;
  page({
    path: sPath(s), title: T(h1).length <= 65 ? T(h1) : h1, desc: s.desc, crumbs,
    ld: [{ '@type': 'Service', '@id': `${abs(sPath(s))}#service`, name: s.name, serviceType: s.name, ...(s.category && { category: s.category }), description: s.desc, url: abs(sPath(s)), provider: { '@id': bizId }, areaServed: towns.filter((t) => t.tier < 3).map((t) => ({ '@type': 'City', name: `${t.name}, LA` })) }, faqLd(faqs)],
    body: `<section class="pagehead"><div class="wrap split"><div><h1>${esc(h1)}</h1><p class="lead">${esc(s.lead)}</p><div class="btns">${quoteBtn(s.slug)}${callBtn('btn btn-line')}</div></div>${img(s.image, { cls: 'photo', eager: true, sizes: '(min-width:900px) 45vw, 100vw' })}</div></section>
<section class="band"><div class="wrap cols"><div class="prose">${s.sections.map(([h, t]) => `<h2>${esc(h)}</h2><p>${md(t)}</p>`).join('')}${toc(g)}</div><aside class="sheet"><h2>What is included</h2><dl>${s.included.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></aside></div></section>
<section class="band tint"><div class="wrap"><h2>How it works</h2><ol class="steps">${steps.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ol></div></section>
${guideHtml(g)}${reviewsHtml((r) => r.service === s.slug || svc[r.service]?.parent === s.slug)}${faqHtml(faqs)}
<section class="band tint"><div class="wrap"><h2>${esc(related.length ? relTitle : 'Often done on the same visit')}</h2>${photoCards(cards)}${parent ? `<p><a href="${sPath(parent)}">All ${esc(parent.name)}</a></p>` : ''}</div></section>
<section class="band"><div class="wrap"><h2>Where we do this work</h2>${linkList([['Lafayette', '/'], ...cities.map((c) => [c.name, cPath(c)])])}</div></section>
${cta(`Need ${s.name.split(' & ')[0].toLowerCase().replace('hvac', 'HVAC').replace(/^ac /, 'AC ')}?`, 'Estimates are free for most projects. Tell us about the job and we will take it from there.', s.slug)}`,
  });
}

/* ---------- locations ---------- */
const tier = (n) => towns.filter((t) => t.tier === n);
const townItems = (list) => `<ul class="links">${list.map((t) => `<li>${t.page ? `<a href="${cPath(t)}">${t.name}</a>` : t.name === 'Lafayette' ? '<a href="/">Lafayette</a>' : t.name}</li>`).join('')}</ul>`;
const locGuide = guide('page-locations');
page({
  path: '/locations', ld: [faqLd(locGuide.faqs)], title: T('Service Areas in Acadiana'), crumbs: [home, ['Service Areas', '/locations']],
  desc: 'Cajun Handyman Solutions serves Lafayette, Youngsville, Broussard, Carencro, Scott, New Iberia and towns across Acadiana. Check your zip code.',
  body: `<section class="pagehead"><div class="wrap"><h1>Handyman service areas across Acadiana</h1><p class="lead">Based in Lafayette, working in ${towns.length} towns across the region.</p></div></section><section class="band"><div class="wrap split wide"><div>${zipForm()}<h2>Primary areas</h2>${townItems(tier(1))}<h2>Secondary areas</h2>${townItems(tier(2))}<h2>Extended areas</h2>${townItems(tier(3))}</div>${areaMap()}</div></section>${guideHtml(locGuide)}${faqHtml(locGuide.faqs)}${cta('Not sure we cover you?', 'Call or send your address and we will tell you.')}`,
});
const cityPhotos = {
  youngsville: 'scene-newbuild', broussard: 'scene-newbuild', carencro: 'scene-street', duson: 'scene-street',
  scott: 'scene-cottage', maurice: 'scene-cottage', milton: 'scene-cottage', 'breaux-bridge': 'scene-bayou', 'new-iberia': 'scene-bayou',
};
for (const c of cities) {
  const p = c.page;
  const h1 = `Handyman in ${c.name}, LA`;
  const g = guide(`city-${c.page.slug}`);
  const faqs = [p.faq, ...g.faqs, [`How soon can you get to ${c.name}?`, 'Most jobs can be scheduled within 24 to 48 hours, depending on availability and scope.'], [`Are estimates free in ${c.name}?`, 'Yes, for most projects. Send your list or call and we will give you a clear quote.']];
  page({
    path: cPath(c), title: T(h1), crumbs: [home, ['Service Areas', '/locations'], [c.name, cPath(c)]],
    desc: `Handyman in ${c.name}, LA for repairs, painting, rental turnovers and licensed HVAC. Local, insured team from Lafayette. Free estimates.`,
    ld: [{ '@type': 'Service', name: `Handyman service in ${c.name}, LA`, serviceType: 'Handyman', url: abs(cPath(c)), provider: { '@id': bizId }, areaServed: { '@type': 'City', name: c.name, containedInPlace: { '@type': 'AdministrativeArea', name: `${p.parish}, Louisiana` } } }, faqLd(faqs)],
    body: `<section class="pagehead"><div class="wrap split"><div><h1>${esc(h1)}</h1><p class="lead">${esc(p.lead)}</p><div class="btns">${quoteBtn('')}${callBtn('btn btn-line')}</div></div>${img(cityPhotos[c.slug], { cls: 'photo', eager: true, sizes: '(min-width:900px) 45vw, 100vw' })}</div></section>
<section class="band"><div class="wrap cols"><div class="prose">${p.sections.map(([h, t]) => `<h2>${esc(h)}</h2><p>${md(t)}</p>`).join('')}${toc(g)}</div><aside class="sheet"><h2>Good to know</h2><dl><dt>Parish</dt><dd>${esc(p.parish)}</dd><dt>Zip code</dt><dd>${c.zips.join(', ')}</dd><dt>Hours</dt><dd>${biz.hoursText}</dd><dt>HVAC license</dt><dd>${biz.hvacLicense}</dd></dl></aside></div></section>
<section class="band tint"><div class="wrap"><h2>Often useful in ${esc(c.name)}</h2>${photoCards(p.picks.map((k) => svc[k]))}<p><a href="/services">See all services</a></p></div></section>
${guideHtml(g)}${reviewsHtml((r) => r.city === c.name)}${faqHtml(faqs, `Questions from ${c.name}`)}<section class="band"><div class="wrap"><h2>Nearby towns we serve</h2>${linkList([['Lafayette', '/'], ...p.near.map((n) => [cityBySlug[n].name, cPath(cityBySlug[n])]), ['All service areas', '/locations']])}</div></section>${cta(`Need a hand in ${c.name}?`, 'Send the list and get a free estimate.')}`,
  });
}

/* ---------- other pages ---------- */
const pmGuide = guide('page-property-managers');
const pmFaqs = [svc.turnover.faqs[2], svc['property-maintenance'].faqs[0], svc.turnover.faqs[0], ['Do you work on light commercial property?', 'Yes. We work on homes, rentals and light commercial spaces.'], ...pmGuide.faqs];
page({
  path: '/property-managers', title: 'Property Manager Maintenance in Lafayette, LA', crumbs: [home, ['Property Managers', '/property-managers']],
  desc: 'Maintenance, make-readies and licensed HVAC for property managers and investors in Lafayette, LA. One contact, clear quotes, 3 to 5 day turnovers.',
  ld: [faqLd(pmFaqs)],
  body: `<section class="pagehead"><div class="wrap split"><div><h1>Maintenance for property managers in Lafayette, LA</h1><p class="lead">One contact for repairs, turnovers and HVAC across your portfolio, whether that is one rental or many.</p><div class="btns">${quoteBtn('property-maintenance')}${callBtn('btn btn-line')}</div></div>${img('property-maintenance', { cls: 'photo', eager: true, sizes: '(min-width:900px) 45vw, 100vw' })}</div></section>
<section class="band"><div class="wrap cols"><div class="prose"><h2>Fewer vendors to manage</h2><p>A normal turnover can involve a painter, a handyman and an HVAC company. We cover all three, so there is one schedule and one point of contact.</p><h2>Units back on the market</h2><p>Most standard <a href="/services/turnover">turnovers</a> are finished in 3 to 5 days. Non-emergency <a href="/services/property-maintenance">maintenance requests</a> are typically addressed within 24 to 48 hours.</p><h2>HVAC without the wait</h2><p>We are licensed for <a href="/services/hvac">HVAC</a> and prioritize urgent calls from our regular property management clients. <a href="/services/hvac-maintenance">Routine maintenance</a> can be scheduled across several units.</p>${toc(pmGuide)}</div><aside class="sheet"><h2>At a glance</h2><dl><dt>Standard turnover</dt><dd>3 to 5 days</dd><dt>Maintenance response</dt><dd>24 to 48 hours, non-emergency</dd><dt>Work orders</dt><dd>We work in your preferred system</dd><dt>Coverage</dt><dd>Licensed and insured, HVAC ${biz.hvacLicense}</dd></dl></aside></div></section>
${guideHtml(pmGuide)}${faqHtml(pmFaqs)}<section class="band"><div class="wrap"><h2>Where we support rentals</h2>${linkList([['Lafayette', '/'], ...cities.map((c) => [c.name, cPath(c)])])}</div></section>${cta('Have a unit coming vacant?', 'Send the address and move-out date and we will quote the turnover.', 'turnover')}`,
});
const aboutGuide = guide('page-about');
page({
  path: '/about', ld: [faqLd(aboutGuide.faqs)], title: T('About Mason Ball'), crumbs: [home, ['About', '/about']],
  desc: 'Cajun Handyman Solutions was founded in Lafayette by a husband-and-wife team of LSU mechanical engineers. Meet Mason Ball.',
  body: `<section class="pagehead"><div class="wrap split"><div><h1>About Cajun Handyman Solutions</h1><p class="lead">Founded in Lafayette by a husband-and-wife team, both lifelong South Louisiana residents and LSU mechanical engineering graduates.</p></div>${img('team', { cls: 'photo', eager: true, sizes: '(min-width:900px) 45vw, 100vw' })}</div></section>
<section class="band"><div class="wrap cols"><div class="prose"><h2>Meet Mason Ball</h2><p>Mason brings an engineer's precision to home repair and HVAC. With hands-on experience in residential construction, handyman work and HVAC, he approaches each job the same way: understand the problem, choose a practical fix and do it right the first time.</p><h2>Why an engineering background helps</h2><p>Most repairs have a cause behind them. A ceiling stain is a leak. A cold, damp room can be an oversized AC. We look for the root cause and not only the quick fix, so you are not paying for the same repair twice.</p><h2>How we work</h2><p>We show up, communicate clearly and treat every property like our own. That is what we were raised on here: hard work, honesty and integrity.</p></div><aside class="sheet"><h2>The basics</h2><dl><dt>Based in</dt><dd>Lafayette, Louisiana</dd><dt>Education</dt><dd>LSU mechanical engineering</dd><dt>License</dt><dd>State HVAC ${biz.hvacLicense}</dd><dt>Insurance</dt><dd>Fully insured</dd><dt>Hours</dt><dd>${biz.hoursText}</dd></dl></aside></div></section>
${guideHtml(aboutGuide)}${faqHtml(aboutGuide.faqs)}<section class="band"><div class="wrap"><h2>What we do</h2>${linkList(hubs.map((h) => [h.name, sPath(h)]))}</div></section>${cta('Put us to work', 'Send us the list or call to talk it through.')}`,
});
page({
  path: '/contact', title: T('Contact Us in Lafayette, LA'), crumbs: [home, ['Contact', '/contact']],
  desc: `Call Cajun Handyman Solutions at ${biz.phone} for handyman and HVAC service in Lafayette, LA. Open Monday to Friday, 9 to 5.`,
  body: `<section class="pagehead"><div class="wrap"><h1>Contact Cajun Handyman Solutions</h1><p class="lead">For an active leak or an AC that is down, call. For everything else, the form is just as good.</p></div></section><section class="band"><div class="wrap cols"><div><h2>Send a request</h2>${quoteForm()}</div><aside class="sheet"><h2>Reach us directly</h2><dl><dt>Phone</dt><dd><a href="${tel}">${biz.phone}</a></dd><dt>Email</dt><dd><a href="mailto:${biz.email}">${biz.email}</a></dd><dt>Hours</dt><dd>${biz.hoursText}</dd><dt>Service area</dt><dd><a href="/locations">Lafayette and Acadiana</a></dd></dl>${biz.googleMapsEmbedUrl ? `<iframe title="Map" src="${esc(biz.googleMapsEmbedUrl)}" loading="lazy"></iframe>` : ''}</aside></div></section>`,
});
page({
  path: '/book', title: T('Get a Free Quote in Lafayette, LA'), crumbs: [home, ['Free Quote', '/book']],
  desc: 'Request a free estimate for handyman, painting, turnover or HVAC work in Lafayette, LA. Pick what you need and tell us about the property.',
  body: `<section class="pagehead"><div class="wrap"><h1>Get a free quote</h1><p class="lead">Check everything on your list. We will get back to you quickly with an estimate.</p></div></section><section class="band"><div class="wrap narrow">${quoteForm()}</div></section>`,
});
page({
  path: '/privacy', title: T('Privacy Policy'), crumbs: [home, ['Privacy', '/privacy']], desc: 'How Cajun Handyman Solutions uses the information you send in a quote request.',
  body: `<section class="pagehead"><div class="wrap"><h1>Privacy policy</h1></div></section><section class="band"><div class="wrap prose"><h2>What we collect</h2><p>When you request a quote, we receive what you enter: your name, phone number, email, property address and details about the job.</p><h2>How we use it</h2><p>We use it to respond to you, prepare an estimate and complete the work. We do not sell your information.</p><h2>Your choices</h2><p>To see, correct or delete the information you sent us, email <a href="mailto:${biz.email}">${biz.email}</a> or call <a href="${tel}">${biz.phone}</a>.</p></div></section>`,
});
page({
  path: '/404', index: false, title: T('Page Not Found'), desc: 'This page does not exist.',
  body: `<section class="pagehead"><div class="wrap"><h1>We could not find that page</h1><p class="lead">It may have moved. Try the services list, or call and we will point you the right way.</p><div class="btns"><a class="btn btn-red" href="/services">See services</a>${callBtn('btn btn-line')}</div></div></section>`,
});

/* ---------- crawl files and data ---------- */
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${abs(p)}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${biz.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(out, 'zips.json'), JSON.stringify(Object.fromEntries(towns.flatMap((t) => t.zips.map((z) => [z, { n: t.name, p: t.page ? cPath(t) : null }])))));
console.log(`Built ${pages.length} indexable pages into dist/`);
