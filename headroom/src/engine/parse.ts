import { addDays, isDate, weekday } from "./dates";
import { normPayee } from "./forecast";
import { evalAmount } from "./money";
import { RTA, type Cents, type State } from "./types";

export interface Quick { amount: Cents | null; date: string; payee: string; accountId?: string; catId: string | null }

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length > 2);

/** The category last used for a payee. */
export function guessCategory(s: State, payee: string): string | null {
  const k = normPayee(payee);
  if (!k) return null;
  let best: string | null = null, date = "";
  for (const t of s.txs)
    if (t.catId && !t.toAccountId && t.date >= date && normPayee(t.payee) === k) { best = t.catId; date = t.date; }
  return best && (best === RTA || s.cats.some((c) => c.id === best)) ? best : null;
}

/** "14.50 coffee at Starbucks yesterday on visa" */
export function parseQuick(text: string, s: State, today: string): Quick {
  let t = ` ${text.trim()} `;
  const q: Quick = { amount: null, date: today, payee: "", catId: null };
  const cut = (re: RegExp) => {
    const m = t.match(re);
    if (m) t = t.replace(m[0], " ");
    return m;
  };

  let m: RegExpMatchArray | null;
  const back = (n: string) => {
    // Without a year, a date that has not happened yet means last year's.
    const y = Number(today.slice(0, 4));
    const d = `${y}-${n}`;
    return d > addDays(today, 31) ? `${y - 1}-${n}` : d;
  };
  const p2 = (x: string | number) => String(x).padStart(2, "0");
  const setDate = (d: string) => { if (isDate(d)) q.date = d; };
  if ((m = cut(/\s(\d{4}-\d{2}-\d{2})(?=\s)/))) setDate(m[1]);
  else if ((m = cut(/\s(?:on )?(\d{1,2})\/(\d{1,2})(?=\s)/i))) setDate(back(`${p2(m[1])}-${p2(m[2])}`));
  else if ((m = cut(new RegExp(`\\s(?:on )?(${MONTHS.join("|")})[a-z]* (\\d{1,2})(?:st|nd|rd|th)?(?=\\s)`, "i"))))
    setDate(back(`${p2(MONTHS.indexOf(m[1].toLowerCase()) + 1)}-${p2(m[2])}`));
  else if (cut(/\syesterday(?=\s)/i)) q.date = addDays(today, -1);
  else if (cut(/\stoday(?=\s)/i)) q.date = today;
  else if ((m = cut(new RegExp(`\\s(?:on |last )?(${DAYS.join("|")})(?=\\s)`, "i")))) {
    const back = (weekday(today) - DAYS.indexOf(m[1].toLowerCase()) + 7) % 7 || 7;
    q.date = addDays(today, -back);
  }

  const income = !!cut(/\s(?:got paid|income|received|refund)(?=\s)/i);
  if ((m = cut(/\s([+-]?)[$€£]?(\d[\d,]*(?:\.\d{1,2})?)(?=\s)/))) {
    const n = evalAmount(m[2]);
    if (n !== null) q.amount = m[1] === "+" || income ? n : -n;
  }

  // An account, only when introduced: "on visa", "from checking".
  const intro = t.match(/\s(?:on|with|from|using|to|into)\s+(?:my\s+)?([a-z0-9' ]+)$/i);
  if (intro) {
    const w = words(intro[1]);
    const a = s.accounts.find((a) => !a.closed && w.length > 0 && w.every((x) => words(a.name).includes(x)));
    if (a) { q.accountId = a.id; t = t.replace(intro[0], " "); }
  }

  const split = t.match(/^(.*?)\s(?:at|for)\s+(.+)$/i);
  const parts = split ? [split[1], split[2]] : [t];
  const catFor = (x: string) => {
    const w = words(x);
    return s.cats.find((c) => !c.hidden && !c.cardId && w.length > 0 && words(c.name).some((n) => w.some((y) => y === n || y + "s" === n || y === n + "s")))?.id ?? null;
  };
  const isAt = split && / at /i.test(t);
  const payee = isAt ? parts[1] : parts[0].trim() || parts[1] || "";
  q.payee = payee.trim().replace(/\s+/g, " ").replace(/(^|\s)[a-z]/g, (x) => x.toUpperCase());
  q.catId = guessCategory(s, q.payee) ?? catFor(t);
  if (q.amount !== null && q.amount > 0 && !q.catId) q.catId = RTA;
  return q;
}
