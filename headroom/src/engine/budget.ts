import { addMonths, monthOf } from "./dates";
import { RTA, type Account, type Cents, type State, type Tx } from "./types";

/** One account's share of a transaction. */
export interface Leg {
  accountId: string;
  amount: Cents;
  catId: string | null;
  /** Moves between two accounts inside the budget; needs no category. */
  internal: boolean;
}

export const onBudget = (a?: Account) => !!a && a.type !== "tracking";
export const isCash = (a?: Account) => onBudget(a) && a!.type !== "credit";

export function legs(tx: Tx, acct: Map<string, Account>): Leg[] {
  if (tx.toAccountId) {
    const internal = onBudget(acct.get(tx.accountId)) && onBudget(acct.get(tx.toAccountId));
    return [
      { accountId: tx.accountId, amount: tx.amount, catId: tx.catId, internal },
      { accountId: tx.toAccountId, amount: -tx.amount, catId: tx.catId, internal },
    ];
  }
  if (tx.splits?.length)
    return tx.splits.map((s) => ({ accountId: tx.accountId, amount: s.amount, catId: s.catId, internal: false }));
  return [{ accountId: tx.accountId, amount: tx.amount, catId: tx.catId, internal: false }];
}

/** Whether a transaction still needs someone to choose a category. */
export function needsCategory(tx: Tx, acct: Map<string, Account>): boolean {
  if (tx.opening) return false;
  return legs(tx, acct).some((l) => !l.internal && !l.catId && onBudget(acct.get(l.accountId)));
}

export interface CatMonth {
  carry: Cents;
  assigned: Cents;
  activity: Cents;
  available: Cents;
  /** Overspending paid in cash: comes out of next month's money. */
  cashOver: Cents;
  /** Overspending on a card: becomes card debt. */
  creditOver: Cents;
}

export interface MonthView {
  month: string;
  income: Cents;
  assigned: Cents;
  spent: Cents;
  /** Income to date, less everything assigned to date and past cash overspending. */
  base: Cents;
  /** What can be assigned without breaking this month or any later one. */
  rta: Cents;
  cashOver: Cents;
  uncategorized: Cents;
  cats: Record<string, CatMonth>;
}

export interface Budget {
  first: string;
  months: Record<string, MonthView>;
}

const add = (m: Map<string, Cents>, k: string, v: Cents) => m.set(k, (m.get(k) ?? 0) + v);

interface Bucket {
  income: Cents;
  uncategorized: Cents;
  cash: Map<string, Cents>;
  /** category -> card -> net activity */
  card: Map<string, Map<string, Cents>>;
  /** card -> change to its payment envelope from payments and card income */
  payment: Map<string, Cents>;
}

/** Every month from the first with data through `through`, and later if data goes further. */
export function computeBudget(s: State, through: string): Budget {
  const acct = new Map(s.accounts.map((a) => [a.id, a]));
  const buckets = new Map<string, Bucket>();
  const bucket = (m: string) => {
    let b = buckets.get(m);
    if (!b) buckets.set(m, (b = { income: 0, uncategorized: 0, cash: new Map(), card: new Map(), payment: new Map() }));
    return b;
  };

  for (const tx of s.txs) {
    const b = bucket(monthOf(tx.date));
    for (const l of legs(tx, acct)) {
      const a = acct.get(l.accountId);
      if (!onBudget(a)) continue;
      const card = a!.type === "credit";
      if (l.internal) {
        if (card) add(b.payment, l.accountId, -l.amount);
      } else if (tx.opening) {
        if (!card) b.income += l.amount; // a card's opening balance is debt, not money
      } else if (l.catId === RTA) {
        b.income += l.amount;
        if (card) add(b.payment, l.accountId, -l.amount);
      } else if (!l.catId) {
        if (!card) b.uncategorized += l.amount;
      } else if (card) {
        let m = b.card.get(l.catId);
        if (!m) b.card.set(l.catId, (m = new Map()));
        add(m, l.accountId, l.amount);
      } else add(b.cash, l.catId, l.amount);
    }
  }

  const keys = [...buckets.keys(), ...Object.keys(s.assigned), through].sort();
  const first = keys[0];
  const last = keys[keys.length - 1];
  const plain = s.cats.filter((c) => !c.cardId);
  const cards = s.cats.filter((c) => c.cardId);
  const carry = new Map<string, Cents>();
  const months: Record<string, MonthView> = {};
  let base = 0;

  for (let m = first; m <= last; m = addMonths(m, 1)) {
    const b = bucket(m);
    const asg = s.assigned[m] ?? {};
    const v: MonthView = {
      month: m, income: b.income, assigned: 0, spent: 0, base: 0, rta: 0, cashOver: 0,
      uncategorized: b.uncategorized, cats: {},
    };
    /** Card spending the envelopes covered, by card. */
    const funded = new Map<string, Cents>();

    for (const c of plain) {
      const from = carry.get(c.id) ?? 0;
      const assigned = asg[c.id] ?? 0;
      const onCards = b.card.get(c.id);
      const cardNet = onCards ? [...onCards.values()].reduce((x, y) => x + y, 0) : 0;
      const activity = (b.cash.get(c.id) ?? 0) + cardNet;
      const available = from + assigned + activity;
      let creditOver = 0;
      if (onCards) {
        const out = [...onCards].filter(([, n]) => n < 0);
        const totalOut = -out.reduce((x, [, n]) => x + n, 0);
        creditOver = Math.min(Math.max(0, -available), Math.max(0, -cardNet));
        let left = creditOver;
        out.forEach(([card, n], i) => {
          const share = i === out.length - 1 ? left : Math.min(left, Math.floor((creditOver * -n) / totalOut));
          left -= share;
          add(funded, card, -n - share);
        });
        for (const [card, n] of onCards) if (n >= 0) add(funded, card, -n);
      }
      const cashOver = Math.max(0, -available) - creditOver;
      v.cats[c.id] = { carry: from, assigned, activity, available, cashOver, creditOver };
      v.assigned += assigned;
      v.spent -= activity;
      v.cashOver += cashOver;
      carry.set(c.id, Math.max(0, available));
    }
    for (const c of cards) {
      const from = carry.get(c.id) ?? 0;
      const assigned = asg[c.id] ?? 0;
      const activity = (funded.get(c.cardId!) ?? 0) + (b.payment.get(c.cardId!) ?? 0) + (b.cash.get(c.id) ?? 0);
      const available = from + assigned + activity;
      const cashOver = Math.max(0, -available);
      v.cats[c.id] = { carry: from, assigned, activity, available, cashOver, creditOver: 0 };
      v.assigned += assigned;
      v.cashOver += cashOver;
      carry.set(c.id, Math.max(0, available));
    }
    base += v.income - v.assigned;
    v.base = base;
    base -= v.cashOver;
    months[m] = v;
  }

  // Money assigned in later months is already spoken for today. This month's own overspending
  // is left out until the month closes, because it can still be covered.
  const order = Object.keys(months).sort();
  let next = Infinity;
  for (let i = order.length - 1; i >= 0; i--) {
    const v = months[order[i]];
    v.rta = Math.min(v.base, next === Infinity ? Infinity : next + v.cashOver);
    next = v.rta;
  }
  return { first, months };
}

export interface Balance { cleared: Cents; total: Cents }

export function balances(s: State, asOf = "9999-12-31"): Record<string, Balance> {
  const out: Record<string, Balance> = {};
  for (const a of s.accounts) out[a.id] = { cleared: 0, total: 0 };
  for (const t of s.txs) {
    if (t.date > asOf) continue;
    const a = out[t.accountId];
    if (a) { a.total += t.amount; if (t.cleared) a.cleared += t.amount; }
    const b = t.toAccountId && out[t.toAccountId];
    if (b) { b.total -= t.amount; if (t.toCleared) b.cleared -= t.amount; }
  }
  return out;
}
