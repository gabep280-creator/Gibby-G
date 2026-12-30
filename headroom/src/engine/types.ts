/** All money is integer cents. Dates are "YYYY-MM-DD", months "YYYY-MM", both local. */
export type Cents = number;
export type AccountType = "checking" | "savings" | "cash" | "credit" | "tracking";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  closed?: boolean;
  reconciledAt?: string;
}

export interface Group {
  id: string;
  name: string;
}

export type Target =
  /** Set aside this much every month, whatever is left over. */
  | { kind: "monthly"; amount: Cents }
  /** Top the envelope back up to this much each month. */
  | { kind: "refill"; amount: Cents }
  /** Have this much by a month (or some day); optionally repeats every N months. */
  | { kind: "by"; amount: Cents; due?: string; every?: number };

export interface Category {
  id: string;
  groupId: string;
  name: string;
  hidden?: boolean;
  target?: Target;
  /** Set on the payment envelope that belongs to a credit card. */
  cardId?: string;
  /** The bin that side money goes into when it arrives. */
  side?: true;
  /** Where unexpected spending goes. */
  misc?: true;
}

export interface Split {
  catId: string | null;
  amount: Cents;
}

/** 0 = pending, 1 = cleared, 2 = reconciled */
export type Cleared = 0 | 1 | 2;

export interface Tx {
  id: string;
  date: string;
  accountId: string;
  payee: string;
  /** Signed from accountId's point of view: negative is money out. */
  amount: Cents;
  catId: string | null;
  memo?: string;
  cleared: Cleared;
  splits?: Split[];
  /** Present on transfers. One record covers both sides. */
  toAccountId?: string;
  toCleared?: Cleared;
  /** Opening balance of an account. */
  opening?: boolean;
  /** The bill this paid, and the due date it settled. `found` when it was already here and only matched. */
  bill?: { id: string; due: string; once?: true; found?: true };
  /** Unexpected spending: how much was moved in from ready to assign to pay for it. */
  covered?: Cents;
}

export type Freq = "once" | "weekly" | "biweekly" | "semimonthly" | "monthly" | "quarterly" | "yearly";

export interface Schedule {
  id: string;
  next: string;
  freq: Freq;
  /** Day of month to aim for, so the 31st survives February. Twice a month: SEMI_FIRST or SEMI_MID. */
  day: number;
  accountId: string;
  toAccountId?: string;
  payee: string;
  catId: string | null;
  amount: Cents;
  /** On the paycheck: the monthly income it was worked out from. */
  monthly?: Cents;
  /** Expected side money for one week. Kept out of the paycheck plan. */
  side?: true;
}

export interface State {
  v: 1;
  currency: string;
  accounts: Account[];
  groups: Group[];
  cats: Category[];
  schedules: Schedule[];
  /** month -> category -> cents */
  assigned: Record<string, Record<string, Cents>>;
  txs: Tx[];
}

/** Category id meaning "income, ready to assign". */
export const RTA = "rta";
export const CARD_GROUP = "cards";

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const emptyState = (currency = "USD"): State => ({
  v: 1, currency, accounts: [], groups: [], cats: [], schedules: [], assigned: {}, txs: [],
});
