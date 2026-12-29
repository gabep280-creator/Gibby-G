import { useState } from "react";
import { addAccount, deleteAccount, reconcile, rehome, renameAccount } from "../actions";
import type { Balance } from "../engine/budget";
import { fmtDay } from "../engine/dates";
import { money } from "../engine/money";
import type { Account, AccountType, Cents } from "../engine/types";
import { edit } from "../store";
import type { Ctx } from "./App";
import { Amount, Dialog, Field, Icon } from "./bits";
import { TYPES } from "./Welcome";

export function Accounts({ ctx: { s, go }, bal, onSettings }: { ctx: Ctx; bal: Record<string, Balance>; onSettings: () => void }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const net = s.accounts.reduce((x, a) => x + (bal[a.id]?.total ?? 0), 0);
  const parts: [string, Account[]][] = [
    ["Cash", s.accounts.filter((a) => !a.closed && ["checking", "savings", "cash"].includes(a.type))],
    ["Credit cards", s.accounts.filter((a) => !a.closed && a.type === "credit")],
    ["Tracking only", s.accounts.filter((a) => !a.closed && a.type === "tracking")],
    ["Closed", s.accounts.filter((a) => a.closed)],
  ];
  const cur = s.accounts.find((a) => a.id === editing);
  return (
    <div className="page">
      <header className="title">
        <div><h1>Accounts</h1><p className="lede">Net worth <span className="num">{money(net)}</span></p></div>
        <div className="row"><button type="button" className="only-small" onClick={onSettings}><Icon name="gear" />Settings</button><button type="button" className="primary" onClick={() => setAdding(true)}>Add account</button></div>
      </header>
      {parts.filter(([, l]) => l.length).map(([name, l]) => (
        <section key={name}>
          <header className="sub"><h2>{name}</h2><span className="num">{money(l.reduce((x, a) => x + (bal[a.id]?.total ?? 0), 0))}</span></header>
          {l.map((a) => (
            <div className="line" key={a.id}>
              <button type="button" className="text what" onClick={() => go("activity", { accountId: a.id })}><b>{a.name}</b><small>{a.reconciledAt ? `Reconciled ${fmtDay(a.reconciledAt)}` : "Not reconciled yet"}</small></button>
              <span className="num">{money(bal[a.id]?.total ?? 0)}</span>
              <button type="button" onClick={() => setEditing(a.id)} aria-label={`Edit ${a.name}`}>Edit</button>
            </div>
          ))}
        </section>
      ))}
      {!s.accounts.length && <p className="empty">Add an account to begin.</p>}
      {adding && <AddAccount onClose={() => setAdding(false)} />}
      {cur && <EditAccount a={cur} count={s.txs.filter((t) => t.accountId === cur.id || t.toAccountId === cur.id).length} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AddAccount({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("checking");
  const [n, setN] = useState<Cents | null>(0);
  return (
    <Dialog title="Add account" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); edit((s) => { addAccount(s, name.trim(), type, type === "credit" ? -Math.abs(n!) || 0 : n!); }, `${name.trim()} added`); onClose(); }}>
        <Field label="Name"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Type" hint={type === "tracking" ? "Counts toward net worth but not the budget. Enter a loan as a negative balance." : type === "credit" ? "Gets its own payment envelope, filled as you spend from other envelopes." : undefined}>
          <select value={type} onChange={(e) => setType(e.target.value as AccountType)}>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
        <Field label={type === "credit" ? "You owe today" : "Balance today"}><Amount value={n} onChange={setN} /></Field>
        <footer><button type="submit" className="primary" disabled={!name.trim() || n === null}>Add account</button></footer>
      </form>
    </Dialog>
  );
}

function EditAccount({ a, count, onClose }: { a: Account; count: number; onClose: () => void }) {
  const [name, setName] = useState(a.name);
  const [sure, setSure] = useState(false);
  return (
    <Dialog title={a.name} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) renameAccount(a.id, name.trim()); onClose(); }}>
        <Field label="Name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {sure && <p className="error" role="alert"><Icon name="warn" /> This removes the account and its {count} transactions. Your paycheck and bills stay. Closing it instead keeps your history.</p>}
        <footer>
          <button type="button" className="ghost danger" onClick={() => { if (!sure) return setSure(true); deleteAccount(a); onClose(); }}>{sure ? "Delete it all" : "Delete"}</button>
          <button type="button" onClick={() => { edit((s) => { const x = s.accounts.find((x) => x.id === a.id)!; if (x.closed) delete x.closed; else x.closed = true; rehome(s); }, a.closed ? "Account reopened" : "Account closed"); onClose(); }}>{a.closed ? "Reopen" : "Close account"}</button>
          <button type="submit" className="primary">Save</button>
        </footer>
      </form>
    </Dialog>
  );
}

export function Reconcile({ account, cleared, onClose }: { account: Account; cleared: Cents; onClose: () => void }) {
  const card = account.type === "credit";
  const [n, setN] = useState<Cents | null>(card ? -cleared : cleared);
  const bank = n === null ? null : card ? -n : n;
  const diff = bank === null ? 0 : bank - cleared;
  return (
    <Dialog title={`Reconcile ${account.name}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (bank !== null) reconcile(account.id, bank); onClose(); }}>
        <Field label={card ? "What does your card say you owe?" : "What does your bank say you have?"} hint={`Cleared here: ${money(card ? -cleared : cleared)}`}><Amount autoFocus value={n} onChange={setN} /></Field>
        <p role="status">{bank === null ? "Enter a number." : diff ? <>That’s {money(Math.abs(diff))} {diff > 0 ? "more" : "less"} than here. Look for a missing or uncleared transaction first. If you can’t find it, an adjustment will make up the difference.</> : "It matches. Cleared transactions will be locked."}</p>
        <footer><button type="submit" className="primary" disabled={bank === null}>{diff ? "Adjust and reconcile" : "Reconcile"}</button></footer>
      </form>
    </Dialog>
  );
}
