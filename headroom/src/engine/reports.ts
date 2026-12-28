import { computeBudget, isCash, legs, onBudget } from "./budget";
import { addMonths, daysBetween, monthOf } from "./dates";
import { RTA, type Cents, type State } from "./types";

export const monthRange = (end: string, n: number) =>
  Array.from({ length: n }, (_, i) => addMonths(end, i - n + 1));

export function spendingByCategory(s: State, months: string[]): { id: string; name: string; total: Cents }[] {
  const b = computeBudget(s, months[months.length - 1]);
  return s.cats
    .filter((c) => !c.cardId)
    .map((c) => ({
      id: c.id, name: c.name,
      total: -months.reduce((x, m) => x + (b.months[m]?.cats[c.id]?.activity ?? 0), 0),
    }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Money earned and spent per month; opening balances are not income. */
export function flow(s: State, months: string[]): { month: string; income: Cents; spent: Cents }[] {
  const acct = new Map(s.accounts.map((a) => [a.id, a]));
  const out = new Map(months.map((m) => [m, { month: m, income: 0, spent: 0 }]));
  for (const t of s.txs) {
    const row = out.get(monthOf(t.date));
    if (!row || t.opening) continue;
    for (const l of legs(t, acct)) {
      if (l.internal || !onBudget(acct.get(l.accountId))) continue;
      if (l.catId === RTA) row.income += l.amount;
      else row.spent -= l.amount;
    }
  }
  return [...out.values()];
}

export function netWorth(s: State, months: string[]): { month: string; assets: Cents; debts: Cents; net: Cents }[] {
  const bal = new Map<string, Cents>();
  const sorted = [...s.txs].sort((a, b) => (a.date < b.date ? -1 : 1));
  const known = new Set(s.accounts.map((a) => a.id));
  let i = 0;
  return months.map((month) => {
    for (; i < sorted.length && monthOf(sorted[i].date) <= month; i++) {
      const t = sorted[i];
      bal.set(t.accountId, (bal.get(t.accountId) ?? 0) + t.amount);
      if (t.toAccountId) bal.set(t.toAccountId, (bal.get(t.toAccountId) ?? 0) - t.amount);
    }
    let assets = 0, debts = 0;
    for (const [id, v] of bal) if (known.has(id)) v >= 0 ? (assets += v) : (debts -= v);
    return { month, assets, debts, net: assets - debts };
  });
}

/** Days between earning money and spending it, first in first out, over the last ten cash outflows. */
export function ageOfMoney(s: State, today: string): number | null {
  const acct = new Map(s.accounts.map((a) => [a.id, a]));
  const moves: { date: string; amount: Cents }[] = [];
  for (const t of s.txs) {
    if (t.date > today) continue;
    const net = [[t.accountId, t.amount], ...(t.toAccountId ? [[t.toAccountId, -t.amount]] : [])] as [string, Cents][];
    const amount = net.reduce((x, [id, n]) => x + (isCash(acct.get(id)) ? n : 0), 0);
    if (amount) moves.push({ date: t.date, amount });
  }
  moves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.amount - a.amount));
  const pool: { date: string; left: Cents }[] = [];
  const ages: number[] = [];
  let head = 0;
  for (const m of moves) {
    if (m.amount > 0) { pool.push({ date: m.date, left: m.amount }); continue; }
    let need = -m.amount, weighted = 0, used = 0;
    while (need > 0 && head < pool.length) {
      const take = Math.min(need, pool[head].left);
      weighted += take * daysBetween(pool[head].date, m.date);
      used += take; need -= take; pool[head].left -= take;
      if (!pool[head].left) head++;
    }
    if (used) ages.push(weighted / used);
  }
  if (ages.length < 10) return null;
  return Math.round(ages.slice(-10).reduce((a, b) => a + b, 0) / 10);
}
