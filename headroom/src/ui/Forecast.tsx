import { useMemo, useState } from "react";
import { enterDue, saveSchedule } from "../actions";
import { addDays, daysBetween, fmtDay, fmtDayLong } from "../engine/dates";
import { everydaySpend, findRecurring, forecast, type Found } from "../engine/forecast";
import { money, money0 } from "../engine/money";
import { uid, type Cents } from "../engine/types";
import type { Ctx } from "./App";
import { Amount, Field, Icon, Seg, Signed, catName } from "./bits";
import { LineChart } from "./charts";

const EVERY = { once: "once", weekly: "every week", biweekly: "every 2 weeks", semimonthly: "twice a month", monthly: "every month", quarterly: "every 3 months", yearly: "every year" };

export function ForecastView({ ctx: { s, today, open } }: { ctx: Ctx }) {
  const [days, setDays] = useState(60);
  const [everyday, setEveryday] = useState(true);
  const [savings, setSavings] = useState(false);
  const [amount, setAmount] = useState<Cents | null>(0);
  const [date, setDate] = useState(today);
  const f = useMemo(() => forecast(s, today, days, { everyday, savings }), [s, today, days, everyday, savings]);
  // A purchase after the end of the chart still needs looking at, up to two years out.
  const last = addDays(today, 730);
  const when = !date || date < today ? today : date > last ? last : date;
  const span = Math.max(days, daysBetween(today, when));
  const what = useMemo(() => (amount && amount > 0 ? forecast(s, today, span, { everyday, savings, extra: { amount, date: when } }) : null), [s, today, span, everyday, savings, amount, when]);
  const far = useMemo(() => (span === days ? f : forecast(s, today, span, { everyday, savings })), [f, s, today, span, days, everyday, savings]);
  const found = useMemo(() => findRecurring(s, today), [s, today]);
  const avg = useMemo(() => everydaySpend(s, today), [s, today]);
  const safe = Math.max(0, far.points.filter((p) => p.date >= when).reduce((x, p) => Math.min(x, p.value), Infinity));
  const next = f.points.flatMap((p) => p.events);
  const track = (x: Found) => saveSchedule({ id: uid(), payee: x.payee, next: x.next, freq: x.freq, day: x.day, accountId: x.accountId, catId: x.catId, amount: x.amount });
  return (
    <div className="page">
      <header className="title">
        <div>
          <h1>{f.low.value < 0 ? `You run short on ${fmtDay(f.low.date)}` : f.low.date === today ? "Your cash only goes up from here" : `You stay above ${money0(f.low.value)}`}</h1>
          <p className="lede">{f.low.value < 0
            ? <>Cash would fall to {money(f.low.value)}. Move a bill, cut back, or bring in money before then.</>
            : <>You have {money(f.start)} today{savings ? "" : " outside savings"} that isn’t owed to a card.{f.low.date !== today && <> The low point is {fmtDayLong(f.low.date)}.</>}</>}</p>
        </div>
        <Seg label="Days ahead" value={days} onChange={setDays} options={[[30, "30 days"], [60, "60"], [90, "90"], [180, "180"]]} />
      </header>
      <LineChart step label="Cash day by day" points={f.points.map((p) => ({ label: fmtDay(p.date), value: p.value }))} other={what?.points.slice(0, f.points.length).map((p) => p.value)}
        mark={{ index: f.points.indexOf(f.low), text: "Low " + money0(f.low.value) }}
        tip={(i) => { const p = f.points[i]; return <><b>{fmtDayLong(p.date)}</b><span className="num">{money(p.value)}</span>{what && <span className="num">{money(what.points[i].value)} if you buy it</span>}{p.events.map((e, j) => <span key={j}>{e.payee} {money(e.amount)}</span>)}</>; }} />
      <label className="check"><input type="checkbox" checked={everyday} onChange={(e) => setEveryday(e.target.checked)} disabled={!avg} />
        {avg ? <>Include everyday spending of about {money0(avg)} a day, your average over the last 60 days</> : "Everyday spending is added once you have two weeks of transactions"}</label>

      {s.accounts.some((a) => a.type === "savings" && !a.closed) && <label className="check"><input type="checkbox" checked={savings} onChange={(e) => setSavings(e.target.checked)} />Count money in savings accounts</label>}

      <section className="afford">
        <div>
          <h2>Can I afford it?</h2>
          <div className="two">
            <Field label="Price"><Amount value={amount} onChange={setAmount} /></Field>
            <Field label="When"><input type="date" min={today} max={last} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
        </div>
        <p role="status">{what
          ? what.low.value < 0
            ? <><b>Not yet.</b> You’d be {money(-what.low.value)} short on {fmtDay(what.low.date)}. The most you could spend is {money0(safe)}.</>
            : <><b>Yes.</b> Your low point becomes {money(what.low.value)} on {fmtDay(what.low.date)}. Check that an envelope covers it too.</>
          : <>You could spend up to <b>{money0(safe)}</b> and still cover everything in the next {span} days.</>}</p>
      </section>

      <div className="cols">
        <section>
          <header className="sub"><h2>Coming up</h2><button type="button" onClick={() => open({ planning: true })}>Schedule something</button></header>
          {!s.schedules.length && <p className="empty">Nothing scheduled. Add your paydays and bills to make this forecast real.</p>}
          {next.slice(0, 30).map((e, i) => (
            <div className="line" key={i}>
              <span className="when">{fmtDay(e.date)}</span>
              {e.schedule ? <button type="button" className="text what" onClick={() => open({ schedule: e.schedule })}><b>{e.payee}</b><small>{EVERY[e.schedule.freq]}{e.schedule.toAccountId ? ", transfer" : ", " + catName(s, e.schedule.catId)}</small></button> : <span className="what"><b>{e.payee}</b><small>already entered</small></span>}
              <Signed n={e.amount} />
              {e.schedule && e.schedule.next <= today && <button type="button" onClick={() => enterDue([e.schedule!.id])}>Enter</button>}
            </div>
          ))}
        </section>
        <section>
          <header className="sub"><h2>Repeating charges we noticed</h2></header>
          {!found.length && <p className="empty">Nothing new. Bills and subscriptions that repeat three times show up here.</p>}
          {found.map((x) => (
            <div className="line" key={x.payee}>
              <span className="what"><b>{x.payee}</b><small>{EVERY[x.freq]}, next {fmtDay(x.next)}</small>
                {x.was !== undefined && <small className="up"><Icon name="warn" />Went up from {money(-x.was)}</small>}</span>
              <Signed n={x.amount} /><button type="button" onClick={() => track(x)}>Add to forecast</button>
            </div>
          ))}
        </section>
      </div>
      <details><summary>How this is worked out</summary>
        <p>It starts with your cash outside savings accounts, less what your envelopes already hold for card payments. Scheduled items land on their dates. A card purchase counts on the day you make it, so paying the card later isn’t counted again. Paying down older card debt is.</p>
      </details>
    </div>
  );
}
