import { useState } from "react";
import { addSpend, billAccount, deleteTx, matchBank } from "../actions";
import type { Balance } from "../engine/budget";
import { addDays, fmtDay, isDate, monthOf } from "../engine/dates";
import { money } from "../engine/money";
import type { Account, Cents } from "../engine/types";
import type { Ctx } from "./App";
import { Amount, Dialog, Field, Icon } from "./bits";

/** Money that went out without a plan. Written down here, it comes off the bank balance straight away. */
export function Spend({ ctx: { s, today, open }, bal }: { ctx: Ctx; bal: Record<string, Balance> }) {
  const [amount, setAmount] = useState<Cents | null>(0);
  const [what, setWhat] = useState("");
  const [picked, setPicked] = useState("");
  const [date, setDate] = useState(""); // empty means today, even if the app stays open past midnight
  const [fixing, setFixing] = useState<string | null>(null);
  const usable = s.accounts.filter((a) => !a.closed && a.type !== "tracking");
  const cash = usable.filter((a) => a.type !== "credit");
  const account = usable.some((a) => a.id === picked) ? picked : billAccount(s)!;
  const day = date || today;
  const ok = !!amount && amount > 0 && isDate(day) && day <= today;
  const bin = s.cats.find((c) => c.misc)?.id;
  const all = bin ? s.txs.filter((t) => t.catId === bin && t.amount < 0) : [];
  const total = all.filter((t) => monthOf(t.date) === monthOf(today)).reduce((x, t) => x - t.amount, 0);
  const recent = all.filter((t) => t.date > addDays(today, -7)).reverse().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const fix = cash.find((a) => a.id === fixing);
  return (
    <section id="spend">
      <header className="sub"><h2>Unexpected spending</h2><span className="num">{total ? `${money(total)} this month` : ""}</span></header>
      <form className="spend-form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; addSpend(account, amount, what.trim(), day); setAmount(0); setWhat(""); setDate(""); }}>
        <Field label="Amount"><Amount id="spend-amount" value={amount} onChange={setAmount} /></Field>
        <Field label="What for (optional)"><input id="spend-what" value={what} autoComplete="off" placeholder="Parking, a fee" onChange={(e) => setWhat(e.target.value)} /></Field>
        <Field label="Day"><input id="spend-day" type="date" max={today} value={day} onChange={(e) => setDate(e.target.value)} /></Field>
        {usable.length > 1 && <Field label="Paid from"><select id="spend-from" value={account} onChange={(e) => setPicked(e.target.value)}>{usable.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>}
        <button type="submit" className="primary" disabled={!ok}>Take it off my balance</button>
      </form>
      {recent.slice(0, 5).map((t) => (
        <div className="line" key={t.id}>
          <button type="button" className="text what" onClick={() => open({ tx: t })}><b>{t.payee}</b><small>{t.date === today ? "Today" : fmtDay(t.date)}</small></button>
          <span className="num">{money(t.amount)}</span>
          <button type="button" className="ghost square" aria-label={`Remove ${t.payee}`} onClick={() => deleteTx(t.id)}><Icon name="close" /></button>
        </div>
      ))}
      {cash.map((a) => (
        <div className="line in-bank" key={a.id}>
          <span className="what"><b>{a.name}</b><small>What Headroom says you have</small></span>
          <b className="num">{money(bal[a.id]?.total ?? 0)}</b>
          <button type="button" aria-label={`Correct the balance of ${a.name}`} onClick={() => setFixing(a.id)}>Fix</button>
        </div>
      ))}
      <small>Bank says something else? Tap Fix and type the real number.</small>
      {fix && <Match a={fix} has={bal[fix.id]?.total ?? 0} onClose={() => setFixing(null)} />}
    </section>
  );
}

function Match({ a, has, onClose }: { a: Account; has: Cents; onClose: () => void }) {
  const [n, setN] = useState<Cents | null>(has);
  const diff = n === null ? 0 : n - has;
  return (
    <Dialog title={`Fix ${a.name} balance`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (n === null) return; matchBank(a.id, n); onClose(); }}>
        <Field label="What does your bank say you have?" hint="If you’ve marked something paid that hasn’t left your bank yet, take that off first."><Amount id="bank-says" autoFocus value={n} onChange={setN} /></Field>
        <p role="status">{n === null ? "Enter a number." : !diff ? "That matches." : diff < 0 ? <><b>{money(-diff)}</b> less than here. It will be added as unexpected spending.</> : <><b>{money(diff)}</b> more than here. It will be added as money you can spend.</>}</p>
        <footer><button type="submit" className="primary" disabled={!diff}>Match my bank</button></footer>
      </form>
    </Dialog>
  );
}
