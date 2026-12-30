import { balances, computeBudget, needsCategory } from "./engine/budget";
import { monthOf, nextDate, today } from "./engine/dates";
import { money } from "./engine/money";
import { normPayee } from "./engine/forecast";
import { billName, findPayment, isBill, nextDue, payPlan, redate } from "./engine/paycheck";
import type { Changes } from "./engine/targets";
import { CARD_GROUP, RTA, uid, type Account, type AccountType, type Cents, type Schedule, type State, type Tx } from "./engine/types";
import { addCard } from "./engine/ynab";
import { edit, getBudget } from "./store";

const put = (s: State, m: string, id: string, v: Cents) => {
  const a = (s.assigned[m] ??= {});
  if (v) a[id] = v;
  else delete a[id];
};

export const assign = (m: string, id: string, v: Cents) => edit((s) => put(s, m, id, v));
export const assignMany = (m: string, add: Changes, label: string) =>
  edit((s) => { for (const [id, v] of Object.entries(add)) put(s, m, id, (s.assigned[m]?.[id] ?? 0) + v); }, label);
export const moveMoney = (m: string, from: string | null, to: string | null, n: Cents) =>
  edit((s) => {
    if (from) put(s, m, from, (s.assigned[m]?.[from] ?? 0) - n);
    if (to) put(s, m, to, (s.assigned[m]?.[to] ?? 0) + n);
  }, "Money moved");

export const saveTx = (t: Tx) =>
  edit((s) => {
    const i = s.txs.findIndex((x) => x.id === t.id);
    const old = i >= 0 ? { ...s.txs[i] } : undefined;
    if (i >= 0) s.txs.splice(i, 1);
    if (old) uncover(s, old);
    if (i >= 0) s.txs.splice(i, 0, t);
    else s.txs.push(t);
    cover(s, t.id);
    if (t.bill) settle(s);
  }, "Transaction saved");
export const deleteTx = (id: string) => edit((s) => {
  const i = s.txs.findIndex((t) => t.id === id);
  if (i < 0) return;
  const old = { ...s.txs[i] };
  s.txs.splice(i, 1);
  uncover(s, old);
}, "Transaction deleted");

// ---- unexpected spending ----

const viewOf = (s: State, m: string) => { const now = monthOf(today()); return computeBudget(s, m > now ? m : now).months[m]; };
/** Unexpected spending has no plan behind it, so it is paid from money that has no job yet. */
function cover(s: State, id: string) {
  const t = s.txs.find((x) => x.id === id)!;
  delete t.covered;
  if (t.amount >= 0 || t.toAccountId || t.splits?.length || !s.cats.some((c) => c.id === t.catId && c.misc)) return;
  const m = monthOf(t.date), v = viewOf(s, m);
  const n = Math.min(v?.rta ?? 0, -(v?.cats[t.catId!]?.available ?? 0), -t.amount);
  if (n <= 0) return;
  put(s, m, t.catId!, (s.assigned[m]?.[t.catId!] ?? 0) + n);
  t.covered = n;
}
/** Gives that money back once the spending is gone, unless it has been moved since. */
function uncover(s: State, t: Tx) {
  if (!t.covered || !t.catId) return;
  const m = monthOf(t.date), n = Math.min(t.covered, viewOf(s, m)?.cats[t.catId]?.available ?? 0);
  if (n > 0) put(s, m, t.catId, (s.assigned[m]?.[t.catId] ?? 0) - n);
}
function miscBin(s: State) {
  let c = s.cats.find((c) => c.misc);
  if (!c) {
    c = { id: uid(), groupId: everydayGroup(s), name: "Unexpected", misc: true };
    s.cats.push(c);
  }
  delete c.hidden;
  return c.id;
}
const spend = (s: State, accountId: string, amount: Cents, payee: string, date: string) => {
  const id = uid();
  s.txs.push({ id, date, accountId, payee, amount: -amount, catId: miscBin(s), cleared: 0 });
  cover(s, id);
};
export const addSpend = (accountId: string, amount: Cents, what: string, date: string) =>
  edit((s) => spend(s, accountId, amount, what || "Unexpected spending", date), `${money(amount)} taken off ${getBudget()?.accounts.find((a) => a.id === accountId)?.name}`);

/** Makes an account show what the bank says. Missing money counts as unexpected spending. */
export function matchBank(accountId: string, bank: Cents) {
  const b = getBudget();
  if (!b) return;
  const now = today(), diff = bank - balances(b, now)[accountId].total;
  if (!diff) return;
  edit((s) => {
    if (diff < 0) spend(s, accountId, -diff, "Spending I didn’t write down", now);
    else s.txs.push({ id: uid(), date: now, accountId, payee: "Extra money in the bank", amount: diff, catId: RTA, cleared: 0 });
  }, "Balance matches your bank");
}

/** Files one transaction, and any others from the same payee still waiting for a category. */
export function categorize(id: string, catId: string) {
  const b = getBudget();
  const t = b?.txs.find((x) => x.id === id);
  if (!b || !t) return;
  const acct = new Map(b.accounts.map((a) => [a.id, a]));
  const k = normPayee(t.payee);
  const same = new Set(b.txs.filter((x) =>
    x.id === id || (k && normPayee(x.payee) === k && !x.toAccountId && !x.splits?.length && x.amount < 0 === t.amount < 0 && needsCategory(x, acct))).map((x) => x.id));
  edit((s) => { for (const x of s.txs) if (same.has(x.id)) x.catId = catId; },
    same.size > 1 ? `Filed ${same.size} transactions from ${t.payee}` : "Category saved");
}

export const toggleCleared = (id: string, accountId: string) =>
  edit((s) => {
    const t = s.txs.find((x) => x.id === id)!;
    if (t.toAccountId === accountId) { if (t.toCleared !== 2) t.toCleared = t.toCleared ? 0 : 1; }
    else if (t.cleared !== 2) t.cleared = t.cleared ? 0 : 1;
  });

export const saveSchedule = (x: Schedule) =>
  edit((s) => {
    const i = s.schedules.findIndex((y) => y.id === x.id);
    if (i >= 0) s.schedules[i] = x;
    else s.schedules.push(x);
  }, "Schedule saved");
export const deleteSchedule = (id: string) =>
  edit((s) => { s.schedules = s.schedules.filter((x) => x.id !== id); }, "Schedule deleted");

const advance = (s: State, x: Schedule) => {
  const n = nextDate(x.next, x.freq, x.day);
  if (n) x.next = n;
  else s.schedules = s.schedules.filter((y) => y.id !== x.id);
};
const everydayGroup = (s: State) => {
  let g = s.groups.find((g) => g.id !== CARD_GROUP && !/bill/i.test(g.name)) ?? s.groups.find((g) => g.id !== CARD_GROUP);
  if (!g) s.groups.push((g = { id: uid(), name: "Everyday" }));
  return g.id;
};
/** Side money arrives as income and goes straight into its own bin. */
function receive(s: State, x: Schedule) {
  const now = today();
  const date = x.next > now ? now : x.next;
  let bin = s.cats.find((c) => c.side);
  if (!bin) {
    bin = { id: uid(), groupId: everydayGroup(s), name: "Side money", side: true };
    s.cats.push(bin);
  }
  delete bin.hidden;
  s.txs.push({ id: uid(), date, accountId: x.accountId, payee: x.payee, amount: x.amount, catId: RTA, memo: "Side money", cleared: 0 });
  const m = monthOf(date);
  put(s, m, bin.id, (s.assigned[m]?.[bin.id] ?? 0) + x.amount);
  s.schedules = s.schedules.filter((y) => y.id !== x.id);
}
export const addSide = (payee: string, amount: Cents, date: string) =>
  edit((s) => {
    s.schedules.push({ id: uid(), payee, amount, next: date, freq: "once", day: Number(date.slice(8)), accountId: billAccount(s)!, catId: RTA, side: true });
  }, `${payee} added`);
export const setSide = (id: string, amount: Cents) => edit((s) => { s.schedules.find((x) => x.id === id)!.amount = amount; });

/** A bill that has been paid is covered from ready to assign, so the plan never asks for it again. */
function settle(s: State) {
  const m = monthOf(today()), v = computeBudget(s, m).months[m];
  let pot = v.rta;
  const paid = new Set(s.txs.filter((t) => t.bill && monthOf(t.date) === m).map((t) => t.catId));
  for (const c of s.cats) {
    const n = Math.min(pot, -(v.cats[c.id]?.available ?? 0));
    if (n <= 0 || !paid.has(c.id)) continue;
    put(s, m, c.id, (s.assigned[m]?.[c.id] ?? 0) + n);
    pot -= n;
  }
}

const link = (x: Schedule) => ({ id: x.id, due: x.next, ...(x.freq === "once" ? { once: true as const } : {}) });

/** Marks one due date paid. Uses the payment if it is already in Activity, and records it if not. */
export function payBill(id: string) {
  const b = getBudget();
  const x = b?.schedules.find((y) => y.id === id);
  if (!b || !x) return;
  const now = today(), found = findPayment(b, x, now)?.id;
  edit((s) => {
    const y = s.schedules.find((y) => y.id === id)!;
    const t = s.txs.find((t) => t.id === found);
    if (t) { t.bill = { ...link(y), found: true }; t.catId = y.catId; }
    else s.txs.push({ id: uid(), date: y.next > now ? now : y.next, accountId: y.accountId, payee: y.payee, amount: y.amount, catId: y.catId, cleared: 0, bill: link(y) });
    advance(s, y);
    settle(s);
  }, `${billName(b, x)} marked paid${found ? ", using the payment already in Activity" : ""}`);
}
/** Takes a payment back: the bill is due again on the date it was. */
export const unpayBill = (txId: string) =>
  edit((s) => {
    const t = s.txs.find((t) => t.id === txId);
    if (!t?.bill) return;
    const { id, due, once, found } = t.bill;
    const x = s.schedules.find((y) => y.id === id);
    if (x) x.next = due;
    else if (once) s.schedules.push({ id, payee: t.payee, next: due, freq: "once", day: Number(due.slice(8)), accountId: t.accountId, catId: t.catId, amount: t.amount });
    if (found) delete t.bill;
    else s.txs = s.txs.filter((y) => y.id !== txId);
  }, "Marked not paid");

/** Records scheduled items that have come due, including any that were missed. */
export const enterDue = (ids: string[]) =>
  edit((s) => {
    const now = today();
    for (const id of ids) {
      let first = true;
      for (let x = s.schedules.find((y) => y.id === id); x && (first || x.next <= now); x = s.schedules.find((y) => y.id === id)) {
        if (x.side) { receive(s, x); break; }
        s.txs.push({
          id: uid(), date: x.next > now ? now : x.next, accountId: x.accountId, payee: x.payee, amount: x.amount, catId: x.catId, cleared: 0,
          ...(x.toAccountId ? { toAccountId: x.toAccountId, toCleared: 0 as const } : {}),
          ...(isBill(s, x) ? { bill: link(x) } : {}),
        });
        advance(s, x);
        first = false;
      }
    }
    settle(s);
  }, ids.length > 1 ? "Entered the due items" : "Entered");
export const skipDue = (id: string) =>
  edit((s) => { const x = s.schedules.find((y) => y.id === id); if (x) advance(s, x); }, "Skipped once");

export const billAccount = (s: State) => {
  const open = s.accounts.filter((a) => !a.closed && a.type !== "tracking");
  return (open.find((a) => a.type === "checking") ?? open.find((a) => a.type !== "credit") ?? open[0])?.id;
};
/** Bills and pay outlive the account they were set up on: they move to one that is still open. */
export const rehome = (s: State) => {
  const to = billAccount(s);
  if (!to) return;
  for (const x of s.schedules) if (!x.toAccountId && !s.accounts.some((a) => a.id === x.accountId && !a.closed)) x.accountId = to;
};
export const canSchedule = (s: State) => !!billAccount(s);

export type Pay = Pick<Schedule, "amount" | "freq" | "next" | "day"> & { monthly: Cents };
export const putPay = (s: State, id: string | undefined, p: Pay) => {
  const x = s.schedules.find((y) => y.id === id);
  if (x) Object.assign(x, p);
  else s.schedules.push({ id: uid(), payee: "Paycheck", accountId: billAccount(s)!, catId: RTA, ...p });
};
export const setPay = (id: string | undefined, p: Pay) => edit((s) => putPay(s, id, p), "Paycheck saved");

/**
 * What an envelope costs, however it was entered. With a due day it is a bill; without one it is a
 * monthly target. The plan and the paychecks both read this, so it is only ever entered once.
 */
export function putCost(s: State, id: string | undefined, catId: string, amount: Cents, day: number) {
  const c = s.cats.find((c) => c.id === catId)!;
  const x = s.schedules.find((y) => y.id === id);
  if (!amount || !day) {
    s.schedules = s.schedules.filter((y) => y.id !== id);
    if (amount) c.target = { kind: c.target?.kind === "refill" ? "refill" : "monthly", amount };
    else if (!x) delete c.target;
    return;
  }
  delete c.target;
  if (x) {
    x.amount = -amount;
    if (x.day !== day) { x.next = redate(x, today(), day); x.day = day; }
  } else s.schedules.push({ id: uid(), payee: c.name, next: nextDue(today(), day), freq: "monthly", day, accountId: billAccount(s)!, catId, amount: -amount });
}
export const setBill = (id: string | undefined, catId: string, amount: Cents, day: number) =>
  edit((s) => putCost(s, id, catId, amount, day), amount ? undefined : id ? "Bill removed" : "Cost removed");

export const addBill = (name: string, amount: Cents, day: number) =>
  edit((s) => {
    let g = s.groups.find((g) => /bill/i.test(g.name)) ?? s.groups.find((g) => g.id !== CARD_GROUP);
    if (!g) s.groups.push((g = { id: uid(), name: "Bills" }));
    const catId = uid();
    s.cats.push({ id: catId, groupId: g.id, name });
    s.schedules.push({ id: uid(), payee: name, next: nextDue(today(), day), freq: "monthly", day, accountId: billAccount(s)!, catId, amount: -amount });
  }, `${name} added`);

const takeBack = (s: State, m: string, cut: Changes) => {
  for (const [id, n] of Object.entries(cut)) put(s, m, id, (s.assigned[m]?.[id] ?? 0) - n);
};
/** Removes money from bill envelopes that was assigned but never there. */
export const fixEnvelopes = () =>
  edit((s) => { const p = payPlan(s, today()); if (p) takeBack(s, monthOf(today()), p.unbacked); }, "Envelopes match your cash");

/** Payday: records the income (unless it already is) and puts this paycheck's share into each envelope. */
export const getPaid = (record: boolean) =>
  edit((s) => {
    const now = today();
    const plan = payPlan(s, now);
    const check = plan?.checks[0];
    if (!plan || !check) return;
    const x = s.schedules.find((y) => y.id === plan.pay.id)!;
    if (record) s.txs.push({
      id: uid(), date: x.next > now ? now : x.next, accountId: x.accountId, payee: x.payee, amount: x.amount, catId: x.catId, cleared: 0,
    });
    const m = monthOf(now);
    takeBack(s, m, plan.unbacked);
    for (const i of check.items) {
      const to = i.goal ? monthOf(i.due) : m; // a target belongs to its own month
      put(s, to, i.bill.catId!, (s.assigned[to]?.[i.bill.catId!] ?? 0) + i.amount);
    }
    advance(s, x);
    settle(s);
  }, "Paycheck shared out");

export function addAccount(s: State, name: string, type: AccountType, balance: Cents, date = today()): string {
  const id = uid();
  s.accounts.push({ id, name, type });
  if (type === "credit") addCard(s, id, name);
  rehome(s);
  if (balance) s.txs.push({ id: uid(), date, accountId: id, payee: "Opening balance", amount: balance, catId: null, cleared: 1, opening: true });
  return id;
}

export const renameAccount = (id: string, name: string) =>
  edit((s) => {
    s.accounts.find((a) => a.id === id)!.name = name;
    const c = s.cats.find((c) => c.cardId === id);
    if (c) c.name = name;
  });

export const deleteAccount = (a: Account) =>
  edit((s) => {
    // The other side of a transfer keeps its balance, as an ordinary transaction.
    for (const t of s.txs) {
      if (!t.toAccountId || (t.accountId !== a.id && t.toAccountId !== a.id)) continue;
      if (t.accountId === a.id) { t.accountId = t.toAccountId; t.amount = -t.amount; t.cleared = t.toCleared ?? 0; }
      t.payee = `Transfer (${a.name})`;
      delete t.toAccountId; delete t.toCleared;
    }
    s.txs = s.txs.filter((t) => t.accountId !== a.id);
    s.schedules = s.schedules.filter((x) => !x.toAccountId || (x.accountId !== a.id && x.toAccountId !== a.id));
    const c = s.cats.find((c) => c.cardId === a.id);
    if (c) { for (const m of Object.values(s.assigned)) delete m[c.id]; s.cats = s.cats.filter((x) => x !== c); }
    if (!s.cats.some((x) => x.groupId === CARD_GROUP)) s.groups = s.groups.filter((g) => g.id !== CARD_GROUP);
    s.accounts = s.accounts.filter((x) => x.id !== a.id);
    rehome(s);
  }, `${a.name} deleted`);

/** Locks everything cleared, adding an adjustment when the bank disagrees. */
export function reconcile(accountId: string, bank: Cents) {
  const b = getBudget()!;
  const a = b.accounts.find((x) => x.id === accountId)!;
  const diff = bank - balances(b)[accountId].cleared;
  edit((s) => {
    if (diff) s.txs.push({
      id: uid(), date: today(), accountId, payee: "Reconciliation adjustment", amount: diff, catId: a.type === "tracking" ? null : "rta", cleared: 2,
    });
    for (const t of s.txs) {
      if (t.accountId === accountId && t.cleared) t.cleared = 2;
      if (t.toAccountId === accountId && t.toCleared) t.toCleared = 2;
    }
    s.accounts.find((x) => x.id === accountId)!.reconciledAt = today();
  }, diff ? "Reconciled with an adjustment" : "Reconciled");
}

/** Deletes an envelope, handing its history and money to another. */
export const mergeCategory = (id: string, into: string) =>
  edit((s) => {
    for (const t of s.txs) {
      if (t.catId === id) t.catId = into;
      for (const p of t.splits ?? []) if (p.catId === id) p.catId = into;
    }
    for (const x of s.schedules) if (x.catId === id) x.catId = into;
    for (const [m, a] of Object.entries(s.assigned)) if (a[id] !== undefined) { const v = a[id]; delete a[id]; put(s, m, into, (a[into] ?? 0) + v); }
    s.cats = s.cats.filter((c) => c.id !== id);
  }, "Category deleted");

/** Shifts an item past its neighbour among those that match. */
export function shift<T extends { id: string }>(list: T[], id: string, by: 1 | -1, same: (x: T) => boolean = () => true) {
  const i = list.findIndex((x) => x.id === id);
  let j = i + by;
  while (list[j] && !same(list[j])) j += by;
  if (list[j]) [list[i], list[j]] = [list[j], list[i]];
}

