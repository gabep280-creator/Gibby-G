import { useState } from "react";
import { addAccount } from "../actions";
import { sampleBudget } from "../engine/sample";
import { emptyState, uid, type AccountType, type Cents, type State } from "../engine/types";
import { replace, startDemo, type Sync } from "../store";
import { Mark } from "./App";
import { Amount, Dialog, Field, Icon } from "./bits";
import { ImportYnab } from "./Import";

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NZD", "CHF", "INR", "MXN", "BRL", "ZAR", "SGD", "SEK", "NOK", "DKK", "PLN"];
export const TYPES: [AccountType, string][] = [
  ["checking", "Checking"], ["savings", "Savings"], ["cash", "Cash"], ["credit", "Credit card"], ["tracking", "Tracking only (investments, loans)"],
];
const STARTER: [string, string[]][] = [
  ["Bills", ["Rent or mortgage", "Utilities", "Internet and phone", "Insurance", "Subscriptions"]],
  ["Everyday", ["Groceries", "Transport", "Eating out", "Household", "Fun money"]],
  ["Saving for", ["Emergency fund", "Travel", "Gifts", "Repairs"]],
];

export function Welcome({ sync, today }: { sync: Sync; today: string }) {
  const [step, setStep] = useState<"" | "start" | "ynab">("");
  const busy = sync === "loading" || sync === "waiting";
  return (
    <div className="welcome">
      <section>
        <p className="brand"><Mark /> Headroom</p>
        <h1>Know what you can spend, and what’s coming.</h1>
        <p>Give every dollar a job. Then see your cash day by day, before the bills arrive.</p>
        <div className="row">
          <button type="button" className="hot" disabled={busy} onClick={() => setStep("start")}>Start my budget</button>
          <button type="button" className="on-blue" onClick={() => { startDemo(sampleBudget(today)); location.hash = "plan"; }}>Look around with sample data</button>
          <button type="button" className="on-blue plain" disabled={busy} onClick={() => setStep("ynab")}>Bring my YNAB budget</button>
        </div>
        {busy && <p role="status">{sync === "waiting" ? "Still looking for your saved budget. You can try the sample while you wait." : "Looking for your saved budget…"}</p>}
      </section>
      <svg viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 300V120H130V150H260V178H330V60H480V96H620V140H700V214H820V236H900V70H1040V104H1200V300Z" />
      </svg>
      {step === "start" && <Setup onClose={() => setStep("")} />}
      {step === "ynab" && <ImportYnab onClose={() => setStep("")} />}
    </div>
  );
}

interface Row { id: string; name: string; type: AccountType; balance: Cents | null }
const blank = (name = "", type: AccountType = "checking"): Row => ({ id: uid(), name, type, balance: 0 });

function Setup({ onClose }: { onClose: () => void }) {
  const [currency, setCurrency] = useState("USD");
  const [rows, setRows] = useState<Row[]>(() => [blank("Checking")]);
  const [cats, setCats] = useState(() => new Set(STARTER.flatMap(([, c]) => c)));
  const [error, setError] = useState("");
  const patch = (id: string, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const list = rows.filter((r) => r.name.trim());
    if (!list.length) return setError("Add at least one account.");
    if (list.some((r) => r.balance === null)) return setError("One of the balances isn’t a number.");
    const s: State = emptyState(currency);
    for (const [name, all] of STARTER) {
      const on = all.filter((c) => cats.has(c));
      if (!on.length) continue;
      const g = uid();
      s.groups.push({ id: g, name });
      for (const c of on) s.cats.push({ id: uid(), groupId: g, name: c });
    }
    if (!s.groups.length) s.groups.push({ id: uid(), name: "My envelopes" });
    for (const r of list) addAccount(s, r.name.trim(), r.type, r.type === "credit" ? -Math.abs(r.balance!) || 0 : r.balance!);
    location.hash = "paydays";
    replace(s);
  };
  return (
    <Dialog title="Start your budget" onClose={onClose} wide>
      <form onSubmit={submit}>
        <fieldset>
          <legend>Your accounts and what’s in them today</legend>
          {rows.map((r, i) => (
            <div className="acct-row" key={r.id}>
              <Field label="Name"><input value={r.name} onChange={(e) => patch(r.id, { name: e.target.value })} placeholder="Account name" /></Field>
              <Field label="Type"><select value={r.type} onChange={(e) => patch(r.id, { type: e.target.value as AccountType })}>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
              <Field label={r.type === "credit" ? "You owe" : "Balance"}><Amount value={r.balance} onChange={(balance) => patch(r.id, { balance })} /></Field>
              <button type="button" className="ghost square" aria-label={`Remove account ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><Icon name="close" /></button>
            </div>
          ))}
          <button type="button" className="link" onClick={() => setRows([...rows, blank()])}>Add another account</button>
        </fieldset>
        <fieldset>
          <legend>Envelopes to begin with</legend>
          {STARTER.map(([g, list]) => (
            <div className="picks" key={g}>
              {list.map((c) => (
                <label key={c}><input type="checkbox" checked={cats.has(c)} onChange={() => { const n = new Set(cats); if (!n.delete(c)) n.add(c); setCats(n); }} />{c}</label>
              ))}
            </div>
          ))}
          <small>You can rename, add and remove these at any time.</small>
        </fieldset>
        <Field label="Currency"><select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <footer><button type="submit" className="primary">Create budget</button></footer>
      </form>
    </Dialog>
  );
}
