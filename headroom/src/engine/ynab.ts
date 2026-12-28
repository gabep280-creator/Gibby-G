import { parseDates } from "./csv";
import { monthOf } from "./dates";
import { toCents } from "./money";
import { CARD_GROUP, RTA, emptyState, uid, type AccountType, type State, type Tx } from "./types";

const col = (h: string[], ...names: string[]) => h.findIndex((x) => names.includes(x.toLowerCase()));
export const isYnabRegister = (rows: string[][]) =>
  col(rows[0] ?? [], "account") >= 0 && col(rows[0], "category group") >= 0 && col(rows[0], "outflow") >= 0;
export const isYnabPlan = (rows: string[][]) =>
  col(rows[0] ?? [], "month") >= 0 && col(rows[0], "category group") >= 0 && col(rows[0], "budgeted", "assigned") >= 0;

export const ynabAccounts = (rows: string[][]) => {
  const i = col(rows[0], "account");
  return [...new Set(rows.slice(1).map((r) => r[i]).filter(Boolean))];
};

export function guessType(name: string): AccountType {
  if (/visa|master|amex|american express|discover|credit|card/i.test(name)) return "credit";
  if (/saving|emergency|money market/i.test(name)) return "savings";
  if (/cash|wallet/i.test(name)) return "cash";
  if (/401|ira|invest|broker|mortgage|loan|house|car value|hsa|pension/i.test(name)) return "tracking";
  return "checking";
}

/** Rebuilds a budget from YNAB's register export and, if given, its plan export. */
export function fromYnab(register: string[][], plan: string[][] | null, types: Record<string, AccountType>, currency: string): State {
  const s = emptyState(currency);
  const accId = new Map<string, string>();
  const addAccount = (name: string) => {
    let id = accId.get(name);
    if (!id) {
      accId.set(name, (id = uid()));
      s.accounts.push({ id, name, type: types[name] ?? guessType(name) });
    }
    return id;
  };
  ynabAccounts(register).forEach(addAccount);
  for (const a of s.accounts) if (a.type === "credit") addCard(s, a.id, a.name);

  const groupId = new Map<string, string>(), catId = new Map<string, string>();
  const cat = (g: string, c: string): string | null => {
    if (!c) return null;
    if (/^inflow/i.test(g) || /ready to assign|to be budgeted/i.test(c)) return RTA;
    if (/^credit card payments$/i.test(g)) {
      const a = s.accounts.find((a) => a.name === c);
      return s.cats.find((x) => x.cardId && x.cardId === a?.id)?.id ?? null;
    }
    const k = g + "\u0000" + c;
    let id = catId.get(k);
    if (!id) {
      let gid = groupId.get(g);
      if (!gid) { groupId.set(g, (gid = uid())); s.groups.push({ id: gid, name: g || "Other" }); }
      catId.set(k, (id = uid()));
      s.cats.push({ id, groupId: gid, name: c, ...(/^hidden/i.test(g) ? { hidden: true } : {}) });
    }
    return id;
  };

  if (plan) {
    const h = plan[0], im = col(h, "month"), ig = col(h, "category group"), ic = col(h, "category"), ia = col(h, "budgeted", "assigned");
    for (const r of plan.slice(1)) {
      const month = planMonth(r[im]);
      const id = cat(r[ig], r[ic]);
      const n = toCents(r[ia] ?? "") ?? 0;
      if (month && id && id !== RTA && n) (s.assigned[month] ??= {})[id] = (s.assigned[month][id] ?? 0) + n;
    }
  }

  const h = register[0], body = register.slice(1);
  const i = {
    a: col(h, "account"), d: col(h, "date"), p: col(h, "payee"), g: col(h, "category group"), c: col(h, "category"),
    m: col(h, "memo"), o: col(h, "outflow"), n: col(h, "inflow"), x: col(h, "cleared"),
  };
  const dates = parseDates(body.map((r) => r[i.d] ?? ""));
  /** Transfers show up once per account; the second half is matched to the first. */
  const waiting = new Map<string, Tx[]>();
  body.forEach((r, n) => {
    const date = dates[n];
    if (!date || !r[i.a]) return;
    const accountId = addAccount(r[i.a]);
    const amount = (toCents(r[i.n] ?? "") ?? 0) - (toCents(r[i.o] ?? "") ?? 0);
    const cleared = /^reconciled/i.test(r[i.x] ?? "") ? 2 : /^cleared/i.test(r[i.x] ?? "") ? 1 : 0;
    const payee = r[i.p] ?? "";
    const other = payee.match(/^Transfer : (.+)$/)?.[1];
    const category = cat(r[i.g] ?? "", r[i.c] ?? "");
    if (other && accId.has(other)) {
      const to = accId.get(other)!;
      const mate = waiting.get([date, to, accountId, -amount].join())?.shift();
      if (mate) { mate.toCleared = cleared; mate.catId ??= category; return; }
      const t: Tx = { id: uid(), date, accountId, toAccountId: to, payee: "Transfer", amount, catId: category, cleared, toCleared: 0 };
      const k = [date, accountId, to, amount].join();
      waiting.set(k, [...(waiting.get(k) ?? []), t]);
      s.txs.push(t);
      return;
    }
    const opening = /^starting balance$/i.test(payee);
    s.txs.push({
      id: uid(), date, accountId, payee, amount, catId: opening ? null : category, cleared,
      ...(opening ? { opening } : {}), ...(r[i.m] ? { memo: r[i.m] } : {}),
    });
  });
  return s;
}

const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function planMonth(x = ""): string | null {
  const m = x.match(/^([a-z]{3})[a-z]* (\d{4})$/i);
  if (m && MON.includes(m[1].toLowerCase())) return `${m[2]}-${String(MON.indexOf(m[1].toLowerCase()) + 1).padStart(2, "0")}`;
  const d = parseDates([x])[0];
  return d && monthOf(d);
}

/** Gives a credit card its payment envelope. */
export function addCard(s: State, accountId: string, name: string) {
  if (!s.groups.some((g) => g.id === CARD_GROUP)) s.groups.unshift({ id: CARD_GROUP, name: "Card payments" });
  if (!s.cats.some((c) => c.cardId === accountId)) s.cats.push({ id: "pay-" + accountId, groupId: CARD_GROUP, name, cardId: accountId });
}
