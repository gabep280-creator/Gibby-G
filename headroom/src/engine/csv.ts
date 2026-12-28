import { daysBetween, isDate } from "./dates";
import { toCents } from "./money";
import { guessCategory } from "./parse";
import { uid, type Cents, type State, type Tx } from "./types";

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const head = src.slice(0, src.indexOf("\n") + 1 || undefined);
  const sep = [",", ";", "\t"].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

/** Reads a column of dates, working out whether day or month comes first. */
export function parseDates(col: string[]): (string | null)[] {
  const parts = col.map((x) => x.split(/[T ]/)[0].split(/[/.\-]/).map(Number));
  const dayFirst = parts.some((p) => p.length === 3 && p[0] > 12 && p[0] <= 31 && p[1] <= 12);
  return parts.map((p) => {
    if (p.length !== 3 || p.some(isNaN)) return null;
    let [y, m, d] = p[0] > 31 ? p : dayFirst ? [p[2], p[1], p[0]] : [p[2], p[0], p[1]];
    if (y < 100) y += 2000;
    const s = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return isDate(s) ? s : null;
  });
}

export interface Mapping { header: boolean; date: number; payee: number; memo: number; amount: number; out: number; in: number; flip: boolean }

export function guessMapping(rows: string[][]): Mapping {
  const h = (rows[0] ?? []).map((x) => x.toLowerCase());
  const find = (...names: RegExp[]) => {
    for (const re of names) { const i = h.findIndex((x) => re.test(x)); if (i >= 0) return i; }
    return -1;
  };
  const header = !(rows[0] ?? []).some((x) => parseDates([x])[0]);
  if (!header) {
    const r = rows[0];
    const date = r.findIndex((x) => parseDates([x])[0]);
    const amount = r.findIndex((x, i) => i !== date && toCents(x) !== null && /^[-+($€£\d.,)\s]+$/.test(x));
    const payee = r.reduce((b, x, i) => (i !== date && i !== amount && x.length > (r[b]?.length ?? 0) ? i : b), -1);
    return { header, date, payee, memo: -1, amount, out: -1, in: -1, flip: false };
  }
  const out = find(/outflow/, /debit/, /withdraw/, /money out|paid out/);
  const inn = find(/inflow/, /credit(?! card)/, /deposit/, /money in|paid in/);
  const both = out >= 0 && inn >= 0;
  return {
    header, out: both ? out : -1, in: both ? inn : -1,
    date: find(/^(transaction |trans\.? )?date$/, /date/, /posted/),
    payee: find(/payee/, /description/, /merchant/, /name/, /details/),
    memo: find(/memo/, /note/, /reference/),
    amount: both ? -1 : find(/^amount/, /amount/, /value/),
    flip: false,
  };
}

export interface Draft { date: string; payee: string; memo: string; amount: Cents; catId: string | null; duplicate: boolean }

export function draftsFrom(rows: string[][], m: Mapping, s: State, accountId: string): { drafts: Draft[]; skipped: number } {
  const body = m.header ? rows.slice(1) : rows;
  const dates = parseDates(body.map((r) => r[m.date] ?? ""));
  // A match is an existing entry with the same amount within three days; each can be used once.
  const pool = s.txs
    .filter((t) => t.accountId === accountId || t.toAccountId === accountId)
    .map((t) => ({ date: t.date, amount: t.accountId === accountId ? t.amount : -t.amount, used: false }));
  const drafts: Draft[] = [];
  let skipped = 0;
  body.forEach((r, i) => {
    const amt = m.amount >= 0 ? toCents(r[m.amount] ?? "")
      : r[m.out] || r[m.in] ? Math.abs(toCents(r[m.in] ?? "") ?? 0) - Math.abs(toCents(r[m.out] ?? "") ?? 0) : null;
    const date = dates[i];
    if (amt === null || !date) { skipped++; return; }
    const amount = m.flip ? -amt || 0 : amt;
    const hit = pool
      .filter((p) => !p.used && p.amount === amount && Math.abs(daysBetween(p.date, date)) <= 3)
      .sort((a, b) => Math.abs(daysBetween(a.date, date)) - Math.abs(daysBetween(b.date, date)))[0];
    if (hit) hit.used = true;
    const payee = r[m.payee] ?? "";
    drafts.push({ date, payee, memo: m.memo >= 0 ? r[m.memo] ?? "" : "", amount, catId: guessCategory(s, payee), duplicate: !!hit });
  });
  return { drafts, skipped };
}

export const draftToTx = (d: Draft, accountId: string): Tx => ({
  id: uid(), date: d.date, accountId, payee: d.payee, amount: d.amount, catId: d.catId, cleared: 1,
  ...(d.memo ? { memo: d.memo } : {}),
});

/** Quote a cell, and stop spreadsheets from running text as a formula. */
const cell = (x: string) => {
  const safe = /^[=+@\-\t\r]/.test(x) && toCents(x) === null ? "'" + x : x;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export const toCsv = (rows: string[][]) => rows.map((r) => r.map(cell).join(",")).join("\n");
