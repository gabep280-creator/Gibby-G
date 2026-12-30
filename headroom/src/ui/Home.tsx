import { useMemo } from "react";
import { canSchedule, getPaid } from "../actions";
import type { Balance, MonthView } from "../engine/budget";
import { fmtDay, fmtDayLong, monthOf } from "../engine/dates";
import { safeToSpend } from "../engine/home";
import { money, money0 } from "../engine/money";
import { billStates, isBill } from "../engine/paycheck";
import type { Ctx } from "./App";
import { Icon } from "./bits";
import { CheckRow } from "./Plan";
import { Spend } from "./Spend";

/** The first screen: what can be spent, what is due, and what the next paycheck is for. */
export function Home({ ctx, now, loose, bal }: { ctx: Ctx; now: MonthView; loose: number; bal: Record<string, Balance> }) {
  const { s, today, go } = ctx;
  const safe = useMemo(() => safeToSpend(s, today), [s, today]);
  const unpaid = useMemo(() => billStates(s, monthOf(today), today).filter((b) => !b.tx), [s, today]);
  const check = safe.plan?.checks[0];
  const payday = !!check && check.date <= today;
  const owed = safe.owed.reduce((x, y) => x + y.amount, 0);
  const over = s.cats.filter((c) => (now.cats[c.id]?.available ?? 0) < 0);
  const pots = s.cats.filter((c) => !c.hidden && !c.cardId && (now.cats[c.id]?.available ?? 0) > 0 && !s.schedules.some((x) => x.catId === c.id && isBill(s, x)));

  return (
    <>
      <section className="band">
        {safe.until ? (
          <div className="figures home">
            <div>
              <h1>{safe.left < 0 ? "Short for bills due before" : "Safe to spend until"} {payday ? (safe.left < 0 ? "your paycheck" : "you enter your paycheck") : fmtDayLong(safe.until)}</h1>
              <p className="big num">{money(Math.abs(safe.left))}</p>
              <p>{safe.left < 0 ? `You have ${money(safe.free)} free and ${money(owed)} of bills due before payday.`
                : <>{!payday && safe.daily > 0 && `About ${money0(safe.daily)} a day. `}{owed > 0 ? `${money(owed)} is kept back for bills due before payday.` : "Every bill due before payday is covered."}</>}</p>
            </div>
          </div>
        ) : (
          <div className="figures home">
            <div>
              <h1>Not set aside for anything yet</h1>
              <p className="big num">{money(safe.free)}</p>
              <p>Add your paycheck to see how much is safe to spend before the next one.</p>
            </div>
            <button type="button" className="hot" onClick={() => go("paydays")}>Add my paycheck</button>
          </div>
        )}
      </section>
      <div className="page">
        {(loose > 0 || over.length > 0) && <div className="chips">
          {loose > 0 && <button type="button" onClick={() => go("activity", { loose: true })}><Icon name="warn" />{loose === 1 ? "1 transaction needs" : `${loose} transactions need`} a category</button>}
          {over.length > 0 && <button type="button" onClick={() => go("plan")}><Icon name="warn" />{over.length === 1 ? `${over[0].name} is overspent` : `${over.length} envelopes are overspent`}</button>}
        </div>}
        <div className="cols">
          {canSchedule(s) && <Spend ctx={ctx} bal={bal} />}
          <section>
            <header className="sub"><h2>Next bills</h2><button type="button" className="link" onClick={() => go("plan")}>All bills</button></header>
            {unpaid.slice(0, 4).map((b) => <CheckRow key={b.id + b.due} b={b} today={today} />)}
            {!unpaid.length && <p className="muted" style={{ margin: "12px 0" }}>{s.schedules.some((x) => isBill(s, x)) ? "Every bill is paid. Nice work." : "No bills yet. Add them on Paydays, under Income and bills."}</p>}
          </section>
          {check && (
            <section>
              <header className="sub"><h2>Next paycheck</h2><button type="button" className="link" onClick={() => go("paydays")}>Details</button></header>
              <div className="line"><span className="what"><b>{fmtDayLong(check.date)}</b><small>{payday ? "Has it come in?" : "Expected"}</small></span><span className="num">{money(check.amount)}</span>
                {payday && <button type="button" className="primary" onClick={() => getPaid(true)}>I got paid</button>}</div>
              <div className="line"><span className="what"><b>Set aside</b><small>{check.items.length ? [...new Set(check.items.map((i) => s.cats.find((c) => c.id === i.bill.catId)?.name))].slice(0, 4).join(", ") : "Nothing needed from this one"}</small></span><span className="num">{money(check.total)}</span></div>
              <div className="line"><span className="what"><b>Yours to spend</b></span><b className="num">{money(check.left)}</b></div>
            </section>
          )}
          {pots.length > 0 && (
            <section>
              <header className="sub"><h2>Left in your envelopes</h2></header>
              {pots.slice(0, 6).map((c) => (
                <button type="button" key={c.id} className="check-row" onClick={() => go("activity", { catId: c.id })}><span className="what"><b>{c.name}</b></span><span className="num">{money(now.cats[c.id].available)}</span></button>
              ))}
              {pots.length > 6 && <button type="button" className="link" onClick={() => go("plan")}>Show all {pots.length}</button>}
            </section>
          )}
        </div>
        {safe.until && <details><summary>How safe to spend is worked out</summary>
          <p>It starts with {money(safe.free)}, the money that isn’t in an envelope yet. Then it takes off {money(owed)} for bills due before {fmtDay(safe.until)} that aren’t covered.{safe.owed.length > 0 && ` Those are ${safe.owed.map((x) => s.cats.find((c) => c.id === x.bill.catId)?.name).join(", ")}.`} Money already in your envelopes is on top of this. Paychecks and side money don’t count until they arrive.</p>
        </details>}
      </div>
    </>
  );
}
