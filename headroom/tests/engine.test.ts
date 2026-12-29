import { describe, expect, it } from "vitest";
import { balances, computeBudget, isCash, legs } from "../src/engine/budget";
import { draftsFrom, guessMapping, parseCsv, parseDates, toCsv } from "../src/engine/csv";
import { addMonths, dayInMonth, nextDate } from "../src/engine/dates";
import { everydaySpend, findRecurring, forecast } from "../src/engine/forecast";
import { evalAmount, toCents } from "../src/engine/money";
import { parseQuick } from "../src/engine/parse";
import { nextDue, payPlan, billStates, findPayment, paidBills, payWeeks, perCheck, redate, sideIn } from "../src/engine/paycheck";
import { ageOfMoney, flow, netWorth } from "../src/engine/reports";
import { sampleBudget } from "../src/engine/sample";
import { canon, fromShards, toShards } from "../src/engine/shards";
import { needed, planFunding } from "../src/engine/targets";
import { RTA, emptyState, type State, type Tx } from "../src/engine/types";
import { addCard, fromYnab } from "../src/engine/ynab";

let n = 0;
const tx = (t: Partial<Tx>): Tx => ({ id: "t" + n++, date: "2026-01-10", accountId: "chk", payee: "", amount: 0, catId: null, cleared: 1, ...t });
function base(): State {
  const s = emptyState();
  s.accounts = [
    { id: "chk", name: "Checking", type: "checking" }, { id: "sav", name: "Savings", type: "savings" },
    { id: "visa", name: "Visa", type: "credit" }, { id: "amex", name: "Amex", type: "credit" },
    { id: "inv", name: "Investments", type: "tracking" },
  ];
  addCard(s, "visa", "Visa"); addCard(s, "amex", "Amex");
  s.groups.push({ id: "g", name: "G" });
  s.cats.push({ id: "food", groupId: "g", name: "Groceries" }, { id: "fun", groupId: "g", name: "Fun" });
  return s;
}
const at = (s: State, m = "2026-01") => computeBudget(s, m).months[m];

describe("envelopes", () => {
  it("assigns income and carries leftovers forward", () => {
    const s = base();
    s.txs = [tx({ amount: 100000, catId: RTA }), tx({ amount: -3000, catId: "food" })];
    s.assigned = { "2026-01": { food: 5000 } };
    expect(at(s).rta).toBe(95000);
    expect(at(s, "2026-02").cats.food.available).toBe(2000);
    expect(at(s, "2026-02").rta).toBe(95000);
  });
  it("takes cash overspending out of next month, not this one", () => {
    const s = base();
    s.txs = [tx({ amount: 100000, catId: RTA }), tx({ amount: -3000, catId: "food" })];
    expect(at(s).rta).toBe(100000);
    expect(at(s).cats.food.cashOver).toBe(3000);
    expect(at(s, "2026-02").rta).toBe(97000);
    expect(at(s, "2026-02").cats.food.available).toBe(0);
  });
  it("moves covered card spending to the payment envelope and leaves the rest as debt", () => {
    const s = base();
    s.txs = [tx({ amount: 100000, catId: RTA }), tx({ amount: -8000, accountId: "visa", catId: "food" })];
    s.assigned = { "2026-01": { food: 5000 } };
    expect(at(s).cats["pay-visa"].available).toBe(5000);
    expect(at(s).cats.food).toMatchObject({ available: -3000, creditOver: 3000, cashOver: 0 });
    expect(at(s, "2026-02").rta).toBe(95000);
    s.txs.push(tx({ amount: -5000, toAccountId: "visa" }));
    expect(at(s).cats["pay-visa"].available).toBe(0);
  });
  it("gives card refunds back to the envelope", () => {
    const s = base();
    s.txs = [tx({ amount: -4000, accountId: "visa", catId: "food" }), tx({ amount: 1000, accountId: "visa", catId: "food" })];
    s.assigned = { "2026-01": { food: 4000 } };
    expect(at(s).cats.food.available).toBe(1000);
    expect(at(s).cats["pay-visa"].available).toBe(3000);
  });
  it("counts money assigned next month as already used", () => {
    const s = base();
    s.txs = [tx({ amount: 10000, catId: RTA })];
    s.assigned = { "2026-02": { food: 7000 } };
    expect(at(s).rta).toBe(3000);
    // ...but not when next month's own income pays for it
    s.txs.push(tx({ amount: 7000, catId: RTA, date: "2026-02-01" }));
    expect(at(s).rta).toBe(10000);
  });
  it("treats an off-budget transfer as spending and an internal one as neither", () => {
    const s = base();
    s.txs = [
      tx({ amount: 10000, catId: RTA }), tx({ amount: -4000, toAccountId: "sav" }),
      tx({ amount: -1000, toAccountId: "inv", catId: "fun" }),
    ];
    expect(at(s).cats.fun.activity).toBe(-1000);
    expect(at(s).rta).toBe(10000);
  });

  it("always accounts for every cent of cash (random budgets)", () => {
    let seed = 42;
    const r = (k: number) => (seed = (seed * 48271) % 2147483647) % k;
    for (let run = 0; run < 300; run++) {
      const s = base();
      const ids = s.accounts.map((a) => a.id);
      const cats = [RTA, "food", "fun", null];
      for (let i = 0; i < 40; i++) {
        const accountId = ids[r(5)], date = `2026-0${1 + r(4)}-1${r(10)}`;
        const amount = r(20000) - 12000;
        const kind = r(10);
        if (kind < 3) {
          const toAccountId = ids[r(5)];
          if (toAccountId !== accountId) s.txs.push(tx({ date, accountId, toAccountId, amount, catId: cats[r(4)] }));
        } else if (kind === 3) s.txs.push(tx({ date, accountId, amount, splits: [{ catId: "food", amount: 700 }, { catId: cats[r(4)], amount: amount - 700 }] }));
        else s.txs.push(tx({ date, accountId, amount, catId: cats[r(4)], opening: kind === 4 }));
      }
      for (let i = 0; i < 12; i++) {
        const m = `2026-0${1 + r(4)}`;
        (s.assigned[m] ??= {})[["food", "fun", "pay-visa", "pay-amex"][r(4)]] = r(15000) - 3000;
      }
      const b = computeBudget(s, "2026-05");
      let loose = 0;
      for (let m = b.first; m <= "2026-05"; m = addMonths(m, 1)) {
        const v = b.months[m];
        loose += v.uncategorized;
        const bal = balances(s, m + "-31");
        const cash = s.accounts.filter(isCash).reduce((x, a) => x + bal[a.id].total, 0);
        const env = Object.values(v.cats).reduce((x, c) => x + c.available + c.creditOver, 0);
        expect(v.base + env + loose).toBe(cash);
        expect(v.rta).toBeLessThanOrEqual(v.base);
      }
    }
  });
});

describe("targets", () => {
  it("spreads a dated goal over the months left, and starts again after it repeats", () => {
    const s = base();
    const c = s.cats.find((c) => c.id === "fun")!;
    c.target = { kind: "by", amount: 60000, due: "2026-06", every: 6 };
    expect(needed(s, c, at(s))).toBe(10000);
    s.assigned = { "2026-01": { fun: 10000 } };
    expect(needed(s, c, at(s))).toBe(0);
    expect(needed(s, c, at(s, "2026-02"))).toBe(10000);
    expect(needed(s, c, at(s, "2026-07"))).toBe(Math.ceil(50000 / 6));
  });
  it("covers overspending first and never assigns more than there is", () => {
    const s = base();
    s.cats.find((c) => c.id === "food")!.target = { kind: "monthly", amount: 9000 };
    s.txs = [tx({ amount: 10000, catId: RTA }), tx({ amount: -4000, catId: "fun" })];
    const p = planFunding(s, at(s));
    expect(p).toEqual({ add: { fun: 4000, food: 6000 }, total: 10000, short: 3000 });
  });
  it("does not fund a card payment twice", () => {
    const s = base();
    s.txs = [tx({ amount: 50000, catId: RTA }), tx({ accountId: "visa", amount: -8000, catId: "fun" }), tx({ amount: -8000, toAccountId: "visa" })];
    expect(planFunding(s, at(s)).add).toEqual({ fun: 8000 });
  });
});

describe("dates", () => {
  it("keeps month-end schedules at month end", () => {
    expect(nextDate("2026-01-31", "monthly", 31)).toBe("2026-02-28");
    expect(nextDate("2026-02-28", "monthly", 31)).toBe("2026-03-31");
    expect(dayInMonth("2028-02", 30)).toBe("2028-02-29");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });
});

describe("forecast", () => {
  const s = base();
  s.txs = [tx({ amount: 100000, catId: RTA, date: "2026-01-01" }), tx({ accountId: "visa", amount: -50000, opening: true, date: "2026-01-01" })];
  it("finds the low point before payday", () => {
    s.schedules = [
      { id: "a", payee: "Rent", next: "2026-01-15", freq: "monthly", day: 15, accountId: "chk", catId: "fun", amount: -90000 },
      { id: "b", payee: "Pay", next: "2026-01-20", freq: "monthly", day: 20, accountId: "chk", catId: RTA, amount: 50000 },
    ];
    const f = forecast(s, "2026-01-10", 15);
    expect(f.low).toMatchObject({ date: "2026-01-15", value: 10000 });
    expect(f.points.at(-1)!.value).toBe(60000);
    expect(forecast(s, "2026-01-10", 15, { extra: { amount: 12000, date: "2026-01-12" } }).low.value).toBe(-2000);
  });
  it("does not count a new card purchase twice, but does count paying old debt", () => {
    s.schedules = [
      { id: "a", payee: "Phone", next: "2026-01-12", freq: "once", day: 12, accountId: "visa", catId: "fun", amount: -10000 },
      { id: "b", payee: "Pay card", next: "2026-01-14", freq: "once", day: 14, accountId: "chk", toAccountId: "visa", catId: null, amount: -30000 },
    ];
    const f = forecast(s, "2026-01-10", 10);
    expect(f.points[2].value).toBe(90000);
    expect(f.points.at(-1)!.value).toBe(70000);
  });
  it("leaves savings out unless asked", () => {
    const q = base();
    q.txs = [tx({ amount: 5000, catId: RTA }), tx({ amount: 9000, accountId: "sav", catId: RTA })];
    expect([forecast(q, "2026-01-10", 5).start, forecast(q, "2026-01-10", 5, { savings: true }).start]).toEqual([5000, 14000]);
  });
  it("spots subscriptions and price rises", () => {
    const q = base();
    q.txs = ["2026-01-06", "2026-02-06", "2026-03-06"].map((date, i) => tx({ date, payee: "Streamly #88" + i, amount: i === 2 ? -1899 : -1599, catId: "fun" }));
    expect(findRecurring(q, "2026-03-10")).toMatchObject([{ freq: "monthly", next: "2026-04-06", amount: -1899, was: -1599 }]);
    expect(findRecurring(q, "2026-05-10")).toEqual([]);
  });
});

describe("paychecks", () => {
  const bill = (catId: string, amount: number, next: string, freq: "monthly" | "weekly" | "yearly" = "monthly") =>
    ({ id: "b" + n++, payee: catId, next, freq, day: Number(next.slice(8)), accountId: "chk", catId, amount: -amount });
  const pay = (amount: number, next: string) => ({ id: "pay", payee: "Pay", next, freq: "weekly" as const, day: 1, accountId: "chk", catId: RTA, amount });
  const show = (s: State, day: string, k: number) => payPlan(s, day)!.checks.slice(0, k).map((c) => c.items.map((i) => [i.bill.catId, i.amount]));

  it("turns monthly income into a weekly paycheck", () => {
    expect(perCheck(433333, "weekly")).toBe(100000);
    expect(nextDue("2026-01-10", 9)).toBe("2026-02-09");
    expect(nextDue("2026-01-10", 10)).toBe("2026-01-10");
    expect(nextDue("2026-02-10", 31)).toBe("2026-02-28");
  });
  it("splits each bill over the paydays before it is due, then starts on the next month", () => {
    const s = base();
    s.schedules = [pay(100000, "2026-01-02"), bill("food", 90000, "2026-01-20"), bill("fun", 20000, "2026-01-10")];
    expect(show(s, "2026-01-01", 4)).toEqual([
      [["fun", 10000], ["food", 30000]], [["fun", 10000], ["food", 30000]], [["food", 30000], ["fun", 5000]], [["fun", 5000], ["food", 18000]],
    ]);
  });
  it("counts what the envelope already holds", () => {
    const s = base();
    s.txs = [tx({ amount: 90000, catId: RTA, date: "2026-01-01" })];
    s.assigned = { "2026-01": { food: 60000 } };
    s.schedules = [pay(100000, "2026-01-02"), bill("food", 90000, "2026-01-20")];
    expect(show(s, "2026-01-01", 1)).toEqual([[["food", 10000]]]);
  });
  it("does not count money that was assigned but is not there", () => {
    const s = base();
    s.txs = [tx({ amount: 21000, catId: RTA, date: "2025-12-27" })];
    s.assigned = { "2025-12": { fun: 18000, food: 47000 } };
    s.schedules = [pay(69231, "2025-12-28"), bill("fun", 18000, "2026-01-01"), bill("food", 47000, "2026-01-25")];
    const p = payPlan(s, "2025-12-28")!;
    expect(p.unbacked).toEqual({ food: 44000 });
    expect(p.saved.slice(0, 2).map((i) => [i.bill.catId, i.amount, i.done])).toEqual([["fun", 18000, true], ["food", 3000, false]]);
    // $440 left, over the five paydays from Dec 28 to Jan 25
    expect(p.checks.slice(0, 5).map((c) => c.items.find((i) => i.due === "2026-01-25")?.amount)).toEqual([8800, 8800, 8800, 8800, 8800]);
  });
  it("keeps side money out of the paycheck and the bills", () => {
    const s = base();
    s.schedules = [pay(69231, "2026-01-05"), bill("food", 47000, "2026-01-25")];
    const before = payPlan(s, "2026-01-01");
    s.schedules.push({ id: "v", payee: "Vinted", next: "2026-01-11", freq: "once", day: 11, accountId: "chk", catId: RTA, amount: 900000, side: true });
    expect(payPlan(s, "2026-01-01")).toEqual(before);
    const w = payWeeks(s.schedules[0], "2026-01-01", 3);
    expect(w).toEqual([{ from: "2026-01-01", to: "2026-01-04" }, { from: "2026-01-05", to: "2026-01-11" }, { from: "2026-01-12", to: "2026-01-18" }]);
    expect(w.map((x) => sideIn(s, x).length)).toEqual([0, 1, 0]);
    expect(payWeeks(s.schedules[0], "2026-01-05", 1)).toEqual([{ from: "2026-01-05", to: "2026-01-11" }]);
  });
  it("finds a payment that is already entered, but not last month's or another bill's", () => {
    const s = base();
    const b = bill("food", 4500, "2026-01-12");
    s.schedules = [b];
    s.txs = [tx({ id: "old", amount: -4500, catId: "food", date: "2025-12-12" }), tx({ id: "other", amount: -4500, catId: "fun", date: "2026-01-11" }), tx({ id: "part", amount: -4400, catId: "food", date: "2026-01-11" })];
    expect(findPayment(s, b, "2026-01-12")).toBeUndefined();
    s.txs.push(tx({ id: "hit", amount: -4500, catId: "food", date: "2026-01-10" }));
    expect(findPayment(s, b, "2026-01-12")?.id).toBe("hit");
    s.txs[3].bill = { id: b.id, due: "2026-01-12" };
    expect(findPayment(s, b, "2026-01-12")).toBeUndefined();
    expect(paidBills(s, "2026-01-12").map((p) => [p.tx.id, p.latest])).toEqual([["hit", true]]);
  });
  it("takes targets from the plan out of the paychecks, after the bills", () => {
    const s = base();
    s.schedules = [pay(10000, "2026-01-02"), bill("food", 34000, "2026-01-31")];
    s.cats.find((c) => c.id === "fun")!.target = { kind: "monthly", amount: 20000 };
    const p = payPlan(s, "2026-01-01")!;
    const jan = p.checks.filter((c) => c.date < "2026-02");
    expect(jan.length).toBe(5);
    const of = (id: string) => jan.flatMap((c) => c.items).filter((i) => i.bill.catId === id && i.due < "2026-02").reduce((x, i) => x + i.amount, 0);
    expect([of("food"), of("fun")]).toEqual([34000, 16000]); // the bill is whole, the target gets what is left
    expect(p.shorts).toEqual([]);
    for (const c of p.checks) expect(c.total + c.left).toBe(c.amount);
    // what is already assigned to a coming month is not asked for twice
    s.assigned["2026-02"] = { fun: 7500 };
    expect(payPlan(s, "2026-01-01")!.checks.flatMap((c) => c.items).filter((i) => i.goal && i.due === "2026-02-28").reduce((x, i) => x + i.amount, 0)).toBeLessThanOrEqual(12500);
    // a bill replaces the target, so an envelope is never counted twice
    s.schedules.push(bill("fun", 100, "2026-01-20"));
    expect(payPlan(s, "2026-01-01")!.checks.flatMap((c) => c.items).some((i) => i.goal)).toBe(false);
  });
  it("says which bills are paid in each month", () => {
    const s = base();
    s.schedules = [{ ...bill("food", 500, "2027-01-25"), id: "car" }, { ...bill("fun", 200, "2027-01-30"), id: "phone" }, { ...bill("fun", 10, "2027-02-05"), id: "net" }];
    const p = (id: string, due: string, amount: number, catId: string) => tx({ id: id + due, amount, catId, date: "2026-12-28", bill: { id, due } });
    s.txs = [p("phone", "2026-12-30", -200, "fun"), p("net", "2027-01-05", -10, "fun")];
    const at = (m: string, day = "2026-12-29") => billStates(s, m, day).map((b) => [b.id, b.due, !!b.tx, b.can]);
    expect(at("2026-12")).toEqual([["phone", "2026-12-30", true, true], ["net", "2027-01-05", true, true], ["car", "2027-01-25", false, true]]);
    expect(at("2027-01")).toEqual([["net", "2027-01-05", true, true], ["car", "2027-01-25", false, true], ["phone", "2027-01-30", false, true]]);
    expect(at("2027-01", "2027-01-31")).toEqual(at("2027-01")); // overdue stays unpaid
    expect(at("2027-02").map((x) => x[3])).toEqual([true, false, false]); // January's come first
    expect(at("2027-03", "2027-03-01")[0]).toEqual(["car", "2027-01-25", false, true]);
    expect(at("2026-11")).toEqual([]);
  });
  it("keeps a paid bill paid when its due day changes", () => {
    const b = (day: number, next: string) => ({ ...bill("food", 100, next), day });
    expect(redate(b(25, "2026-02-25"), "2026-01-20", 26)).toBe("2026-02-26"); // January is paid
    expect(redate(b(25, "2026-01-25"), "2026-01-20", 26)).toBe("2026-01-26");
    expect(redate(b(1, "2026-01-01"), "2025-12-28", 30)).toBe("2025-12-30"); // the 1st had simply passed
    expect(redate(b(25, "2026-01-25"), "2026-01-20", 5)).toBe("2026-02-05");
  });
  it("pays what is due first and saves ahead for a big bill", () => {
    const s = base();
    s.schedules = [pay(30000, "2026-01-02"), bill("fun", 20000, "2026-01-02"), bill("food", 100000, "2026-01-23")];
    const p = payPlan(s, "2026-01-01")!;
    expect(p.checks.slice(0, 4).map((c) => c.items.map((i) => i.bill.catId! + i.amount))).toEqual([["fun20000", "food10000"], ["food30000"], ["food30000"], ["food30000"]]);
    expect(p.shorts.filter((x) => x.due < "2026-02-02")).toEqual([]);
  });
  it("says when a bill cannot be met", () => {
    const s = base();
    s.schedules = [pay(30000, "2026-01-09"), bill("fun", 5000, "2026-01-05"), bill("food", 40000, "2026-01-12")];
    expect(payPlan(s, "2026-01-01")!.shorts.slice(0, 2).map((x) => [x.due, x.amount])).toEqual([["2026-01-05", 5000], ["2026-01-12", 10000]]);
  });
  it("is only ever short when the paychecks so far truly fall short (random bills)", () => {
    let seed = 9;
    const r = (k: number) => (seed = (seed * 48271) % 2147483647) % k;
    for (let run = 0; run < 200; run++) {
      const s = base();
      s.schedules = [pay(20000 + r(60000), `2026-01-0${1 + r(7)}`)];
      for (let i = 0; i < 5; i++) s.schedules.push(bill(i % 2 ? "food" : "fun", 1000 + r(70000), `2026-01-${10 + r(19)}`, i === 4 ? "yearly" : "monthly"));
      const p = payPlan(s, "2026-01-01")!;
      for (const c of p.checks) {
        expect(c.total + c.left).toBe(c.amount);
        expect(c.left).toBeGreaterThanOrEqual(0);
        expect(c.items.reduce((x, i) => x + i.amount, 0)).toBe(c.total);
        expect(c.items.every((i) => i.due >= c.date)).toBe(true);
      }
      const x = p.shorts[0];
      if (x) expect(p.checks.filter((c) => c.date <= x.due).every((c) => c.left === 0)).toBe(true);
    }
  });
});

describe("text", () => {
  it("reads amounts", () => {
    expect([toCents("1,234.50"), toCents("(12.00)"), toCents("-$5"), toCents("1.234,56"), toCents("abc"), toCents("0.29"), toCents("Ref 123"), toCents("USD 5"), toCents("-R$ 9")])
      .toEqual([123450, -1200, -500, 123456, null, 29, 12300, 500, -900]);
    expect([evalAmount("12.50+3*2"), evalAmount("(10-4)/3"), evalAmount("5+"), evalAmount("1/0")]).toEqual([1850, 200, null, null]);
    expect([evalAmount("12,50+3"), evalAmount("1,234+5"), evalAmount("1,234.50+1")]).toEqual([1550, 123900, 123550]);
  });
  it("reads a quick entry", () => {
    const s = base();
    s.cats.push({ id: "eat", groupId: "g", name: "Coffee" });
    expect(parseQuick("14.50 coffee at blue bottle yesterday on visa", s, "2026-01-10"))
      .toEqual({ amount: -1450, date: "2026-01-09", payee: "Blue Bottle", accountId: "visa", catId: "eat" });
    expect(parseQuick("got paid 2,000 acme", s, "2026-01-10")).toMatchObject({ amount: 200000, payee: "Acme", catId: RTA });
    expect(parseQuick("groceries 45 on 12/28", s, "2026-01-10")).toMatchObject({ amount: -4500, date: "2025-12-28", catId: "food" });
  });
});

describe("importing", () => {
  it("reads bank files in several shapes", () => {
    expect(parseCsv('a,"b, ""c"""\r\n1,2')).toEqual([["a", 'b, "c"'], ["1", "2"]]);
    expect(parseDates(["01/02/2026", "25/02/2026"])).toEqual(["2026-02-01", "2026-02-25"]);
    const s = base();
    s.txs = [tx({ date: "2026-01-04", amount: -1200, payee: "ALDI 123", catId: "food" })];
    const rows = parseCsv("Date,Description,Debit,Credit\n01/05/2026,ALDI 456,12.00,\n01/05/2026,ALDI 456,12.00,\n01/06/2026,PAY,,50\nbad,x,,");
    const { drafts, skipped } = draftsFrom(rows, guessMapping(rows), s, "chk");
    expect(drafts.map((d) => [d.amount, d.catId, d.duplicate])).toEqual([[-1200, "food", true], [-1200, "food", false], [5000, null, false]]);
    expect(skipped).toBe(1);
  });
  it("does not export formulas", () => {
    expect(toCsv([["=HYPERLINK(1)", "-5.00", "a,b"]])).toBe('\'=HYPERLINK(1),-5.00,"a,b"');
  });
  it("rebuilds a YNAB budget", () => {
    const reg = parseCsv(`"Account","Flag","Date","Payee","Category Group/Category","Category Group","Category","Memo","Outflow","Inflow","Cleared"
"Checking","","01/01/2026","Starting Balance","Inflow: Ready to Assign","Inflow","Ready to Assign","",$0.00,$1000.00,"Reconciled"
"Visa Card","","01/01/2026","Starting Balance","","","","",$200.00,$0.00,"Cleared"
"Visa Card","","01/03/2026","Aldi","Food: Groceries","Food","Groceries","milk",$30.00,$0.00,"Uncleared"
"Checking","","01/05/2026","Transfer : Visa Card","","","","",$50.00,$0.00,"Cleared"
"Visa Card","","01/05/2026","Transfer : Checking","","","","",$0.00,$50.00,"Uncleared"`);
    const plan = parseCsv(`"Month","Category Group/Category","Category Group","Category","Assigned","Activity","Available"
"Jan 2026","Food: Groceries","Food","Groceries",$100.00,-$30.00,$70.00
"Jan 2026","Credit Card Payments: Visa Card","Credit Card Payments","Visa Card",$20.00,-$20.00,$0.00`);
    const s = fromYnab(reg, plan, {}, "USD");
    const b = balances(s), id = (x: string) => s.accounts.find((a) => a.name === x)!.id;
    expect(b[id("Checking")].total).toBe(95000);
    expect(b[id("Visa Card")].total).toBe(-18000);
    expect(s.txs.filter((t) => t.toAccountId)).toHaveLength(1);
    const v = at(s);
    expect(v.cats[s.cats.find((c) => c.name === "Groceries")!.id].available).toBe(7000);
    expect(v.cats["pay-" + id("Visa Card")].available).toBe(0);
    expect(v.rta).toBe(88000);
  });
});

describe("storage and reports", () => {
  for (const day of ["2026-12-28", "2026-03-01", "2028-02-29", "2026-08-15"]) {
    it("builds a sensible sample and stores it without loss, " + day, () => {
      const s = sampleBudget(day), m = day.slice(0, 7);
      const back = fromShards(toShards(s))!;
      expect(canon({ ...back, txs: [...back.txs].sort((a, b) => (a.id < b.id ? -1 : 1)) }))
        .toBe(canon({ ...s, txs: [...s.txs].sort((a, b) => (a.id < b.id ? -1 : 1)) }));
      const v = at(s, m);
      expect(v.cats.eat.available).toBe(-1850);
      expect(v.rta).toBeGreaterThanOrEqual(0);
      const acct = new Map(s.accounts.map((a) => [a.id, a]));
      expect(s.txs.every((t) => legs(t, acct).length > 0)).toBe(true);
      expect(ageOfMoney(s, day)).toBeGreaterThan(5);
      expect(everydaySpend(s, day)).toBeGreaterThan(0);
      expect(findRecurring(s, day).map((f) => f.payee)).toContain("Streamly");
      expect(netWorth(s, [m])[0].net).toBe(Object.values(balances(s)).reduce((x, y) => x + y.total, 0));
      expect(flow(s, [addMonths(m, -1)])[0].income).toBeGreaterThan(0);
    });
  }
});
