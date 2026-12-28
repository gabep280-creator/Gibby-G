// Serves the static site and saves quote requests to D1.
// Email alerts turn on once the RESEND_API_KEY secret is set.
const limits = { name: 120, phone: 40, email: 200, address: 300, services: 1000, urgency: 60, time: 60, notes: 4000, page: 200 };
const required = ['name', 'phone', 'email', 'address'];
const schema = `CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'new',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  services TEXT NOT NULL,
  urgency TEXT NOT NULL,
  time TEXT NOT NULL,
  notes TEXT NOT NULL,
  page TEXT NOT NULL,
  emailed INTEGER NOT NULL DEFAULT 0
)`;
const json = (status, body) => Response.json(body, { status });

async function alertOwner(env, id, lead) {
  if (!env.RESEND_API_KEY) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.LEAD_FROM, to: [env.LEAD_TO], reply_to: lead.email,
      subject: `New quote request: ${lead.name.replace(/\s+/g, ' ')}`,
      text: Object.keys(limits).map((k) => `${k}: ${lead[k] || '-'}`).join('\n'),
    }),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  await env.DB.prepare('UPDATE leads SET emailed = 1 WHERE id = ?').bind(id).run();
}

async function saveQuote(request, env, ctx) {
  if (request.method !== 'POST') return json(405, { error: 'Use POST' });
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json(403, { error: 'Wrong origin' });
  const text = await request.text();
  if (text.length > 10000) return json(413, { error: 'Too long' });
  let input;
  try { input = JSON.parse(text); } catch { return json(400, { error: 'Invalid JSON' }); }
  const lead = Object.fromEntries(Object.entries(limits).map(([k, max]) => [k, String(input?.[k] ?? '').trim().slice(0, max)]));
  if (required.some((k) => !lead[k]) || !/^\S+@\S+\.\S+$/.test(lead.email)) return json(400, { error: 'Missing or invalid contact details' });
  const cols = Object.keys(limits);
  await env.DB.prepare(schema).run();
  const row = await env.DB.prepare(`INSERT INTO leads (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')}) RETURNING id`).bind(...cols.map((k) => lead[k])).first();
  ctx.waitUntil(alertOwner(env, row.id, lead).catch((e) => console.error(`Lead ${row.id} saved, alert failed: ${e.message}`)));
  return json(200, { ok: true });
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== '/api/quote') return env.ASSETS.fetch(request);
    try {
      return await saveQuote(request, env, ctx);
    } catch (e) {
      console.error(e);
      return json(500, { error: 'Could not save the request' });
    }
  },
};
