import { computeBudget } from "./budget";
import { addDays, dayInMonth, addMonths, monthOf, monthsBetween, nextDate } from "./dates";
import { billsOf, needed } from "./targets";
import { normPayee } from "./forecast";
import { RTA, type Cents, type Freq, type Schedule, type State, type Tx } from "./types";

const PER_YEAR: Record<Freq, number> = { once: 0, weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12, quarterly: 4, yearly: 1 };

/** Paychecks do not line up with months, so a year of income is spread over a year of paydays. */
export const perCheck = (monthly: Cents, freq: Freq): Cents => Math.round((monthly * 12) / PER_YEAR[freq]);
export const perMonth = (x: { amount: Cents; freq: Freq }): Cents => Math.round((x.amount * PER_YEAR[x.freq]) / 12);

/** The scheduled income the plan is built around. */
export const paySchedule = (s: State): Schedule | undefined =>
  s.schedules.find((x) => x.monthly !== undefined) ??
  s.schedules.filter((x) => x.catId === RTA && x.amount > 0 && x.freq !== "once").sort((a, b) => b.amount - a.amount)[0];

export const isBill = (s: State, x: Schedule) =>
  x.amount < 0 && !!x.catId && x.catId !== RTA && s.cats.some((c) => c.id === x.catId);

/** Bills go by their envelope's name, unless several share one envelope. */
export const billName = (s: State, bill: Schedule) =>
  s.schedules.some((x) => x.id !== bill.id && x.catId === bill.catId && isBill(s, x)) ? bill.payee
    : s.cats.find((c) => c.id === bill.catId)?.name ?? bill.payee;

/** The next due date after a bill's day is changed. One already paid for this month stays paid. */
export const redate = (x: Schedule, today: string, day: number) => {
  const paid = x.next > nextDue(today, x.day);
  const same = dayInMonth(monthOf(x.next), day);
  return paid && same >= today ? same : nextDue(today, day);
};

/** The next time a day of the month comes round, today included. */
export const nextDue = (today: string, day: number) => {
  const d = dayInMonth(monthOf(today), day);
  return d >= today ? d : dayInMonth(addMonths(monthOf(today), 1), day);
};

/** A payment already entered that looks like this bill: same amount, same envelope or payee, close to now. */
export const findPayment = (s: State, x: Schedule, today: string) => {
  const near = x.freq === "weekly" ? 3 : x.freq === "biweekly" ? 6 : 10;
  const from = addDays(x.next < today ? x.next : today, -near);
  const names = [normPayee(x.payee), normPayee(billName(s, x))].filter(Boolean);
  return s.txs.filter((t) => !t.bill && !t.toAccountId && !t.opening && !t.splits?.length && t.amount === x.amount && t.date >= from && t.date <= today
    && (t.catId === x.catId || (!t.catId && names.includes(normPayee(t.payee))))).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
};
/** Payments for a due date in the last month. Only a bill's latest payment can be taken back. */
export const paidBills = (s: State, today: string): { tx: Tx; latest: boolean }[] => {
  const all = s.txs.filter((t) => t.bill);
  return all.filter((t) => t.date > addDays(today, -21))
    .map((tx) => ({ tx, latest: !all.some((t) => t.bill!.id === tx.bill!.id && t.bill!.due > tx.bill!.due) }))
    .sort((a, b) => (a.tx.date < b.tx.date ? 1 : a.tx.date > b.tx.date ? -1 : 0));
};

export interface BillState {
  id: string; catId: string; name: string; due: string; amount: Cents;
  /** The payment, when it is paid. */
  tx?: Tx;
  /** Whether a tap can change it: only the next due date can be paid, and only the last payment taken back. */
  can: boolean;
}
/**
 * Every bill as it stands in one month, paid or not, by due date. This month also shows bills whose
 * next due date is still to come, so the whole list is in view near the end of a month.
 */
export function billStates(s: State, month: string, today: string): BillState[] {
  const now = monthOf(today), out: BillState[] = [];
  const paid = s.txs.filter((t) => t.bill).sort((a, b) => (a.bill!.due < b.bill!.due ? 1 : -1));
  const settled = (t: Tx, name: string, can: boolean): BillState => ({ id: t.bill!.id, catId: t.catId ?? "", name, due: t.bill!.due, amount: -t.amount, tx: t, can });
  const bills = s.schedules.filter((x) => isBill(s, x));
  for (const x of bills) {
    const mine = paid.filter((t) => t.bill!.id === x.id), at = monthOf(x.next), name = billName(s, x);
    const open = (due: string, can: boolean) => out.push({ id: x.id, catId: x.catId!, name, due, amount: -x.amount, can });
    const done = mine.find((t) => monthOf(t.bill!.due) === month) ?? (month === now && mine[0]?.bill!.due > today ? mine[0] : undefined);
    if (at === month || (month === now && at < now)) open(x.next, true);
    else if (done) out.push(settled(done, name, done === mine[0]));
    else if (month === now) open(x.next, true);
    else if (month > now) {
      let d: string | null = x.next;
      while (d && monthOf(d) < month) d = nextDate(d, x.freq, x.day);
      if (d && monthOf(d) === month) open(d, false);
    }
  }
  // One-off bills leave the schedule once paid.
  for (const t of paid)
    if (monthOf(t.bill!.due) === month && !bills.some((x) => x.id === t.bill!.id))
      out.push(settled(t, s.cats.find((c) => c.id === t.catId)?.name ?? t.payee, !!t.bill!.once));
  return out.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

export interface Week { from: string; to: string }
/** The weeks (or fortnights) between paydays: what is left of the current one, then each to come. */
export function payWeeks(pay: Schedule, today: string, count: number): Week[] {
  const out: Week[] = [];
  if (pay.next > today) out.push({ from: today, to: addDays(pay.next, -1) });
  for (let d: string | null = pay.next; d && out.length < count; ) {
    const after: string | null = nextDate(d, pay.freq, pay.day);
    if (!after) break;
    if (after > today) out.push({ from: d, to: addDays(after, -1) });
    d = after;
  }
  return out;
}
export const sideIn = (s: State, w: Week) => s.schedules.filter((x) => x.side && x.next >= w.from && x.next <= w.to);

export interface Item { bill: Schedule; due: string; amount: Cents; /** Nothing more is needed for this due date. */ done: boolean; /** From a target on the plan, not a bill. */ goal?: true }
export interface Check { date: string; amount: Cents; total: Cents; left: Cents; items: Item[] }
export interface Short { bill: Schedule; due: string; amount: Cents }
export interface PayPlan {
  pay: Schedule; checks: Check[]; shorts: Short[];
  /** Money already in envelopes, by the bill it will pay. */
  saved: Item[];
  /** Assigned to an envelope but not backed by cash, so not counted as saved. */
  unbacked: Record<string, Cents>;
}

/**
 * What to take from each paycheck, and for which bills. Targets on the plan come after the bills,
 * out of the paychecks in their own month.
 *
 * Each bill is split evenly over the paydays between its last due date and its next one, after counting
 * what its envelope already holds. Bills are placed in due order. When a paycheck is full, the rest moves
 * to the other paydays before the due date, so a bill is only short if no arrangement could pay it.
 */
export function payPlan(s: State, today: string): PayPlan | null {
  const pay = paySchedule(s);
  if (!pay) return null;
  const end = addDays(today, 400);
  const checks: Check[] = [];
  for (let d: string | null = pay.next; d && d <= end; d = nextDate(d, pay.freq, pay.day))
    checks.push({ date: d, amount: pay.amount, total: 0, left: pay.amount, items: [] });

  const due: { bill: Schedule; due: string; after: string }[] = [];
  for (const bill of s.schedules) {
    if (!isBill(s, bill)) continue;
    let after = "";
    for (let d: string | null = bill.next; d && d <= end; d = nextDate(d, bill.freq, bill.day)) {
      due.push({ bill, due: d, after });
      after = d;
    }
  }
  due.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.bill.amount - b.bill.amount));

  const month = monthOf(today);
  const now = computeBudget(s, month).months[month];
  const saved = new Map(s.cats.map((c) => [c.id, Math.max(0, now.cats[c.id]?.available ?? 0)]));
  // Assigning more than you have does not make it real. The bills due last give up the difference.
  const unbacked: Record<string, Cents> = {};
  let missing = Math.max(0, now.cashOver - now.rta);
  for (const id of [...new Set(due.map((d) => d.bill.catId!))].reverse()) {
    const cut = Math.min(missing, saved.get(id) ?? 0);
    if (!cut) continue;
    unbacked[id] = cut;
    saved.set(id, saved.get(id)! - cut);
    missing -= cut;
  }
  const shorts: Short[] = [], held: Item[] = [];

  for (const { bill, due: date, after } of due) {
    const have = Math.min(saved.get(bill.catId!) ?? 0, -bill.amount);
    saved.set(bill.catId!, (saved.get(bill.catId!) ?? 0) - have);
    let need = -bill.amount - have;
    if (have) held.push({ bill, due: date, amount: have, done: !need });
    if (!need) continue;
    // A bill that is overdue, or a payday not entered yet, both count as today.
    const last = date < today ? today : date;
    const inTime = checks.filter((c) => (c.date < today ? today : c.date) <= last);
    const take = new Map<Check, Cents>();
    const spread = (list: Check[]) => {
      let open = list.filter((c) => c.left > 0);
      while (need > 0 && open.length) {
        const share = Math.floor(need / open.length), extra = need % open.length;
        open.forEach((c, i) => {
          const n = Math.min(c.left, share + (i < extra ? 1 : 0));
          c.left -= n; need -= n;
          take.set(c, (take.get(c) ?? 0) + n);
        });
        open = open.filter((c) => c.left > 0);
      }
    };
    spread(inTime.filter((c) => c.date > after));
    // Still not enough: save ahead, from the closest earlier paydays first.
    for (const c of inTime.filter((c) => c.date <= after).reverse()) spread([c]);
    const used = [...take].filter(([, n]) => n > 0).sort(([a], [b]) => (a.date < b.date ? -1 : 1));
    used.forEach(([c, amount], i) => {
      c.total += amount;
      c.items.push({ bill, due: date, amount, done: !need && i === used.length - 1 });
    });
    if (need) shorts.push({ bill, due: date, amount: need });
  }
  for (const c of s.cats) {
    const t = c.target;
    if (!t || c.hidden || billsOf(s, c.id).length) continue;
    let want = needed(s, c, now), rest = t.amount - Math.max(0, now.cats[c.id]?.available ?? 0);
    for (let m = month; m <= monthOf(end); m = addMonths(m, 1)) {
      if (m !== month) {
        const left = t.kind === "by" && t.due ? monthsBetween(m, t.due) + 1 : 0;
        const full = t.kind !== "by" ? t.amount : left > 0 ? Math.ceil(Math.max(0, rest) / left) : 0;
        want = Math.max(0, full - (s.assigned[m]?.[c.id] ?? 0)); // some may be set aside already
        rest -= full;
      } else rest -= want;
      const due = dayInMonth(m, 31);
      const bill: Schedule = { id: "goal-" + c.id, payee: c.name, catId: c.id, amount: -want, next: due, freq: "monthly", day: 31, accountId: "" };
      let list = checks.filter((k) => monthOf(k.date < today ? today : k.date) === m && k.left > 0), need = want;
      const got = new Map<Check, Cents>();
      while (need > 0 && list.length) {
        const share = Math.floor(need / list.length), extra = need % list.length;
        list.forEach((k, i) => {
          const n = Math.min(k.left, share + (i < extra ? 1 : 0));
          k.left -= n; need -= n; got.set(k, (got.get(k) ?? 0) + n);
        });
        list = list.filter((k) => k.left > 0);
      }
      const used = [...got].filter(([, n]) => n > 0);
      used.forEach(([k, amount], i) => { k.total += amount; k.items.push({ bill, due, amount, done: !need && i === used.length - 1, goal: true }); });
    }
  }
  return { pay, checks, shorts, saved: held, unbacked };
}
