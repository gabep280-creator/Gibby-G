import { balances, computeBudget, isCash, legs } from "./budget";
import { addDays, daysBetween, monthOf, nextDate } from "./dates";
import { RTA, type Account, type Cents, type Freq, type Schedule, type State, type Tx } from "./types";

export interface Event { date: string; payee: string; amount: Cents; schedule?: Schedule }
export interface Point { date: string; value: Cents; events: Event[] }
export interface Forecast { start: Cents; points: Point[]; low: Point; everyday: Cents }

export const normPayee = (p: string) =>
  p.toLowerCase().replace(/[#*]?\d{2,}/g, " ").replace(/[^a-z& ]+/g, " ").replace(/\s+/g, " ").trim();

/** Average spent per day on things that are not scheduled, over the last 60 days. An envelope with a
 * scheduled bill is left out whatever the payee is called, so it is not counted twice. */
export function everydaySpend(s: State, today: string): Cents {
  const acct = new Map(s.accounts.map((a) => [a.id, a]));
  const planned = new Set(s.schedules.map((x) => normPayee(x.payee)));
  const billed = new Set(s.schedules.filter((x) => x.amount < 0 && x.catId).map((x) => x.catId));
  const from = addDays(today, -60);
  let sum = 0, first = today;
  for (const t of s.txs) {
    if (t.date > today) continue;
    if (t.date < first) first = t.date;
    if (t.date <= from || t.opening || planned.has(normPayee(t.payee))) continue;
    for (const l of legs(t, acct)) {
      const a = acct.get(l.accountId);
      if (l.internal || l.catId === RTA || billed.has(l.catId) || !a || a.type === "tracking") continue;
      sum -= l.amount;
    }
  }
  const days = Math.min(60, daysBetween(first, today) + 1);
  return days < 14 ? 0 : Math.max(0, Math.round(sum / days));
}

/**
 * Projects the cash that is not already owed to a card. A card purchase counts the day it is made;
 * a card payment only counts for the part that pays down older debt. Savings accounts are left out
 * unless asked for, so moving money into savings counts as spending it.
 */
export function forecast(
  s: State, today: string, days: number,
  opts: { everyday?: boolean; savings?: boolean; extra?: { amount: Cents; date: string } } = {},
): Forecast {
  const acct = new Map(s.accounts.map((a) => [a.id, a]));
  const bal = balances(s, today);
  const view = computeBudget(s, monthOf(today)).months[monthOf(today)];
  const counts = (a?: Account) => isCash(a) && (opts.savings || a!.type !== "savings");
  let cash = 0;
  const owed = new Map<string, Cents>();
  for (const a of s.accounts) {
    if (counts(a)) cash += bal[a.id].total;
    else if (a.type === "credit") {
      const env = s.cats.find((c) => c.cardId === a.id);
      owed.set(a.id, Math.max(0, (env && view.cats[env.id]?.available) || 0));
    }
  }
  const end = addDays(today, days);
  const byDay = new Map<string, Event[]>();
  const move = new Map<string, { accountId: string; amount: Cents }[]>();
  const push = (date: string, e: Event, ls: { accountId: string; amount: Cents }[]) => {
    byDay.set(date, [...(byDay.get(date) ?? []), e]);
    move.set(date, [...(move.get(date) ?? []), ...ls]);
  };
  for (const x of s.schedules) {
    let d: string | null = x.next;
    for (let i = 0; d && d <= end && i < 1000; i++, d = nextDate(d, x.freq, x.day)) {
      const ls = [{ accountId: x.accountId, amount: x.amount }];
      if (x.toAccountId) ls.push({ accountId: x.toAccountId, amount: -x.amount });
      const date = d < today ? today : d; // overdue items land today
      push(date, { date, payee: x.payee, amount: x.amount, schedule: x }, ls);
    }
  }
  // Transactions already entered with a future date.
  for (const t of s.txs)
    if (t.date > today && t.date <= end) {
      const ls = [{ accountId: t.accountId, amount: t.amount }];
      if (t.toAccountId) ls.push({ accountId: t.toAccountId, amount: -t.amount });
      push(t.date, { date: t.date, payee: t.payee, amount: t.amount }, ls);
    }

  const line = () => cash - [...owed.values()].reduce((x, y) => x + Math.max(0, y), 0);
  const start = line();
  const daily = opts.everyday ? everydaySpend(s, today) : 0;
  let loose = 0;
  const points: Point[] = [];
  for (let i = 0; i <= days; i++) {
    const date = addDays(today, i);
    for (const l of move.get(date) ?? []) {
      const a = acct.get(l.accountId);
      if (counts(a)) cash += l.amount;
      else if (a?.type === "credit") owed.set(a.id, (owed.get(a.id) ?? 0) - l.amount);
    }
    if (i > 0) loose += daily;
    const extra = opts.extra && opts.extra.date <= date ? opts.extra.amount : 0;
    points.push({ date, value: line() - loose - extra, events: byDay.get(date) ?? [] });
  }
  const low = points.reduce((a, b) => (b.value < a.value ? b : a));
  return { start, points, low, everyday: daily };
}

export interface Found {
  payee: string; amount: Cents; freq: Freq; next: string; day: number;
  accountId: string; catId: string | null; count: number;
  /** Set when the latest charge is higher than the one before. */
  was?: Cents;
}

const SPANS: [Freq, number, number][] = [
  ["weekly", 6, 8], ["biweekly", 13, 15], ["monthly", 27, 32], ["quarterly", 88, 94], ["yearly", 360, 370],
];

/** Bills and subscriptions that repeat but are not scheduled yet. */
export function findRecurring(s: State, today: string): Found[] {
  const planned = new Set(s.schedules.map((x) => normPayee(x.payee)));
  const groups = new Map<string, Tx[]>();
  for (const t of s.txs) {
    if (t.toAccountId || t.opening || t.splits?.length || t.date > today) continue;
    const k = normPayee(t.payee);
    if (!k || planned.has(k)) continue;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  const out: Found[] = [];
  for (const list of groups.values()) {
    if (list.length < 3) continue;
    list.sort((a, b) => (a.date < b.date ? -1 : 1));
    const gaps = list.slice(1).map((t, i) => daysBetween(list[i].date, t.date));
    const span = SPANS.find(([, lo, hi]) => gaps.every((g) => g >= lo && g <= hi));
    if (!span) continue;
    const last = list[list.length - 1];
    const prev = list.slice(-4, -1).reverse().find((t) => t.amount !== last.amount) ?? last;
    const sizes = list.map((t) => Math.abs(t.amount));
    if (Math.max(...sizes) > Math.min(...sizes) * 1.35 || !list.every((t) => t.amount < 0 === last.amount < 0)) continue;
    const day = Number(last.date.slice(8));
    const next = nextDate(last.date, span[0], day)!;
    if (daysBetween(next, today) > 14) continue; // looks cancelled
    out.push({
      payee: last.payee, amount: last.amount, freq: span[0], next, day, accountId: last.accountId,
      catId: last.catId, count: list.length,
      was: last.amount < 0 && last.amount < prev.amount ? prev.amount : undefined,
    });
  }
  return out.sort((a, b) => a.amount - b.amount);
}
