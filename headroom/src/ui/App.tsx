import { useEffect, useMemo, useState } from "react";
import { balances, computeBudget, needsCategory } from "../engine/budget";
import { addMonths, monthOf, today as readToday } from "../engine/dates";
import { money, setCurrency } from "../engine/money";
import { RTA, type Schedule, type State, type Tx } from "../engine/types";
import { endDemo, hush, redo, retrySave, undo, useStore } from "../store";
import { Accounts } from "./Accounts";
import { Activity, type Filter } from "./Activity";
import { Home } from "./Home";
import { More } from "./More";
import { Oops } from "./Oops";
import { Icon, type IconName } from "./bits";
import { ForecastView } from "./Forecast";
import { Insights } from "./Insights";
import { Paydays } from "./Paydays";
import { Plan } from "./Plan";
import { Settings } from "./Settings";
import { TxDialog } from "./TxDialog";
import { Welcome } from "./Welcome";

const VIEWS = [["home", "Home"], ["plan", "Plan"], ["paydays", "Paydays"], ["activity", "Activity"], ["forecast", "Forecast"], ["insights", "Insights"], ["accounts", "Accounts"], ["more", "More"]] as const;
/** On a phone these are reached from More. */
const TUCKED = ["forecast", "insights", "accounts"];
type View = (typeof VIEWS)[number][0];
const readView = (): View => {
  const h = location.hash.slice(1);
  return VIEWS.some(([v]) => v === h) ? (h as View) : "home";
};

export interface Entry { tx?: Tx; schedule?: Schedule; planning?: boolean; accountId?: string }

/** Everything a screen needs. */
export interface Ctx {
  s: State;
  today: string;
  open: (e: Entry) => void;
  go: (v: View, f?: Filter) => void;
}

export function App() {
  const { budget: s, sync, problem, toast } = useStore();
  const [view, setView] = useState<View>(readView);
  const [today, setToday] = useState(readToday);
  const [month, setMonth] = useState(monthOf(today));
  const [filter, setFilter] = useState<Filter>({});
  const [entry, setEntry] = useState<Entry | null>(null);
  const [settings, setSettings] = useState(false);
  if (s) setCurrency(s.currency);

  useEffect(() => {
    const f = () => { setView(readView()); };
    const tick = () => setToday(readToday());
    const t = setInterval(tick, 60_000);
    addEventListener("hashchange", f);
    document.addEventListener("visibilitychange", tick);
    return () => { removeEventListener("hashchange", f); document.removeEventListener("visibilitychange", tick); clearInterval(t); };
  }, []);
  // Left open past midnight on the last of the month: move on with the calendar.
  const [seen, setSeen] = useState(today);
  if (seen !== today) {
    if (month === monthOf(seen)) setMonth(monthOf(today));
    setSeen(today);
  }
  useEffect(() => { scrollTo(0, 0); }, [view]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hush, toast.undo ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const ready = !!s;
  useEffect(() => {
    if (!ready) return;
    const f = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
      if (document.querySelector("dialog[open]") || typing) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "n") { e.preventDefault(); setEntry({}); }
      if (e.key === "/") { e.preventDefault(); location.hash = "activity"; setTimeout(() => document.getElementById("search")?.focus(), 60); }
      if (view === "plan" && e.key === "ArrowLeft") setMonth((m) => addMonths(m, -1));
      if (view === "plan" && e.key === "ArrowRight") setMonth((m) => addMonths(m, 1));
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [ready, view]);

  const budget = useMemo(() => s && computeBudget(s, month), [s, month]);
  const now = useMemo(() => s && computeBudget(s, monthOf(today)).months[monthOf(today)], [s, today]);
  const bal = useMemo(() => (s ? balances(s, today) : {}), [s, today]);
  const loose = useMemo(() => {
    if (!s) return 0;
    const acct = new Map(s.accounts.map((a) => [a.id, a]));
    return s.txs.filter((t) => needsCategory(t, acct)).length;
  }, [s]);

  const strip = sync === "demo"
    ? <div className="strip"><span>Sample household. Nothing you change here is saved.</span><button type="button" onClick={() => { endDemo(); location.hash = "home"; }}>Start my own</button></div>
    : problem ? <div className="strip bad" role="alert"><Icon name="warn" /><span>{problem}</span>{sync === "error" && <button type="button" onClick={retrySave}>Try again</button>}</div> : null;

  const note = toast && (
    <div className="toast" role="status" key={toast.key}>
      <span>{toast.text}</span>{toast.undo && <button type="button" onClick={undo}>Undo</button>}
    </div>
  );

  if (!s || !budget || !now) return <>{strip}<Welcome sync={sync} today={today} />{note}</>;

  const gone = (filter.accountId && !s.accounts.some((a) => a.id === filter.accountId)) || (filter.catId && filter.catId !== RTA && !s.cats.some((c) => c.id === filter.catId));
  const go = (v: View, f?: Filter) => { if (f) setFilter(f); location.hash = v; };
  const ctx: Ctx = { s, today, open: setEntry, go };

  return (
    <div className="app">
      <nav className="side" aria-label="Main">
        <p className="brand"><Mark /> Headroom</p>
        {VIEWS.map(([v, name]) => (
          <a key={v} href={"#" + v} className={v === "more" ? "only-phone" + (TUCKED.includes(view) ? " lit" : "") : TUCKED.includes(v) ? "tucked" : undefined} aria-current={v === view ? "page" : undefined} onClick={() => { if (v === "activity") setFilter({}); }}>
            <Icon name={v as IconName} /><span>{name}</span>{v === "activity" && loose > 0 && <b className="count" aria-label={`${loose} need a category`}>{loose}</b>}
          </a>
        ))}
        <button type="button" className="add" aria-label="Add transaction" onClick={() => setEntry({})}><Icon name="plus" /><span>Add transaction</span></button>
        <div className="side-accounts">
          {s.accounts.filter((a) => !a.closed).map((a) => (
            <button key={a.id} type="button" onClick={() => go("activity", { accountId: a.id })}>
              <span>{a.name}</span><span className="num">{money(bal[a.id]?.total ?? 0)}</span>
            </button>
          ))}
        </div>
        <button type="button" className="side-foot" onClick={() => setSettings(true)}>
          <Icon name="gear" /><span>Settings</span>
          <small>{sync === "saving" ? "Saving…" : sync === "saved" ? "Saved" : sync === "demo" ? "Sample" : sync === "error" ? "Not saved" : "On this device"}</small>
        </button>
      </nav>
      <main>
        {strip}
        <Oops key={view}>
        {view === "home" && <Home ctx={ctx} now={now} loose={loose} bal={bal} />}
        {view === "more" && <More ctx={ctx} onSettings={() => setSettings(true)} />}
        {view === "plan" && <Plan ctx={ctx} month={month} setMonth={setMonth} budget={budget} loose={loose} />}
        {view === "paydays" && <Paydays ctx={ctx} />}
        {view === "activity" && <Activity ctx={ctx} filter={gone ? {} : filter} setFilter={setFilter} bal={bal} />}
        {view === "forecast" && <ForecastView ctx={ctx} />}
        {view === "insights" && <Insights ctx={ctx} />}
        {view === "accounts" && <Accounts ctx={ctx} bal={bal} onSettings={() => setSettings(true)} />}
        </Oops>
      </main>
      {entry && <TxDialog ctx={ctx} entry={entry} onClose={() => setEntry(null)} />}
      {settings && <Settings ctx={ctx} onClose={() => setSettings(false)} />}
      {note}
    </div>
  );
}

export const Mark = () => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h20v3H2z" /><path d="M2 20v-4h5v-3h5v2h5v-4h5v9z" className="hot" /></svg>
);
