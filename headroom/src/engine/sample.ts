import { computeBudget } from "./budget";
import { addDays, addMonths, dayInMonth, monthOf } from "./dates";
import { planFunding } from "./targets";
import { RTA, emptyState, type Category, type State, type Target, type Tx } from "./types";
import { addCard } from "./ynab";

/** A made-up household, dated around `today`, for trying the app out. Never saved. */
export function sampleBudget(today: string, currency = "USD"): State {
  const s = emptyState(currency);
  let n = 0;
  const id = () => "s" + n++;
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const between = (a: number, b: number) => Math.round(a + rnd() * (b - a));

  s.accounts = [
    { id: "chk", name: "Checking", type: "checking" },
    { id: "sav", name: "Savings", type: "savings" },
    { id: "visa", name: "Visa", type: "credit" },
    { id: "ret", name: "Retirement", type: "tracking" },
  ];
  addCard(s, "visa", "Visa");
  const month = monthOf(today), first = addMonths(month, -5);
  const group = (gid: string, name: string, cats: [string, string, Target?][]) => {
    s.groups.push({ id: gid, name });
    for (const [cid, cname, target] of cats) s.cats.push({ id: cid, groupId: gid, name: cname, ...(target ? { target } : {}) } as Category);
  };
  group("bills", "Bills", [
    ["rent", "Rent", { kind: "monthly", amount: 165000 }],
    ["power", "Electricity", { kind: "refill", amount: 11000 }],
    ["net", "Internet and phone", { kind: "monthly", amount: 12500 }],
    ["carins", "Car insurance", { kind: "by", amount: 66000, due: addMonths(month, 2), every: 6 }],
    ["subs", "Subscriptions", { kind: "refill", amount: 4500 }],
  ]);
  group("daily", "Everyday", [
    ["food", "Groceries", { kind: "refill", amount: 62000 }],
    ["gas", "Gas", { kind: "refill", amount: 16000 }],
    ["eat", "Eating out", { kind: "refill", amount: 24000 }],
    ["home", "Household"],
    ["fun", "Fun money", { kind: "monthly", amount: 10000 }],
  ]);
  group("later", "Saving for", [
    ["emerg", "Emergency fund", { kind: "by", amount: 1000000 }],
    ["trip", "Summer trip", { kind: "by", amount: 240000, due: addMonths(month, 6) }],
    ["gifts", "Gifts", { kind: "monthly", amount: 5000 }],
  ]);

  const tx = (t: Partial<Tx> & Pick<Tx, "date" | "accountId" | "amount">) => {
    if (t.date <= today) s.txs.push({ id: id(), payee: "", catId: null, cleared: t.date < addDays(today, -4) ? 1 : 0, ...t });
  };
  const start = first + "-01";
  tx({ date: start, accountId: "chk", amount: 241000, payee: "Opening balance", opening: true });
  tx({ date: start, accountId: "sav", amount: 520000, payee: "Opening balance", opening: true });
  tx({ date: start, accountId: "visa", amount: -38000, payee: "Opening balance", opening: true });
  tx({ date: start, accountId: "ret", amount: 1840000, payee: "Opening balance", opening: true });

  let pay = addDays(today, -4);
  while (monthOf(pay) >= first) {
    tx({ date: pay, accountId: "chk", amount: 186000, payee: "Payroll", catId: RTA });
    pay = addDays(pay, -14);
  }
  const shops = {
    food: ["Aldi", "Trader Joe's", "Corner Market"], eat: ["Taqueria Luz", "Bean There", "Noodle House", "Pizza Night"],
    gas: ["Shell", "Costco Gas"], home: ["Target", "Hardware Store"], fun: ["Cinema", "Bookshop", "Climbing Gym"],
  };
  for (let m = first; m <= month; m = addMonths(m, 1)) {
    tx({ date: dayInMonth(m, 1), accountId: "chk", amount: -165000, payee: "Maple Street Apartments", catId: "rent" });
    tx({ date: dayInMonth(m, 9), accountId: "chk", amount: -between(7800, 10800), payee: "City Power", catId: "power" });
    tx({ date: dayInMonth(m, 14), accountId: "visa", amount: -12500, payee: "Fiberline", catId: "net" });
    tx({ date: dayInMonth(m, 6), accountId: "visa", amount: m >= addMonths(month, -2) ? -1899 : -1599, payee: "Streamly", catId: "subs" });
    tx({ date: dayInMonth(m, 18), accountId: "visa", amount: -1199, payee: "Tunebox", catId: "subs" });
    tx({ date: dayInMonth(m, 26), accountId: "chk", toAccountId: "visa", amount: -95000, payee: "Transfer" });
    tx({ date: dayInMonth(m, 3), accountId: "chk", toAccountId: "sav", amount: -60000, payee: "Transfer" });
    tx({ date: dayInMonth(m, 12), accountId: "ret", amount: between(9000, 52000), payee: "Contribution and growth" });
    const buy = (cat: keyof typeof shops, times: number, lo: number, hi: number, acct: string) => {
      for (let i = 0; i < times; i++) {
        const day = Math.min(28, 2 + Math.floor((i * 27) / times) + between(0, 2));
        tx({ date: dayInMonth(m, day), accountId: acct, amount: -between(lo, hi), payee: shops[cat][between(0, shops[cat].length - 1)], catId: cat });
      }
    };
    buy("food", 7, 5200, 10400, "visa");
    buy("gas", 3, 3400, 5200, "visa");
    buy("eat", 7, 1200, 5600, "visa");
    buy("home", 2, 1800, 6500, "chk");
    buy("fun", 2, 1500, 5400, "chk");
  }
  s.txs.push({ id: id(), date: addDays(today, -1), accountId: "visa", payee: "Greenleaf Pharmacy", amount: -2364, catId: null, cleared: 0 });

  s.schedules = [
    { id: id(), payee: "Payroll", next: addDays(today, 10), freq: "biweekly", day: 1, accountId: "chk", catId: RTA, amount: 186000 },
    { id: id(), payee: "Maple Street Apartments", next: addMonths(month, 1) + "-01", freq: "monthly", day: 1, accountId: "chk", catId: "rent", amount: -165000 },
    { id: id(), payee: "City Power", next: nextDay(today, 9), freq: "monthly", day: 9, accountId: "chk", catId: "power", amount: -9600 },
    { id: id(), payee: "Fiberline", next: nextDay(today, 14), freq: "monthly", day: 14, accountId: "visa", catId: "net", amount: -12500 },
    { id: id(), payee: "Safe Drive Insurance", next: addMonths(month, 2) + "-20", freq: "once", day: 20, accountId: "chk", catId: "carins", amount: -66000 },
    { id: id(), payee: "To savings", next: nextDay(today, 3), freq: "monthly", day: 3, accountId: "chk", toAccountId: "sav", catId: null, amount: -60000 },
    { id: id(), payee: "Card payment", next: nextDay(today, 26), freq: "monthly", day: 26, accountId: "chk", toAccountId: "visa", catId: null, amount: -95000 },
  ];

  for (let m = first; m <= month; m = addMonths(m, 1)) {
    const a: Record<string, number> = (s.assigned[m] = {});
    if (m === first) { a.emerg = 420000; a.rent = 165000; a["pay-visa"] = 20000; }
    const apply = () => {
      const { add } = planFunding(s, computeBudget(s, m).months[m]);
      for (const [k, v] of Object.entries(add)) a[k] = (a[k] ?? 0) + v;
    };
    apply();
    const left = computeBudget(s, m).months[m].rta;
    if (left > 0 && m !== month) { a.emerg = (a.emerg ?? 0) + Math.floor(left * 0.55 / 100) * 100; a.home = (a.home ?? 0) + Math.min(9000, Math.floor(left * 0.2 / 100) * 100); }
  }
  // Leave this month mid-decision: one envelope short, some money still to place.
  const now = computeBudget(s, month).months[month], a = s.assigned[month];
  const eat = now.cats.eat;
  a.eat = eat.assigned - eat.available - 1850;
  const trip = Math.min(a.trip ?? 0, 20000);
  if (trip) a.trip = a.trip! - trip;
  return s;
}

const nextDay = (today: string, day: number) => {
  const d = dayInMonth(monthOf(today), day);
  return d > today ? d : dayInMonth(addMonths(monthOf(today), 1), day);
};
