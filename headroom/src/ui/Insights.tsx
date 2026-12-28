import { useMemo, useState } from "react";
import { fmtMonth, fmtMonthShort, monthOf } from "../engine/dates";
import { money, money0 } from "../engine/money";
import { ageOfMoney, flow, monthRange, netWorth, spendingByCategory } from "../engine/reports";
import type { Ctx } from "./App";
import { Seg } from "./bits";
import { Columns, LineChart } from "./charts";

export function Insights({ ctx: { s, today, go } }: { ctx: Ctx }) {
  const [n, setN] = useState(6);
  const [table, setTable] = useState(false);
  const months = useMemo(() => {
    // Leave out months from before the budget began.
    const first = s.txs.reduce((x, t) => (t.date < x ? t.date : x), today).slice(0, 7);
    const all = monthRange(monthOf(today), n).filter((m) => m >= first);
    return all.length ? all : [monthOf(today)];
  }, [s, today, n]);
  const f = useMemo(() => flow(s, months), [s, months]);
  const w = useMemo(() => netWorth(s, months), [s, months]);
  const cats = useMemo(() => spendingByCategory(s, months), [s, months]);
  const age = useMemo(() => ageOfMoney(s, today), [s, today]);
  const income = f.reduce((x, r) => x + r.income, 0), spent = f.reduce((x, r) => x + r.spent, 0);
  const kept = income - spent;
  const max = cats[0]?.total ?? 1;
  const total = cats.reduce((x, c) => x + c.total, 0);
  return (
    <div className="page">
      <header className="title">
        <div>
          <h1>{!income && !spent ? "Insights" : kept >= 0 ? `You kept ${money0(kept)}` : `You spent ${money0(-kept)} more than you made`}</h1>
          <p className="lede">{months.length === 1 ? fmtMonth(months[0]) : `${fmtMonth(months[0])} to ${fmtMonth(months[months.length - 1])}`}, including this month so far.</p>
        </div>
        <Seg label="Period" value={n} onChange={setN} options={[[1, "Month"], [3, "3"], [6, "6"], [12, "12 months"]]} />
      </header>
      <div className="stats">
        <div><small>Kept from income</small><b>{income > 0 ? Math.round((kept / income) * 100) + "%" : "None yet"}</b></div>
        <div><small>Age of money</small><b>{age === null ? "Not enough data" : `${age} days`}</b></div>
        <div><small>Net worth</small><b className="num">{money0(w[w.length - 1].net)}</b></div>
      </div>
      <section><h2>Income and spending</h2><Columns names={["Income", "Spending"]} rows={f.map((r) => ({ label: fmtMonthShort(r.month), a: r.income, b: r.spent }))} /></section>
      <div className="cols">
        <section>
          <h2>Where it went</h2>
          {!cats.length && <p className="empty">No spending in this period.</p>}
          {cats.slice(0, 12).map((c) => (
            <button type="button" className="bar" key={c.id} title={`${Math.round((c.total / total) * 100)}% of spending`} onClick={() => go("activity", { catId: c.id })}>
              <span>{c.name}</span><i><i style={{ width: (c.total / max) * 100 + "%" }} /></i><span className="num">{money0(c.total)}</span>
            </button>
          ))}
          {cats.length > 12 && <p className="muted">And {money0(cats.slice(12).reduce((x, c) => x + c.total, 0))} in {cats.length - 12} more.</p>}
        </section>
        <section>
          <h2>Net worth</h2>
          {w.length > 1 ? <LineChart label="Net worth by month" points={w.map((r) => ({ label: fmtMonthShort(r.month), value: r.net }))}
            tip={(i) => <><b>{fmtMonth(w[i].month)}</b><span>{money(w[i].net)}</span><span>Owned {money0(w[i].assets)}</span><span>Owed {money0(w[i].debts)}</span></>} />
            : <p className="empty">Choose a longer period to see it change.</p>}
        </section>
      </div>
      <details onToggle={(e) => setTable(e.currentTarget.open)}><summary>See the numbers</summary>
        {table && <div className="scroll"><table><thead><tr><th>Month</th><th>Income</th><th>Spending</th><th>Net worth</th></tr></thead>
          <tbody>{f.map((r, i) => <tr key={r.month}><td>{fmtMonthShort(r.month)} {r.month.slice(0, 4)}</td><td>{money0(r.income)}</td><td>{money0(r.spent)}</td><td>{money0(w[i].net)}</td></tr>)}</tbody></table></div>}
      </details>
    </div>
  );
}
