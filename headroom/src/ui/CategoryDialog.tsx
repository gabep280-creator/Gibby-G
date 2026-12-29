import { useState } from "react";
import { canSchedule, mergeCategory, moveMoney, putCost, shift } from "../actions";
import { computeBudget, type MonthView } from "../engine/budget";
import { fmtMonthShort } from "../engine/dates";
import { money, money0 } from "../engine/money";
import { monthRange } from "../engine/reports";
import { billsOf, needed, sources } from "../engine/targets";
import { CARD_GROUP, type Cents, type State, type Target } from "../engine/types";
import { edit } from "../store";
import type { Ctx } from "./App";
import { Amount, CatOptions, Dialog, DueDay, Field, Icon, Seg } from "./bits";

export function CategoryDialog({ ctx: { s, go }, id, v, onClose, onMove }: { ctx: Ctx; id: string; v: MonthView; onClose: () => void; onMove: () => void }) {
  const c = s.cats.find((x) => x.id === id)!;
  const r = v.cats[id];
  const bills = billsOf(s, id);
  const [name, setName] = useState(c.name);
  const [kind, setKind] = useState<Target["kind"] | "none" | "bill">(bills.length ? "bill" : c.target?.kind ?? "none");
  const [amount, setAmount] = useState<Cents | null>(bills.length ? -bills[0].amount : c.target?.amount ?? 0);
  const [day, setDay] = useState(bills[0]?.day ?? 1);
  const t = c.target?.kind === "by" ? c.target : undefined;
  const [due, setDue] = useState(t?.due ?? "");
  const [every, setEvery] = useState(t?.every ?? 0);
  const [group, setGroup] = useState(c.groupId);
  const [deleting, setDeleting] = useState(false);
  const [into, setInto] = useState("");
  const months = monthRange(v.month, 6);
  const b = computeBudget(s, v.month);
  const spent = months.map((m) => Math.max(0, -(b.months[m]?.cats[id]?.activity ?? 0)));
  const max = Math.max(...spent, 1);
  const used = s.txs.some((x) => x.catId === id || x.splits?.some((p) => p.catId === id)) || s.schedules.some((x) => x.catId === id) || Object.values(s.assigned).some((a) => a[id]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const target: Target | undefined = kind === "none" || kind === "bill" || !amount || amount < 0 ? undefined
      : kind === "by" ? { kind, amount, ...(due ? { due } : {}), ...(due && every ? { every } : {}) } : { kind, amount };
    edit((d) => {
      const x = d.cats.find((x) => x.id === id)!;
      const old = x.name;
      x.name = name.trim() || x.name;
      for (const y of d.schedules) if (y.catId === id && y.payee === old) y.payee = x.name;
      if (kind === "bill") { if (bills.length < 2 && amount !== null && amount >= 0) putCost(d as State, bills[0]?.id, id, amount, day); }
      else {
        // It is no longer a bill, so the paychecks stop treating it as one.
        if (bills.length) d.schedules = d.schedules.filter((y) => !bills.some((b) => b.id === y.id));
        if (target) x.target = target; else delete x.target;
      }
      if (x.groupId !== group) { x.groupId = group; d.cats = [...d.cats.filter((y) => y.id !== id), x]; }
    }, `${name.trim() || c.name} saved`);
    onClose();
  };

  return (
    <Dialog title={c.name} onClose={onClose}>
      <div className="stats">
        <div><small>Carried in</small><b className="num">{money(r.carry)}</b></div>
        <div><small>Assigned</small><b className="num">{money(r.assigned)}</b></div>
        <div><small>Activity</small><b className="num">{money(r.activity)}</b></div>
        <div><small>Available</small><b className="num">{money(r.available)}</b></div>
      </div>
      <div className="row">
        <button type="button" onClick={onMove}>Move money</button>
        <button type="button" onClick={() => go("activity", c.cardId ? { accountId: c.cardId } : { catId: id })}>See transactions</button>
        <button type="button" className="square" aria-label="Move up" onClick={() => edit((d) => shift(d.cats, id, -1, (x) => x.groupId === c.groupId && !x.hidden))}><Icon name="up" /></button>
        <button type="button" className="square" aria-label="Move down" onClick={() => edit((d) => shift(d.cats, id, 1, (x) => x.groupId === c.groupId && !x.hidden))}><Icon name="down" /></button>
      </div>
      {!c.cardId && spent.some(Boolean) && (
        <div className="mini" role="img" aria-label={"Spent per month: " + months.map((m, i) => `${fmtMonthShort(m)} ${money0(spent[i])}`).join(", ")}>
          {months.map((m, i) => <div key={m}><span className="num">{spent[i] ? money0(spent[i]) : ""}</span><i style={{ height: 2 + (spent[i] / max) * 54 }} /><small>{fmtMonthShort(m)}</small></div>)}
        </div>
      )}
      <form onSubmit={save}>
        {!c.cardId && <div className="two">
          <Field label="Name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Group"><select value={group} onChange={(e) => setGroup(e.target.value)}>{s.groups.filter((g) => g.id !== CARD_GROUP).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
        </div>}
        <fieldset>
          <legend>What it’s for</legend>
          <Seg label="Target type" value={kind} onChange={setKind}
            options={c.cardId ? [["none", "None"], ["monthly", "Set aside"]] : [["none", "None"], ...(canSchedule(s) ? [["bill", "Bill"] as ["bill", string]] : []), ["monthly", "Set aside"], ["refill", "Refill to"], ["by", "Save up"]]} />
          <small>{{ none: "No target. Assign whatever you like.", bill: "Has a due date. The same bill as on Paydays: change it in either place.", monthly: "Add this much every month, even if some is left over.", refill: "Top up to this much each month. Leftovers count toward it.", by: "Reach this total, spread evenly over the months until it’s due." }[kind]}</small>
          {kind === "bill" && (bills.length > 1 ? <p className="muted">This envelope pays {bills.length} bills. Change them on Paydays, under “Income and bills”.</p> : <div className="two">
            <Field label="Cost"><Amount value={amount} onChange={setAmount} /></Field>
            {(!bills[0] || bills[0].freq === "monthly") && <Field label="Due day"><DueDay value={day} onChange={setDay} /></Field>}
          </div>)}
          {kind !== "none" && kind !== "bill" && (
            <div className="two">
              <Field label={kind === "by" ? "Total" : "Each month"}><Amount value={amount} onChange={setAmount} /></Field>
              {kind === "by" && <Field label="Needed by (optional)"><input type="month" value={due} placeholder="YYYY-MM" pattern="\d{4}-\d{2}" onChange={(e) => setDue(e.target.value)} /></Field>}
              {kind === "by" && due && (
                <Field label="Repeats"><select value={every} onChange={(e) => setEvery(Number(e.target.value))}>
                  <option value={0}>Never</option><option value={3}>Every 3 months</option><option value={6}>Every 6 months</option><option value={12}>Every year</option>
                </select></Field>
              )}
            </div>
          )}
          {(c.target || bills.length > 0) && needed(s, c, v) > 0 && <small>Needs {money(needed(s, c, v))} more this month.</small>}
        </fieldset>
        <footer>
          {!c.cardId && <>
            <button type="button" className="ghost" onClick={() => { edit((d) => { const x = d.cats.find((x) => x.id === id)!; if (x.hidden) delete x.hidden; else x.hidden = true; }, c.hidden ? "Envelope shown" : "Envelope hidden"); onClose(); }}>{c.hidden ? "Show" : "Hide"}</button>
            <button type="button" className="ghost danger" onClick={() => { if (used) setDeleting(true); else { edit((d) => { d.cats = d.cats.filter((x) => x.id !== id); }, "Envelope deleted"); onClose(); } }}>Delete</button>
          </>}
          <button type="submit" className="primary" disabled={amount === null}>Save</button>
        </footer>
      </form>
      {deleting && (
        <div className="notice">
          <Field label="Move its money and history to"><select value={into} onChange={(e) => setInto(e.target.value)}>
            <option value="">Choose an envelope</option><CatOptions s={{ ...s, cats: s.cats.filter((x) => x.id !== id) }} income={false} />
          </select></Field>
          <button type="button" className="danger" disabled={!into} onClick={() => { mergeCategory(id, into); onClose(); }}>Delete envelope</button>
        </div>
      )}
    </Dialog>
  );
}

export function GroupDialog({ s, id, onClose }: { s: State; id: string; onClose: () => void }) {
  const g = s.groups.find((x) => x.id === id)!;
  const [name, setName] = useState(g.name);
  const empty = !s.cats.some((c) => c.groupId === id);
  return (
    <Dialog title={g.name} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) edit((d) => { d.groups.find((x) => x.id === id)!.name = name.trim(); }); onClose(); }}>
        <Field label="Name" hint={empty ? undefined : "A group can be deleted once its envelopes are moved or deleted."}><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <footer>
          <button type="button" className="square" aria-label="Move group up" onClick={() => edit((d) => shift(d.groups, id, -1))}><Icon name="up" /></button>
          <button type="button" className="square" aria-label="Move group down" onClick={() => edit((d) => shift(d.groups, id, 1))}><Icon name="down" /></button>
          {empty && <button type="button" className="ghost danger" onClick={() => { edit((d) => { d.groups = d.groups.filter((x) => x.id !== id); }, "Group deleted"); onClose(); }}>Delete</button>}
          <button type="submit" className="primary">Save</button>
        </footer>
      </form>
    </Dialog>
  );
}

const POOL = "";
export function MoveDialog({ s, v, id, onClose }: { s: State; v: MonthView; id: string; onClose: () => void }) {
  const c = s.cats.find((x) => x.id === id)!;
  const have = v.cats[id].available;
  const over = have < 0;
  const best = sources(s, v, id);
  const [into, setInto] = useState(over || have === 0);
  const [other, setOther] = useState(over ? (v.rta >= -have ? POOL : best.find((b) => b.spare >= -have)?.cat.id ?? best[0]?.cat.id ?? POOL) : POOL);
  const [amount, setAmount] = useState<Cents | null>(Math.abs(have));
  const otherHas = other === POOL ? v.rta : v.cats[other]?.available ?? 0;
  const tooMuch = amount !== null && amount > (into ? otherHas : have);
  return (
    <Dialog title={over ? `Cover ${c.name}` : `Move money: ${c.name}`} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!amount || amount < 0) return;
        moveMoney(v.month, into ? other || null : id, into ? id : other || null, amount);
        onClose();
      }}>
        <p>{over ? <>{money(-have)} overspent. {v.cats[id].creditOver ? "What you don’t cover becomes card debt." : "What you don’t cover comes out of next month."}</> : <>{money(have)} available.</>}</p>
        {!over && <Seg label="Direction" value={into ? "in" : "out"} onChange={(x) => setInto(x === "in")} options={[["out", "Take out"], ["in", "Put in"]]} />}
        <div className="two">
          <Field label="Amount"><Amount autoFocus value={amount} onChange={setAmount} /></Field>
          <Field label={into ? "From" : "To"}>
            <select value={other} onChange={(e) => setOther(e.target.value)}>
              <option value={POOL}>Ready to assign ({money0(v.rta)})</option>
              {into && best.map((b) => <option key={b.cat.id} value={b.cat.id}>{b.cat.name} ({money0(b.spare)})</option>)}
              {!into && s.cats.filter((x) => x.id !== id && !x.hidden).map((x) => <option key={x.id} value={x.id}>{x.name}{x.cardId ? " payment" : ""} ({money0(v.cats[x.id].available)})</option>)}
            </select>
          </Field>
        </div>
        {tooMuch && <p className="error"><Icon name="warn" /> That’s more than {into ? "it" : c.name} has ({money(into ? otherHas : have)}).</p>}
        <footer><button type="submit" className="primary" disabled={!amount || amount < 0}>{over ? "Cover it" : "Move money"}</button></footer>
      </form>
    </Dialog>
  );
}
