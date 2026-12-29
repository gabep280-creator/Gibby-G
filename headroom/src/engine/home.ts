import { computeBudget } from "./budget";
import { daysBetween, monthOf } from "./dates";
import { payPlan, type PayPlan, type Short } from "./paycheck";
import type { Cents, State } from "./types";

export interface Safe {
  /** What can be spent before the next payday without missing a bill. Negative means short. */
  left: Cents;
  /** Not assigned to anything, after covering overspent envelopes. */
  free: Cents;
  /** Bills due before the next payday that no envelope covers yet. */
  owed: Short[];
  /** The next payday, if there is a paycheck. */
  until: string | null;
  /** Per day until then, today included. */
  daily: Cents;
  plan: PayPlan | null;
}

/** "Can I spend this?" in one number. Only money that is here counts: no paycheck or side money to come. */
export function safeToSpend(s: State, today: string): Safe {
  const now = computeBudget(s, monthOf(today)).months[monthOf(today)];
  const free = Math.max(0, now.rta - now.cashOver);
  const plan = payPlan(s, today);
  const until = plan?.checks[0]?.date ?? null;
  // A payday that has come but is not entered yet still ends the wait.
  const owed = (plan?.shorts ?? []).filter((x) => until !== null && x.due < until);
  const left = free - owed.reduce((x, y) => x + y.amount, 0);
  const days = until ? Math.max(1, daysBetween(today, until)) : 1;
  return { left, free, owed, until: until && until < today ? today : until, daily: Math.max(0, Math.floor(left / days / 100) * 100), plan };
}
