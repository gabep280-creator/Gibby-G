import { useEffect, useMemo, useState } from "react";
import { addBill, addSide, assignMany, canSchedule, enterDue, fixEnvelopes, getPaid, deleteSchedule, payBill, setBill, setPay, setSide, skipDue, unpayBill } from "../actions";
import { computeBudget } from "../engine/budget";
import { addDays, daysBetween, fmtDay, fmtDayLong, fmtMonthShort, isDate, monthOf } from "../engine/dates";
import { money, money0 } from "../engine/money";
import { billName, isBill, paidBills, payPlan, paySchedule, payWeeks, perCheck, perMonth, sideIn, type Check, type Week } from "../engine/paycheck";
import type { Category, Cents, Schedule } from "../engine/types";
import type { Ctx } from "./App";
import { Amount, DueDay, Field, Icon, Seg } from "./bits";
import { MoveDialog } from "./CategoryDialog";

const FREQ = { once: "once", weekly: "weekly", biweekly: "every 2 weeks", monthly: "", quarterly: "every 3 months", yearly: "yearly" };

export function Paydays({ ctx }: { ctx: Ctx }) {
  const { s, today } = ctx;
  const [count, setCount] = useState(5);
  const plan = useMemo(() => payPlan(s, today), [s, today]);
  const view = useMemo(() => computeBudget(s, monthOf(today)).months[monthOf(today)], [s, today]);
  // What is truly free: overspent envelopes have already used some of it.
  const rta = Math.max(0, view.rta - view.cashOver);
  const pay = paySchedule(s);
  const bills = s.schedules.filter((x) => isBill(s, x));
  const strays = s.schedules.filter((x) => x.amount < 0 && !x.toAccountId && !isBill(s, x));
  const billsMonthly = -bills.reduce((x, b) => x + perMonth(b), 0);
  // Envelopes with a monthly amount but no due day, entered here or on the plan.
  const goals = s.cats.filter((c) => c.target && !c.hidden && !bills.some((b) => b.catId === c.id));
  const any = bills.length > 0 || goals.length > 0;
  const costs = billsMonthly + goals.reduce((x, c) => x + (c.target!.kind === "by" ? 0 : c.target!.amount), 0);
  const income = pay ? pay.monthly ?? perMonth(pay) : 0;
  const shown = plan?.checks.slice(0, count) ?? [];
  const first = shown[0];
  const until = shown.at(-1)?.date ?? today;
  const shorts = (plan?.shorts ?? []).filter((x) => x.due <= until);
  const short = shorts.reduce((x, y) => x + y.amount, 0);
  const [tab, setTab] = useState<"checks" | "side" | "setup">(pay && any ? "checks" : "setup");
  const unbacked = Object.entries(plan?.unbacked ?? {});
  const held = (plan?.saved ?? []).filter((x) => x.due <= until);
  const cover = () => {
    let pot = rta;
    const add: Record<string, Cents> = {};
    for (const x of shorts) { const n = Math.min(pot, x.amount); if (n > 0) { add[x.bill.catId!] = (add[x.bill.catId!] ?? 0) + n; pot -= n; } }
    assignMany(monthOf(today), add, "Covered from ready to assign");
  };

  if (!canSchedule(s)) return <div className="page"><h1>Paydays</h1><p className="empty">Add a checking, savings or cash account on the Accounts screen first.</p></div>;
  return (
    <div className="page">
      <header className="title"><div>
        <h1>{!pay ? "What to take from each paycheck" : !any ? "Now add your bills" : first?.total ? `Take ${money(first.total)} from your ${fmtDay(first.date)} paycheck` : "Your next paycheck is all yours"}</h1>
        <p className="lede">{!pay ? "Enter your monthly income and your bills. You’ll see how much to set aside each payday, and which bills it’s for." : !any ? "Give each envelope below its monthly cost and the day it’s due." : <>That leaves {money(first?.left ?? 0)} for everything else.</>}</p>
      </div>
        <Seg label="Show" value={tab} onChange={setTab} options={[["checks", "Paychecks"], ["side", "Side money"], ["setup", "Income and bills"]]} />
      </header>

      {tab === "setup" && <PayForm key={(pay?.id ?? "") + pay?.amount + pay?.next + pay?.freq} pay={pay} today={today} />}
      {tab === "checks" && !(plan && any) && <p className="empty">Fill in your income and at least one bill to see your paychecks here.</p>}

      {tab === "checks" && <BillList ctx={ctx} bills={bills} />}

      {tab === "checks" && shorts.length > 0 && (
        <section className="warnbox" role="status">
          <b><Icon name="warn" /> Your paychecks don’t cover everything by {fmtDay(until)}</b>
          {shorts.slice(0, 6).map((x) => <span key={x.bill.id + x.due}>{billName(s, x.bill)}, due {fmtDay(x.due)}: {money(x.amount)} short</span>)}
          {shorts.length > 6 && <span>And {shorts.length - 6} more</span>}
          {rta > 0 && <button type="button" onClick={cover}>Use {money(Math.min(rta, short))} you already have</button>}
          {billsMonthly > income && <span>Your bills come to {money0(billsMonthly)} a month, more than the {money0(income)} you bring in.</span>}
        </section>
      )}

      {tab === "checks" && unbacked.length > 0 && (
        <section className="notice">
          <p><b>Your envelopes hold {money(unbacked.reduce((x, [, n]) => x + n, 0))} more than you have.</b> That part isn’t counted as saved, so it’s planned from your paychecks below: {unbacked.map(([id, n]) => `${s.cats.find((c) => c.id === id)?.name} ${money(n)}`).join(", ")}.</p>
          <div className="row"><button type="button" onClick={fixEnvelopes}>Take it back out of the envelopes</button></div>
        </section>
      )}

      {tab === "checks" && held.length > 0 && (
        <section>
          <header className="sub"><h2>Already set aside</h2><span className="num">{money(held.reduce((x, i) => x + i.amount, 0))}</span></header>
          {held.map((i) => (
            <div className="line" key={i.bill.id + i.due}><span className="what"><b>{billName(s, i.bill)}</b><small>due {fmtDay(i.due)}{i.done ? ", fully covered" : `, ${money(-i.bill.amount - i.amount)} to go`}</small></span><span className="num">{money(i.amount)}</span></div>
          ))}
        </section>
      )}

      {tab === "checks" && plan && any && (
        <section>
          <h2 style={{ marginBottom: 12 }}>Your next paychecks</h2>
          <div className="checks">{shown.map((c, i) => <PayCard key={c.date} s={s} c={c} side={sideIn(s, { from: c.date, to: plan.checks[i + 1] ? addDays(plan.checks[i + 1].date, -1) : c.date })} next={i === 0} soon={daysBetween(today, c.date) <= 3} />)}</div>
          {plan.checks.length > count && <button type="button" style={{ marginTop: 14 }} onClick={() => setCount(count + 8)}>Show more paychecks</button>}
        </section>
      )}

      {tab === "side" && (pay ? <SideMoney ctx={ctx} pay={pay} /> : <p className="empty">Save your paycheck under “Income and bills” first, so side money can be planned by week.</p>)}

      {tab === "setup" && <section>
        <header className="sub"><h2>Bills and envelopes</h2><span className="num">{money(costs)} a month</span></header>
        <p className="muted" style={{ margin: "10px 0" }}>These are the same envelopes as on Plan. A change in either place shows in both.</p>
        <div className="bill head"><span>Envelope</span><span>Cost</span><span>Due day</span><span /></div>
        {s.groups.map((g) => s.cats.filter((c) => c.groupId === g.id).map((c) => {
          const list = bills.filter((x) => x.catId === c.id);
          // A hidden envelope that still has a bill stays here, or its cost could not be changed.
          if (!list.length && (c.hidden || c.cardId || c.side)) return null;
          // The first row keeps its key when a bill appears or goes, so typing is not interrupted.
          return (list.length ? list : [undefined]).map((x, i) => <BillRow key={i ? x!.id : c.id} c={c} bill={x} ctx={ctx} />);
        }))}
        {strays.length > 0 && <div className="notice" style={{ marginTop: 14 }}>
          <p><b>Not in the plan yet.</b> These scheduled payments have no envelope, so no paycheck sets money aside for them.</p>
          {strays.map((x) => <div className="line" key={x.id}><span>{x.payee || "No payee"} <small>{fmtDay(x.next)}</small></span><span className="num">{money(-x.amount)}</span><button type="button" onClick={() => ctx.open({ schedule: x })}>Choose envelope</button></div>)}
        </div>}
        <NewBill />
        {plan && any && <button type="button" className="primary" style={{ marginTop: 18, display: "flex" }} onClick={() => { setTab("checks"); scrollTo(0, 0); }}>See my paychecks</button>}
      </section>}
      <details><summary>How this is worked out</summary>
        <p>Each bill is split evenly over the paydays between its last due date and its next one, after counting what’s already in its envelope. Bills due soonest get first claim on each paycheck. If a paycheck can’t stretch, the rest moves to other paydays before the due date. Envelopes with a monthly amount but no due day come after the bills, out of the paychecks in that month.</p>
      </details>
    </div>
  );
}

const SOON = 14;
function BillList({ ctx: { s, today, open }, bills }: { ctx: Ctx; bills: Schedule[] }) {
  const [all, setAll] = useState(false);
  const paid = useMemo(() => paidBills(s, today), [s, today]);
  if (!bills.length && !paid.length) return null;
  const list = [...bills].sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : a.amount - b.amount));
  const soon = list.filter((x) => daysBetween(today, x.next) <= SOON);
  const shown = all ? list : soon;
  const when = (d: string) => {
    const n = daysBetween(today, d);
    return n < 0 ? `was due ${fmtDay(d)}` : n === 0 ? "due today" : n === 1 ? "due tomorrow" : `due ${fmtDay(d)}`;
  };
  return (
    <section id="to-pay">
      <header className="sub"><h2>Bills to pay</h2><span className="num">{soon.length ? `${money(-soon.reduce((x, b) => x + b.amount, 0))} in the next 2 weeks` : ""}</span></header>
      {shown.map((x) => (
        <div className="line" key={x.id}>
          <span className="what"><b>{billName(s, x)}</b><small className={x.next < today ? "up" : ""}>{when(x.next)}</small></span>
          <span className="num">{money(-x.amount)}</span>
          <button type="button" className={x.next <= today ? "primary" : ""} aria-label={`Mark ${billName(s, x)} paid`} onClick={() => payBill(x.id)}>Mark paid</button>
        </div>
      ))}
      {!shown.length && <p className="muted" style={{ margin: "12px 0" }}>Nothing is due in the next 2 weeks.</p>}
      {list.length > soon.length && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? "Show only the next 2 weeks" : `Show ${list.length - soon.length} later ${list.length - soon.length === 1 ? "bill" : "bills"}`}</button>}
      {paid.map(({ tx, latest }) => (
        <div className="line paid" key={tx.id}>
          <Icon name="check" />
          <button type="button" className="text what" onClick={() => open({ tx })}><b>{s.cats.find((c) => c.id === tx.catId)?.name ?? tx.payee}</b><small>Paid {fmtDay(tx.date)}, for {fmtDay(tx.bill!.due)}</small></button>
          <span className="num">{money(-tx.amount)}</span>
          {latest && <button type="button" className="ghost" aria-label={`Undo: ${tx.payee} is not paid`} onClick={() => unpayBill(tx.id)}>Undo</button>}
        </div>
      ))}
      {paid.length > 0 && <small>Paid a different amount? Tap the bill to change it.</small>}
    </section>
  );
}

function PayForm({ pay, today }: { pay?: Schedule; today: string }) {
  const [monthly, setMonthly] = useState<Cents | null>(pay ? pay.monthly ?? perMonth(pay) : 0);
  const [freq, setFreq] = useState<"weekly" | "biweekly">(pay?.freq === "biweekly" ? "biweekly" : "weekly");
  const [next, setNext] = useState(pay?.next ?? "");
  const ok = !!monthly && monthly > 0 && isDate(next) && next >= addDays(today, -31);
  const same = pay && monthly === (pay.monthly ?? perMonth(pay)) && freq === pay.freq && next === pay.next;
  return (
    <form className="pay-form" onSubmit={(e) => { e.preventDefault(); if (ok) setPay(pay?.id, monthly, freq, next); }}>
      <Field label="Monthly income, after tax"><Amount id="income" className="num" value={monthly} onChange={setMonthly} /></Field>
      <Field label="Paid"><select id="pay-freq" value={freq} onChange={(e) => setFreq(e.target.value as "weekly")}><option value="weekly">Every week</option><option value="biweekly">Every 2 weeks</option></select></Field>
      <Field label="Next payday"><input id="payday" type="date" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
      <p className="muted" style={{ gridColumn: "1 / -1" }}>{monthly ? <>About <b>{money(perCheck(monthly, freq))}</b> per paycheck: a year of income over {freq === "weekly" ? 52 : 26} paydays.</> : "Use your take-home pay."}</p>
      {!same && <button type="submit" className="primary" style={{ gridColumn: "1 / -1", justifySelf: "start" }} disabled={!ok}>{pay ? "Update paycheck" : "Save paycheck"}</button>}
    </form>
  );
}

function PayCard({ s, c, side, next, soon }: { s: Ctx["s"]; c: Check; side: Schedule[]; next: boolean; soon: boolean }) {
  const extra = side.reduce((x, y) => x + y.amount, 0);
  return (
    <article className={"paycheck" + (next ? " next" : "")}>
      <header><h3>{fmtDayLong(c.date)}</h3><span className="num">{money(c.amount)}</span></header>
      <i className="split-bar"><i style={{ width: (c.total / c.amount) * 100 + "%" }} /></i>
      {c.items.map((i) => (
        <div className="take" key={i.bill.id + i.due}>
          <span>{billName(s, i.bill)}<small>{i.goal ? `for ${fmtMonthShort(i.due.slice(0, 7))}` : `due ${fmtDay(i.due)}`}{i.done ? ", fully covered" : ""}</small></span><span className="num">{money(i.amount)}</span>
        </div>
      ))}
      {!c.items.length && <p className="muted">Nothing to set aside.</p>}
      <div className="sum"><span>Set aside</span><span className="num">{money(c.total)}</span></div>
      <div className="take"><span>Left for everything else</span><span className="num">{money(c.left)}</span></div>
      {extra > 0 && <div className="extra">
        {side.map((x) => <div className="take" key={x.id}><span>{x.payee}<small>side money, expected</small></span><span className="num">+{money(x.amount)}</span></div>)}
        <div className="take"><span>Left if it all comes in</span><b className="num">{money(c.left + extra)}</b></div>
      </div>}
      {next && <>
        <div className="row">
          <button type="button" className={soon ? "primary" : ""} onClick={() => getPaid(true)}>I got paid</button>
          <button type="button" className="ghost" onClick={() => getPaid(false)}>Pay is already in Activity</button>
        </div>
        <small>Both put these amounts into your envelopes. “I got paid” also records the paycheck.</small>
      </>}
    </article>
  );
}

function SideMoney({ ctx: { s, today }, pay }: { ctx: Ctx; pay: Schedule }) {
  const weeks = useMemo(() => payWeeks(pay, today, 9), [pay, today]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState<Cents | null>(0);
  const [week, setWeek] = useState("");
  const [moving, setMoving] = useState(false);
  const v = useMemo(() => computeBudget(s, monthOf(today)).months[monthOf(today)], [s, today]);
  const bin = s.cats.find((c) => c.side);
  const have = bin ? v.cats[bin.id]?.available ?? 0 : 0;
  const list = s.schedules.filter((x) => x.side).sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : 0));
  const to = weeks.some((w) => w.to === week) ? week : weeks[0]?.to ?? today;
  const names = [...new Set(s.txs.filter((t) => t.memo === "Side money").map((t) => t.payee).concat(list.map((x) => x.payee)))];
  const label = (w: Week, i: number) => `${i === 0 && w.from <= today ? "This week: " : ""}${w.from === w.to ? fmtDay(w.to) : `${fmtDay(w.from)} to ${fmtDay(w.to)}`}`;
  const weekOf = (d: string) => { const i = weeks.findIndex((w) => d >= w.from && d <= w.to); return i < 0 ? (d < today ? `Expected by ${fmtDay(d)}` : `Week ending ${fmtDay(d)}`) : label(weeks[i], i); };
  const ok = !!name.trim() && !!amount && amount > 0;
  return (
    <section id="side">
      <header className="sub"><h2>Side money</h2><span className="num">{money(have)} in the bin</span></header>
      <p className="muted" style={{ margin: "10px 0 4px" }}>For extra income that changes week to week. It’s kept apart from your paycheck, and only goes toward a bill if you move it there.</p>
      {list.map((x) => (
        <div className="line side-line" key={x.id}>
          <span className="what"><b>{x.payee}</b><small>{weekOf(x.next)}</small></span>
          <SideAmount x={x} />
          <button type="button" onClick={() => enterDue([x.id])}>Got it</button>
          <button type="button" className="ghost square" aria-label={`Remove ${x.payee}`} onClick={() => deleteSchedule(x.id)}><Icon name="close" /></button>
        </div>
      ))}
      <form className="side-form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; addSide(name.trim(), amount, to); setName(""); setAmount(0); }}>
        <Field label="Where from"><input id="side-name" list="side-names" autoComplete="off" value={name} placeholder="Vinted, UGC gig" onChange={(e) => setName(e.target.value)} /><datalist id="side-names">{names.map((n) => <option key={n} value={n} />)}</datalist></Field>
        <Field label="Amount"><Amount id="side-amount" value={amount} onChange={setAmount} /></Field>
        <Field label="Which week"><select id="side-week" value={to} onChange={(e) => setWeek(e.target.value)}>{weeks.map((w, i) => <option key={w.to} value={w.to}>{label(w, i)}</option>)}</select></Field>
        <button type="submit" className="primary" disabled={!ok}>Add side money</button>
      </form>
      {list.length > 0 && <small>Tap “Got it” when the money arrives. If the amount changed, correct it first.</small>}
      {bin && have > 0 && <div className="row" style={{ marginTop: 12 }}><button type="button" onClick={() => setMoving(true)}>Move side money to a bill or envelope</button></div>}
      {moving && bin && <MoveDialog s={s} v={v} id={bin.id} onClose={() => setMoving(false)} />}
    </section>
  );
}

function SideAmount({ x }: { x: Schedule }) {
  const [n, setN] = useState<Cents | null>(x.amount);
  useEffect(() => setN(x.amount), [x.amount]);
  return <Amount className="num" aria-label={`Amount from ${x.payee}`} value={n} onChange={setN}
    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
    onBlurCapture={() => { if (n && n > 0) { if (n !== x.amount) setSide(x.id, n); } else setN(x.amount); }} />;
}

function BillRow({ c, bill, ctx }: { c: Category; bill?: Schedule; ctx: Ctx }) {
  const cost = bill ? -bill.amount : c.target && c.target.kind !== "by" ? c.target.amount : 0;
  const due = bill?.day ?? 0;
  const [amount, setAmount] = useState<Cents | null>(cost);
  const [day, setDay] = useState(due);
  // Follow changes made elsewhere, such as Undo.
  const saved = [bill?.id, cost, due].join();
  const [was, setWas] = useState(saved);
  if (was !== saved) { setWas(saved); setAmount(cost); setDay(due); }
  const name = bill ? billName(ctx.s, bill) : c.name;
  const monthly = !bill || bill.freq === "monthly";
  const save = (a: Cents | null, d: number) => {
    if (a === null || a < 0) return;
    if (a !== cost || (a && d !== due)) setBill(bill?.id, c.id, a, d);
  };
  const close = bill && daysBetween(ctx.today, bill.next) <= 7;
  return (
    <div className="bill">
      <span className="what"><b>{c.name}</b>
        {bill ? <small>{name !== c.name ? name + ", " : ""}{bill.next < ctx.today ? "was due" : "next"} {fmtDay(bill.next)}{FREQ[bill.freq] && ", " + FREQ[bill.freq]} <button type="button" className="link" aria-label={`Edit ${name}`} onClick={() => ctx.open({ schedule: bill })}>Edit</button></small>
          : c.target?.kind === "by" ? <small>Saving up for {money(c.target.amount)}</small> : amount && amount > 0 ? <small>Set aside through the month</small> : null}
        {(amount === null || amount < 0) && <small className="up">Not a cost, so not saved</small>}
      </span>
      <Amount className="num" aria-label={`Cost of ${name}`} value={amount} onChange={setAmount}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onBlurCapture={() => save(amount, day)} />
      {monthly ? <DueDay none aria-label={`Due day of ${name}`} value={day} onChange={(d) => { setDay(d); save(amount, d); }} /> : <span className="num">{fmtDay(bill.next)}</span>}
      <span className="row">{close && <>
        <button type="button" onClick={() => payBill(bill.id)}>Mark paid</button>
        <button type="button" className="ghost" title="Move to the next due date without a payment" onClick={() => skipDue(bill.id)}>Skip</button>
      </>}</span>
    </div>
  );
}

function NewBill() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState<Cents | null>(0);
  const [day, setDay] = useState(1);
  if (!open) return <button type="button" className="link" onClick={() => setOpen(true)}>Add a bill</button>;
  return (
    <form className="pay-form" style={{ marginTop: 14 }} onSubmit={(e) => {
      e.preventDefault();
      if (!name.trim() || !amount || amount < 0) return;
      addBill(name.trim(), amount, day);
      setName(""); setAmount(0); setOpen(false);
    }}>
      <Field label="Bill"><input id="bill-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Cost each month"><Amount id="bill-cost" value={amount} onChange={setAmount} /></Field>
      <Field label="Due day"><DueDay id="bill-day" value={day} onChange={setDay} /></Field>
      <div className="row"><button type="submit" className="primary" disabled={!name.trim() || !amount || amount < 0}>Add bill</button><button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}
