import { useState } from "react";
import { addAccount, canSchedule, putCost, putPay } from "../actions";
import { sampleBudget } from "../engine/sample";
import { emptyState, uid, type AccountType, type Cents, type State } from "../engine/types";
import { replace, startDemo, type Sync } from "../store";
import { Mark } from "./App";
import { Amount, Dialog, DueDay, Field, Icon } from "./bits";
import { ImportYnab } from "./Import";
import { PayFields, payDraft, payOf } from "./PayFields";

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NZD", "CHF", "INR", "MXN", "BRL", "ZAR", "SGD", "SEK", "NOK", "DKK", "PLN"];
export const TYPES: [AccountType, string][] = [
  ["checking", "Checking"], ["savings", "Savings"], ["cash", "Cash"], ["credit", "Credit card"], ["tracking", "Tracking only (investments, loans)"],
];
const BILLS = ["Rent", "Electricity", "Internet", "Phone", "Car payment", "Insurance", "Subscriptions"];
const STARTER: [string, string[]][] = [
  ["Everyday", ["Groceries", "Transport", "Eating out", "Household", "Fun money"]],
  ["Saving for", ["Emergency fund", "Travel", "Gifts"]],
];

export function Welcome({ sync, today }: { sync: Sync; today: string }) {
  const [step, setStep] = useState<"" | "start" | "ynab">("");
  const busy = sync === "loading" || sync === "waiting";
  return (
    <div className="welcome">
      <section>
        <p className="brand"><Mark /> Headroom</p>
        <h1>Know what you can spend, and what’s coming.</h1>
        <p>Add your paycheck and your bills. Headroom tells you what to set aside each payday and what’s safe to spend.</p>
        <div className="row">
          <button type="button" className="hot" disabled={busy} onClick={() => setStep("start")}>Start my budget</button>
          <button type="button" className="on-blue" onClick={() => { startDemo(sampleBudget(today)); location.hash = "home"; }}>Look around with sample data</button>
          <button type="button" className="on-blue plain" disabled={busy} onClick={() => setStep("ynab")}>Bring my YNAB budget</button>
        </div>
        {!busy && <p className="fine">No bank login. No ads. Your budget is private to you.</p>}
        {busy && <p role="status">{sync === "waiting" ? "Still looking for your saved budget. You can try the sample while you wait." : "Looking for your saved budget…"}</p>}
      </section>
      <svg viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 300V120H130V150H260V178H330V60H480V96H620V140H700V214H820V236H900V70H1040V104H1200V300Z" />
      </svg>
      {step === "start" && <Setup today={today} onClose={() => setStep("")} />}
      {step === "ynab" && <ImportYnab onClose={() => setStep("")} />}
    </div>
  );
}

interface Row { id: string; name: string; type: AccountType; balance: Cents | null }
const blank = (name = "", type: AccountType = "checking"): Row => ({ id: uid(), name, type, balance: 0 });
interface Bill { id: string; name: string; amount: Cents | null; day: number }
const STEPS = ["Your accounts", "Your paycheck", "Your bills"];

function Setup({ today, onClose }: { today: string; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [rows, setRows] = useState<Row[]>(() => [blank("Checking")]);
  const [pay, setPay] = useState(() => payDraft(undefined, "check"));
  const [bills, setBills] = useState<Bill[]>(() => BILLS.map((name) => ({ id: uid(), name, amount: 0, day: 0 })));
  const [error, setError] = useState("");
  const patch = (id: string, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const patchBill = (id: string, p: Partial<Bill>) => setBills((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const list = rows.filter((r) => r.name.trim());
  const go = (n: number) => { setError(""); setStep(n); document.querySelector("dialog[open]")?.scrollTo(0, 0); };

  const finish = () => {
    const s: State = emptyState(currency);
    for (const r of list) addAccount(s, r.name.trim(), r.type, r.type === "credit" ? -Math.abs(r.balance!) || 0 : r.balance!);
    const p = payOf(pay, today), can = canSchedule(s);
    if (p && can) putPay(s, undefined, p);
    const group = (name: string) => { const id = uid(); s.groups.push({ id, name }); return id; };
    const g = group("Bills");
    for (const b of bills) {
      if (!b.name.trim()) continue;
      const id = uid();
      s.cats.push({ id, groupId: g, name: b.name.trim() });
      if (b.amount && can) putCost(s, undefined, id, b.amount, b.day);
    }
    for (const [name, all] of STARTER) { const id = group(name); for (const c of all) s.cats.push({ id: uid(), groupId: id, name: c }); }
    location.hash = "home";
    replace(s);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0) {
      if (!list.length) return setError("Add at least one account.");
      if (list.some((r) => r.balance === null)) return setError("One of the balances isn’t a number.");
      return go(1);
    }
    if (step === 1) {
      if (pay.amount === null || pay.amount < 0) return setError("The amount isn’t a number.");
      if (pay.amount && !payOf(pay, today)) return setError("Choose your next payday.");
      return go(2);
    }
    if (bills.some((b) => b.amount === null || b.amount < 0)) return setError("One of the amounts isn’t a number.");
    if (bills.some((b) => b.amount && !b.name.trim())) return setError("Give each bill a name.");
    const undated = bills.find((b) => b.amount && !b.day);
    if (undated) return setError(`Choose the day ${undated.name.trim()} is due.`);
    finish();
  };
  return (
    <Dialog title={STEPS[step]} onClose={onClose} wide keep>
      <div className="steps" role="img" aria-label={`Step ${step + 1} of 3`}>{STEPS.map((x, i) => <i key={x} className={i <= step ? "on" : ""} />)}</div>
      <form onSubmit={submit} onChange={() => setError("")} noValidate>
        {step === 0 && <>
          <p className="muted">What’s in each account today? You can add more later.</p>
          <fieldset>
            {rows.map((r, i) => (
              <div className="acct-row" key={r.id}>
                <Field label="Name"><input value={r.name} onChange={(e) => patch(r.id, { name: e.target.value })} placeholder="Account name" /></Field>
                <Field label="Type"><select value={r.type} onChange={(e) => patch(r.id, { type: e.target.value as AccountType })}>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
                <Field label={r.type === "credit" ? "You owe" : "Balance"}><Amount value={r.balance} onChange={(balance) => patch(r.id, { balance })} /></Field>
                {rows.length > 1 && <button type="button" className="ghost square" aria-label={`Remove account ${i + 1}`} onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><Icon name="close" /></button>}
              </div>
            ))}
            <button type="button" className="link" onClick={() => setRows([...rows, blank()])}>Add another account</button>
          </fieldset>
          <Field label="Currency"><select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </>}
        {step === 1 && <>
          <p className="muted">This is how Headroom knows what has to last until payday.</p>
          <div className="two"><PayFields d={pay} onChange={setPay} today={today} /></div>
        </>}
        {step === 2 && <>
          <p className="muted">Fill in the ones you have. Leave the rest at zero, or remove them.</p>
          <div className="setup-bills">
            <div className="setup-bill head"><span>Bill</span><span>Each month</span><span>Due day</span><span /></div>
            {bills.map((b) => (
              <div className="setup-bill" key={b.id}>
                <input aria-label="Bill name" value={b.name} onChange={(e) => patchBill(b.id, { name: e.target.value })} />
                <Amount className="num" aria-label={`Cost of ${b.name || "bill"}`} value={b.amount} onChange={(amount) => patchBill(b.id, { amount })} />
                <DueDay none="Day" aria-label={`Due day of ${b.name || "bill"}`} value={b.day} onChange={(day) => patchBill(b.id, { day })} />
                <button type="button" className="ghost square" aria-label={`Remove ${b.name || "bill"}`} onClick={() => setBills(bills.filter((x) => x.id !== b.id))}><Icon name="close" /></button>
              </div>
            ))}
          </div>
          <button type="button" className="link" onClick={() => setBills([...bills, { id: uid(), name: "", amount: 0, day: 0 }])}>Add another bill</button>
        </>}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {step > 0 && <button type="button" className="ghost" style={{ marginInlineEnd: "auto" }} onClick={() => go(step - 1)}>Back</button>}
          {step === 1 && !pay.amount ? <button type="submit">Skip for now</button> : <button type="submit" className="primary">{step < 2 ? "Next" : "Create budget"}</button>}
        </footer>
      </form>
    </Dialog>
  );
}
