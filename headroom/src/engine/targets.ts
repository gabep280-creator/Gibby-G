import { addMonths, monthOf, monthsBetween, nextDate } from "./dates";
import { computeBudget, type MonthView } from "./budget";
import type { Category, Cents, Schedule, State } from "./types";

/** The month a dated target is working toward, as seen from `month`. */
export function dueMonth(c: Category, month: string): string | null {
  const t = c.target;
  if (t?.kind !== "by" || !t.due) return null;
  if (t.due >= month || !t.every) return t.due;
  const cycles = Math.ceil(monthsBetween(t.due, month) / t.every);
  return addMonths(t.due, cycles * t.every);
}

/** The bills an envelope pays. They stand in for its target. */
export const billsOf = (s: State, id: string): Schedule[] => s.schedules.filter((x) => x.catId === id && x.amount < 0 && !x.toAccountId);

/** How much more this envelope wants this month: its bills due by the end of it, or else its target. */
export function needed(s: State, c: Category, v: MonthView): Cents {
  const t = c.target;
  const row = v.cats[c.id];
  const bills = billsOf(s, c.id);
  if (bills.length && row) {
    let owed = 0;
    for (const x of bills)
      for (let d: string | null = x.next; d && monthOf(d) <= v.month; d = nextDate(d, x.freq, x.day)) owed -= x.amount;
    return Math.max(0, owed - Math.max(0, row.available));
  }
  if (!t || !row) return 0;
  if (t.kind === "monthly") return Math.max(0, t.amount - row.assigned);
  if (t.kind === "refill") return Math.max(0, t.amount - row.carry - row.assigned);
  const due = dueMonth(c, v.month);
  if (!due || due < v.month) return 0;
  const left = monthsBetween(v.month, due) + 1;
  return Math.max(0, Math.ceil(Math.max(0, t.amount - row.carry) / left) - row.assigned);
}

/** Categories in funding order: bills due soonest first, then the order on the plan. */
export function fundingOrder(s: State, month: string): Category[] {
  const due = new Map<string, string>();
  for (const x of s.schedules)
    if (x.catId && x.amount < 0 && monthOf(x.next) <= month) {
      const d = due.get(x.catId);
      if (!d || x.next < d) due.set(x.catId, x.next);
    }
  const pos = new Map(s.groups.map((g, i) => [g.id, i]));
  return s.cats
    .filter((c) => !c.hidden)
    .map((c, i) => ({ c, d: due.get(c.id) ?? "9", g: pos.get(c.groupId) ?? 99, i }))
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.g - b.g || a.i - b.i))
    .map((x) => x.c);
}

export type Changes = Record<string, Cents>;

/** Top up overspent envelopes first, then targets, stopping when the money runs out. */
export function planFunding(s: State, v: MonthView): { add: Changes; total: Cents; short: Cents } {
  let pot = Math.max(0, v.rta);
  const add: Changes = {};
  let total = 0, want = 0;
  const give = (id: string, n: Cents) => {
    want += n;
    const x = Math.min(n, pot);
    if (x > 0) { add[id] = (add[id] ?? 0) + x; pot -= x; total += x; }
  };
  const order = fundingOrder(s, v.month);
  const cover = (now: MonthView, cards: boolean) => {
    for (const c of order) {
      const a = now.cats[c.id]?.available ?? 0;
      if (a < 0 && !!c.cardId === cards) give(c.id, -a);
    }
  };
  cover(v, false);
  // Covering a card purchase also fills that card's payment envelope, so look again before covering those.
  const mine = { ...s.assigned[v.month] };
  for (const [id, n] of Object.entries(add)) mine[id] = (mine[id] ?? 0) + n;
  cover(total ? computeBudget({ ...s, assigned: { ...s.assigned, [v.month]: mine } }, v.month).months[v.month] : v, true);
  const covered = { ...add };
  for (const c of order) {
    give(c.id, Math.max(0, needed(s, c, v) - (covered[c.id] ?? 0)));
  }
  return { add, total, short: want - total };
}

/** Where to take money from to cover a gap: the envelopes with most to spare after their target. */
export function sources(s: State, v: MonthView, exceptId: string): { cat: Category; spare: Cents }[] {
  return s.cats
    .filter((c) => c.id !== exceptId && !c.cardId && (v.cats[c.id]?.available ?? 0) > 0)
    .map((cat) => ({ cat, spare: v.cats[cat.id].available }))
    .sort((a, b) => Number(!!a.cat.target) - Number(!!b.cat.target) || b.spare - a.spare);
}
