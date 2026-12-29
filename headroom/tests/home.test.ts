import { describe, expect, it } from "vitest";
import { toCalendar } from "../src/engine/calendar";
import { SEMI_FIRST, SEMI_MID, nextDate, semiNext } from "../src/engine/dates";
import { safeToSpend } from "../src/engine/home";
import { payPlan, perCheck } from "../src/engine/paycheck";
import { emptyState, type State } from "../src/engine/types";
import { payOf } from "../src/ui/PayFields";

const base = (cash: number): State => {
  const s = emptyState("USD");
  s.accounts.push({ id: "a", name: "Bank", type: "checking" } as State["accounts"][number]);
  s.groups.push({ id: "g", name: "Bills" });
  s.cats.push({ id: "rent", groupId: "g", name: "Rent" }, { id: "phone", groupId: "g", name: "Phone, home; work" });
  s.txs.push({ id: "o", date: "2027-01-01", accountId: "a", payee: "Start", amount: cash, catId: "rta", cleared: 1, opening: true } as State["txs"][number]);
  return s;
};
const bill = (id: string, amount: number, next: string, day = Number(next.slice(8))) => ({ id: "b-" + id, payee: id, catId: id, amount: -amount, next, day, freq: "monthly" as const, accountId: "a" });
const pay = (next: string) => ({ id: "p", payee: "Pay", catId: "rta", amount: 100000, monthly: 433333, next, day: 4, freq: "weekly" as const, accountId: "a" });

describe("safe to spend", () => {
  it("keeps back bills due before payday, not the ones after it", () => {
    const s = base(50000);
    s.schedules.push(pay("2027-01-08"), bill("rent", 20000, "2027-01-07"), bill("phone", 9000, "2027-01-08"));
    const r = safeToSpend(s, "2027-01-02");
    expect(r).toMatchObject({ left: 30000, free: 50000, until: "2027-01-08", daily: 5000 });
    expect(r.owed.map((x) => x.bill.id)).toEqual(["b-rent"]);
  });
  it("does not hold a bill back twice once its envelope is filled", () => {
    const s = base(50000);
    s.schedules.push(pay("2027-01-08"), bill("rent", 20000, "2027-01-07"));
    s.assigned["2027-01"] = { rent: 20000 };
    expect(safeToSpend(s, "2027-01-02").left).toBe(30000);
  });
  it("goes negative when bills before payday cost more than there is", () => {
    const s = base(5000);
    s.schedules.push(pay("2027-01-08"), bill("rent", 20000, "2027-01-07"));
    expect(safeToSpend(s, "2027-01-02")).toMatchObject({ left: -15000, daily: 0 });
  });
  it("still counts overdue bills, and has no date without a paycheck", () => {
    const s = base(50000);
    s.schedules.push(bill("rent", 20000, "2027-01-01"));
    expect(safeToSpend(s, "2027-01-02").until).toBeNull();
    s.schedules.push(pay("2027-01-08"));
    expect(safeToSpend(s, "2027-01-02").left).toBe(30000);
  });
});

describe("paid twice a month", () => {
  const run = (from: string, day: number, n: number) => { const o = [from]; while (o.length < n) o.push(nextDate(o.at(-1)!, "semimonthly", day)!); return o; };
  it("lands on the 1st and 15th, or the 15th and last day", () => {
    expect(run("2027-01-15", SEMI_FIRST, 4)).toEqual(["2027-01-15", "2027-02-01", "2027-02-15", "2027-03-01"]);
    expect(run("2027-01-31", SEMI_MID, 4)).toEqual(["2027-01-31", "2027-02-15", "2027-02-28", "2027-03-15"]);
    expect(semiNext("2027-12-16", SEMI_FIRST)).toBe("2028-01-01");
  });
  it("is half of a month's income, and the plan uses it", () => {
    expect(perCheck(400000, "semimonthly")).toBe(200000);
    const s = base(0);
    s.schedules.push({ id: "p", payee: "Pay", catId: "rta", accountId: "a", ...payOf({ basis: "check", amount: 200000, often: "first", next: "2027-01-15" }, "2027-01-02")! }, bill("rent", 120000, "2027-02-10"));
    const c = payPlan(s, "2027-01-02")!.checks;
    expect(c.slice(0, 3).map((x) => x.date)).toEqual(["2027-01-15", "2027-02-01", "2027-02-15"]);
    expect(c[0].total + c[1].total).toBe(120000);
  });
});

describe("calendar reminders", () => {
  it("writes each bill once, with alarms and safe text", () => {
    const s = base(0);
    s.schedules.push(pay("2027-01-08"), bill("rent", 120000, "2027-02-28", 31), bill("phone", 4550, "2027-01-09"));
    const f = toCalendar(s, new Date("2027-01-02T10:00:00Z")), flat = f.replace(/\r\n /g, "");
    expect(flat.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(flat).toContain("SUMMARY:Phone\\, home\\; work due\\, $45.50\r\n");
    expect(flat).toContain("RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29,30,31;BYSETPOS=-1");
    expect(flat).toContain("RRULE:FREQ=WEEKLY\r\n");
    expect(flat).toContain("DTSTART;VALUE=DATE:20270109\r\nDTEND;VALUE=DATE:20270110");
    expect(flat.match(/TRIGGER:-PT15H/g)).toHaveLength(2);
    expect(f.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
});
