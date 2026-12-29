import { useMemo, useState } from "react";
import { assign, assignMany, canSchedule, enterDue, payBill, putCost, skipDue, unpayBill } from "../actions";
import type { Budget, CatMonth, MonthView } from "../engine/budget";
import { addMonths, nextDate, fmtDay, fmtMonth, fmtMonthShort, monthOf } from "../engine/dates";
import { forecast } from "../engine/forecast";
import { evalAmount, money, money0, plain } from "../engine/money";
import { billStates, isBill, payPlan, type BillState, type PayPlan } from "../engine/paycheck";
import { billsOf, dueMonth, needed, planFunding, type Changes } from "../engine/targets";
import { CARD_GROUP, uid, type Category, type Cents, type State } from "../engine/types";
import { edit } from "../store";
import type { Ctx } from "./App";
import { Amount, Dialog, DueDay, Field, Icon } from "./bits";
import { CategoryDialog, GroupDialog, MoveDialog } from "./CategoryDialog";

export function Plan({ ctx, month, setMonth, budget, loose }: {
  ctx: Ctx; month: string; setMonth: (m: string) => void; budget: Budget; loose: number;
}) {
  const { s, today, go } = ctx;
  const v = budget.months[month] ?? empty(s, month);
  const [cat, setCat] = useState<string | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [move, setMove] = useState<string | null>(null);
  const [auto, setAuto] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [onlyShort, setOnlyShort] = useState(false);
  const f = useMemo(() => forecast(s, today, 60, { everyday: true }), [s, today]);
  const due = s.schedules.filter((x) => x.next <= today && !isBill(s, x)); // bills have their own list
  const states = useMemo(() => billStates(s, month, today), [s, month, today]);
  const over = s.cats.filter((c) => (v.cats[c.id]?.available ?? 0) < 0);
  const short = s.cats.reduce((x, c) => x + (c.hidden ? 0 : needed(s, c, v)), 0);
  const pays = useMemo(() => payPlan(s, today), [s, today]);
  const overBy = over.reduce((x, c) => x - v.cats[c.id].available, 0);
  const isNow = month === monthOf(today);

  return (
    <>
      <section className="band">
        <div className="months">
          <button type="button" className="square" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><Icon name="left" /></button>
          <h1>{fmtMonth(month)}</h1>
          <button type="button" className="square" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><Icon name="right" /></button>
          {!isNow && <button type="button" className="on-blue plain" onClick={() => setMonth(monthOf(today))}>Today</button>}
        </div>
        <div className="figures">
          <div>
            <p className="big num">{money(v.rta)}</p>
            <p>{v.rta > 0 ? "ready to assign" : v.rta < 0 ? "more assigned than you have. Take some back from an envelope." : "Every dollar has a job"}</p>
          </div>
          <button type="button" className="hot" onClick={() => setAuto(true)}>{v.rta > 0 ? "Assign money" : "Adjust plan"}</button>
          <a className="low" href="#forecast">
            <span>Lowest cash in the next 60 days</span>
            <b className="num">{money0(f.low.value)} on {fmtDay(f.low.date)}</b>
          </a>
        </div>
      </section>

      <div className="page">
        {isNow && due.length > 0 && (
          <section className="notice">
            <p><b>{due.length === 1 ? "1 scheduled item is due" : `${due.length} scheduled items are due`}</b></p>
            {due.map((x) => (
              <div key={x.id} className="line">
                <span>{x.payee} <small>{fmtDay(x.next)}</small></span><span className="num">{money(x.amount)}</span>
                <button type="button" onClick={() => enterDue([x.id])}>Enter</button><button type="button" className="ghost" onClick={() => skipDue(x.id)}>Skip</button>
              </div>
            ))}
            {due.length > 1 && <button type="button" className="link" onClick={() => enterDue(due.map((x) => x.id))}>Enter all</button>}
          </section>
        )}
        <div className="chips">
          {loose > 0 && <button type="button" onClick={() => go("activity", { loose: true })}><Icon name="warn" />{loose === 1 ? "1 transaction needs" : `${loose} transactions need`} a category</button>}
          {over.length > 1 && v.rta >= overBy && <button type="button" onClick={() => assignMany(month, Object.fromEntries(over.map((c) => [c.id, -v.cats[c.id].available])), "Covered from ready to assign")}><Icon name="warn" />Cover {over.length} overspent envelopes, {money(overBy)}</button>}
          {over.length > 0 && !(over.length > 1 && v.rta >= overBy) && <button type="button" onClick={() => setMove(over[0].id)}><Icon name="warn" />Cover {over[0].name}, {money(-v.cats[over[0].id].available)} over{over.length > 1 ? ` (and ${over.length - 1} more)` : ""}</button>}
          {short > 0 && <button type="button" aria-pressed={onlyShort} onClick={() => setOnlyShort(!onlyShort)}>{money0(short)} still to set aside</button>}
          {short === 0 && onlyShort && <button type="button" aria-pressed onClick={() => setOnlyShort(false)}>Show all envelopes</button>}
        </div>

        {states.length > 0 && <BillChecks list={states} today={today} />}

        <div className="plan" role="table" aria-label={"Plan for " + fmtMonth(month)}>
          <div className="plan-row head" role="row">
            <span role="columnheader">Envelope</span><span role="columnheader">Assigned</span><span role="columnheader" className="act">Activity</span><span role="columnheader">Available</span>
          </div>
          {s.groups.map((g) => {
            const list = s.cats.filter((c) => c.groupId === g.id && !c.hidden);
            const shown = onlyShort ? list.filter((c) => needed(s, c, v) > 0 || (v.cats[c.id]?.available ?? 0) < 0) : list;
            if (onlyShort && !shown.length) return null;
            const sum = (k: "assigned" | "activity" | "available") => list.reduce((x, c) => x + (v.cats[c.id]?.[k] ?? 0), 0);
            return (
              <div key={g.id} role="rowgroup">
                <div className="plan-row group" role="row">
                  <span role="cell"><button type="button" className="text" onClick={() => setGroup(g.id)}>{g.name}</button></span>
                  <span role="cell" className="num">{money0(sum("assigned"))}</span>
                  <span role="cell" className="num act">{money0(sum("activity"))}</span>
                  <span role="cell" className="num">{money0(sum("available"))}</span>
                </div>
                {shown.map((c) => (
                  <Row key={c.id + month} c={c} bills={states.filter((b) => b.catId === c.id)} v={v} st={status(s, c, v, today, pays)} onOpen={() => setCat(c.id)} onMove={() => setMove(c.id)}
                    onActivity={() => go("activity", c.cardId ? { accountId: c.cardId, month } : { catId: c.id, month })} />
                ))}
                {g.id !== CARD_GROUP && !onlyShort && <button type="button" className="link add-cat" onClick={() => setAdding(g.id)}>Add envelope</button>}
              </div>
            );
          })}
        </div>
        <p className="foot">
          <button type="button" className="link" onClick={() => setAdding("")}>Add group</button>
          {s.cats.some((c) => c.hidden) && <> Hidden: {s.cats.filter((c) => c.hidden).map((c) => <button type="button" className="link" key={c.id} onClick={() => setCat(c.id)}>{c.name}</button>)}</>}
        </p>
      </div>

      {cat && s.cats.some((c) => c.id === cat) && <CategoryDialog ctx={ctx} id={cat} v={v} onClose={() => setCat(null)} onMove={() => { setCat(null); setMove(cat); }} />}
      {group && s.groups.some((g) => g.id === group) && <GroupDialog s={s} id={group} onClose={() => setGroup(null)} />}
      {move && <MoveDialog key={move} s={s} v={v} id={move} onClose={() => setMove(null)} />}
      {auto && <AutoDialog s={s} v={v} budget={budget} onClose={() => setAuto(false)} />}
      {adding !== null && <AddDialog bills={canSchedule(s)} groupId={adding} onClose={() => setAdding(null)} />}
    </>
  );
}

const empty = (s: State, month: string): MonthView => ({
  month, income: 0, assigned: 0, spent: 0, base: 0, rta: 0, cashOver: 0, uncategorized: 0,
  cats: Object.fromEntries(s.cats.map((c) => [c.id, { carry: 0, assigned: 0, activity: 0, available: 0, cashOver: 0, creditOver: 0 }])),
});

interface Status { text: string; more?: string; tone: "good" | "warn" | "bad" | "none"; fill: number; meter: boolean }
/** One line of news about an envelope. A bill says the same here as it does on Paydays. */
function status(s: State, c: Category, v: MonthView, today: string, pays: PayPlan | null): Status {
  const bills = billsOf(s, c.id), now = monthOf(today), has = Math.max(0, v.cats[c.id].available);
  const upcoming = v.month < now ? undefined : pays?.checks.filter((k) => v.month === now || monthOf(k.date) === v.month);
  const share = (v.month === now ? upcoming?.slice(0, 1) : upcoming)?.flatMap((k) => k.items).filter((i) => i.bill.catId === c.id).reduce((x, i) => x + i.amount, 0) ?? 0;
  const more = !share ? undefined : v.month === now ? `${money(share)} from your ${fmtDay(upcoming![0].date)} paycheck` : `${money(share)} from this month’s paychecks`;
  if (!bills.length) return { ...targetStatus(s, c, v), more, meter: !!c.target };
  const paid = s.txs.filter((t) => t.bill && t.catId === c.id && monthOf(t.date) === v.month).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const done = paid ? `Paid ${fmtDay(paid.date)}` : "";
  if (v.month < now) return { text: done, tone: v.cats[c.id].available < 0 ? "bad" : has ? "good" : "none", fill: 0, meter: false };
  // The first due date in this month, or the next one after it.
  const dues = bills.map((x) => {
    let d = x.next;
    for (let n: string | null = d; n && monthOf(d) < v.month; n = nextDate(d, x.freq, x.day)) d = n;
    return { x, d };
  }).sort((a, b) => (a.d < b.d ? -1 : 1));
  const { x, d } = dues[0];
  const cost = -x.amount, late = d < today, short = pays?.shorts.find((y) => y.bill.id === x.id && y.due === d);
  const text = `${done ? done + ", next " : ""}${money(cost)} ${late ? "was due" : "due"} ${fmtDay(d)}`;
  if (v.cats[c.id].available < 0) return { text: `Overspent. ${text}`, more, tone: "bad", fill: 1, meter: true };
  return { text, more: has >= cost ? "Fully set aside" : short ? `${money(short.amount)} short` : more, tone: has >= cost ? "good" : short ? "warn" : has ? "good" : "none", fill: Math.min(1, has / cost), meter: true };
}

function targetStatus(s: State, c: Category, v: MonthView): { text: string; tone: "good" | "warn" | "bad" | "none"; fill: number } {
  const r = v.cats[c.id];
  if (r.available < 0) return { text: r.creditOver && !r.cashOver ? "Overspent on a card" : "Overspent", tone: "bad", fill: 1 };
  const t = c.target, n = needed(s, c, v);
  if (!t) return { text: "", tone: r.available ? "good" : "none", fill: 0 };
  if (t.kind === "by") {
    const due = dueMonth(c, v.month);
    const when = due ? ` by ${fmtMonthShort(due)} ${due.slice(0, 4) !== v.month.slice(0, 4) ? due.slice(0, 4) : ""}`.trimEnd() : "";
    return { text: n ? `${money0(n)} more this month, ${money0(t.amount)}${when}` : `${money0(r.available)} of ${money0(t.amount)}${when}`, tone: n ? "warn" : "good", fill: Math.min(1, r.available / t.amount) };
  }
  const have = t.kind === "monthly" ? r.assigned : r.carry + r.assigned;
  return { text: n ? `${money0(n)} more needed` : r.activity < 0 ? `${money0(-r.activity)} spent` : "Funded", tone: n ? "warn" : r.available ? "good" : "none", fill: Math.min(1, Math.max(0, have / t.amount)) };
}

function Row({ c, bills, v, st, onOpen, onMove, onActivity }: { c: Category; bills: BillState[]; v: MonthView; st: Status; onOpen: () => void; onMove: () => void; onActivity: () => void }) {
  const r: CatMonth = v.cats[c.id];
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const n = text.trim() ? evalAmount(text) : 0;
    if (n !== null && n !== r.assigned) assign(v.month, c.id, n);
    setText(null);
  };
  return (
    <div className="plan-row" role="row">
      <span role="cell">
        <span className="named">{bills.length > 0 && <PaidMark list={bills} />}<button type="button" className="text name" onClick={onOpen}>{c.name}</button></span>
        {st.text && <small>{st.text}</small>}
        {st.more && <small className={st.tone === "warn" && !c.target ? "short" : ""}>{st.more}</small>}
        {st.meter && <i className={"meter " + st.tone}><i style={{ width: st.fill * 100 + "%" }} /></i>}
      </span>
      <span role="cell">
        <input className="num assign" inputMode="decimal" autoComplete="off" aria-label={`Assigned to ${c.name}`}
          value={text ?? money(r.assigned)}
          onFocus={(e) => { setText(r.assigned ? plain(r.assigned) : ""); const el = e.target; setTimeout(() => el.select(), 0); }}
          onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setText(null); const el = e.currentTarget; setTimeout(() => el.blur(), 0); }
            if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const all = [...document.querySelectorAll<HTMLInputElement>(".assign")];
              const next = all[all.indexOf(e.currentTarget) + (e.key === "ArrowUp" ? -1 : 1)];
              if (next) next.focus(); else e.currentTarget.blur();
            }
          }} />
      </span>
      <span role="cell" className="act"><button type="button" className="text num" onClick={onActivity} aria-label={`${c.name} activity ${money(r.activity)}`}>{money(r.activity)}</button></span>
      <span role="cell"><button type="button" className={"pill num " + st.tone} onClick={onMove} aria-label={`${c.name}: ${money(r.available)} available${st.tone === "bad" ? ", overspent" : ""}. Move money`}>{money(r.available)}</button></span>
    </div>
  );
}

/** One bill, tapped to change whether it is paid. */
export const CheckRow = ({ b, today }: { b: BillState; today: string }) => (
  <button type="button" className={"check-row " + (b.tx ? "on" : "off")} aria-pressed={!!b.tx} disabled={!b.can} onClick={() => flip(b)}>
    <Dot on={!!b.tx} />
    <span className="what"><b>{b.name}</b><small>{b.tx ? `Paid ${fmtDay(b.tx.date)}, for ${fmtDay(b.due)}` : `${b.due < today ? "Was due" : "Due"} ${fmtDay(b.due)}`}</small></span>
    <span className="num">{money(b.amount)}</span>
    <span className="state">{b.tx ? "Paid" : "Unpaid"}</span>
  </button>
);
const flip = (b: BillState) => (b.tx ? unpayBill(b.tx.id) : payBill(b.id));
const Dot = ({ on }: { on: boolean }) => <i className={"dot " + (on ? "on" : "off")}>{on && <Icon name="check" />}</i>;

/** The mark by an envelope's name. Green once everything it pays this month is paid. */
function PaidMark({ list }: { list: BillState[] }) {
  const on = list.every((b) => b.tx), b = list[0];
  if (list.length > 1 || !b.can) return <span className="paid-mark" role="img" aria-label={on ? "Paid" : "Unpaid"}><Dot on={on} /></span>;
  return <button type="button" className="paid-mark" aria-pressed={on} aria-label={`${b.name} paid`} title={on ? "Paid. Tap to undo" : "Unpaid. Tap when you’ve paid it"} onClick={() => flip(b)}><Dot on={on} /></button>;
}

function BillChecks({ list, today }: { list: BillState[]; today: string }) {
  const paid = list.filter((b) => b.tx), left = list.filter((b) => !b.tx);
  const owed = left.reduce((x, b) => x + b.amount, 0);
  return (
    <section className="bill-checks" aria-label="Bills, paid and unpaid">
      <header className="sub"><h2>Bills</h2><span className="num">{paid.length} of {list.length} paid{owed ? `, ${money(owed)} to go` : ""}</span></header>
      {[...left, ...paid].map((b) => <CheckRow key={b.id + b.due} b={b} today={today} />)}
      {list.some((b) => b.can) && <small>Tap a bill when you’ve paid it. Tap it again to undo.</small>}
    </section>
  );
}

function AutoDialog({ s, v, budget, onClose }: { s: State; v: MonthView; budget: Budget; onClose: () => void }) {
  const fund = planFunding(s, v);
  const diff = (want: (c: Category) => number): Changes =>
    Object.fromEntries(s.cats.filter((c) => !c.hidden).map((c) => [c.id, want(c) - v.cats[c.id].assigned] as const).filter(([, n]) => n));
  const past = [1, 2, 3].map((i) => budget.months[addMonths(v.month, -i)]).filter(Boolean);
  const last = past[0];
  const options: [string, string, Changes, string][] = [
    ["Fund what matters first", fund.total ? `Covers overspending, then targets, starting with the bills due soonest.${fund.short ? ` ${money0(fund.short)} will still be short.` : ""}` : "Nothing needs funding, or there is no money to assign.", fund.add, "Targets funded"],
    ["Same as last month", "Match what you assigned last month.", last ? diff((c) => last.cats[c.id]?.assigned ?? 0) : {}, "Copied last month"],
    ["What you usually spend", "Average spending over the last three months.", past.length ? diff((c) => (c.cardId ? v.cats[c.id].assigned : Math.max(0, Math.round(-past.reduce((x, m) => x + (m.cats[c.id]?.activity ?? 0), 0) / past.length)))) : {}, "Assigned your average"],
    ["Start this month over", "Take back everything assigned this month.", diff(() => 0), "Month cleared"],
  ];
  return (
    <Dialog title={v.rta >= 0 ? `${money(v.rta)} to assign` : `${money(-v.rta)} over-assigned`} onClose={onClose}>
      <div className="options">
        {options.map(([name, text, add, done]) => {
          const n = Object.values(add).reduce((x, y) => x + y, 0);
          return (
            <button type="button" key={name} disabled={!Object.keys(add).length} onClick={() => { assignMany(v.month, add, done); onClose(); }}>
              <b>{name}</b><span className="num">{n > 0 ? "+" : ""}{money(n)}</span><small>{text}</small>
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}

function AddDialog({ groupId, bills, onClose }: { groupId: string; bills: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState<Cents | null>(0);
  const [day, setDay] = useState(0);
  return (
    <Dialog title={groupId ? "Add envelope" : "Add group"} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n || cost === null || cost < 0) return;
        edit((s) => { if (groupId) { const id = uid(); s.cats.push({ id, groupId, name: n }); if (cost) putCost(s, undefined, id, cost, day); } else s.groups.push({ id: uid(), name: n }); }, `${n} added`);
        onClose();
      }}>
        <Field label="Name"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {groupId && bills && <div className="two">
          <Field label="Cost each month (optional)"><Amount value={cost} onChange={setCost} /></Field>
          <Field label="Due day"><DueDay none value={day} onChange={setDay} /></Field>
        </div>}
        {groupId && <small>It shows up on Paydays too, so you only enter it once.</small>}
        <footer><button type="submit" className="primary" disabled={!name.trim() || cost === null || cost < 0}>Add</button></footer>
      </form>
    </Dialog>
  );
}
