import { useMemo, useState } from "react";
import { categorize, toggleCleared } from "../actions";
import { needsCategory, type Balance } from "../engine/budget";
import { fmtDayLong, fmtMonth, monthOf } from "../engine/dates";
import { money, plain } from "../engine/money";
import type { Tx } from "../engine/types";
import type { Ctx } from "./App";
import { CatOptions, Icon, Signed, catName } from "./bits";
import { ImportCsv } from "./Import";
import { Reconcile } from "./Accounts";

export interface Filter { accountId?: string; catId?: string; month?: string; loose?: boolean }

export function Activity({ ctx, filter, setFilter, bal }: { ctx: Ctx; filter: Filter; setFilter: (f: Filter) => void; bal: Record<string, Balance> }) {
  const { s, open } = ctx;
  const [q, setQ] = useState("");
  const [max, setMax] = useState(100);
  const [dialog, setDialog] = useState<"" | "csv" | "reconcile">("");
  const acct = useMemo(() => new Map(s.accounts.map((a) => [a.id, a])), [s.accounts]);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return s.txs.filter((t) => {
      if (filter.accountId && t.accountId !== filter.accountId && t.toAccountId !== filter.accountId) return false;
      if (filter.catId && t.catId !== filter.catId && !t.splits?.some((p) => p.catId === filter.catId)) return false;
      if (filter.month && monthOf(t.date) !== filter.month) return false;
      if (filter.loose && !needsCategory(t, acct)) return false;
      if (!words.length) return true;
      const hay = [t.payee, t.memo, plain(Math.abs(t.amount)), t.date, acct.get(t.accountId)?.name, t.toAccountId && acct.get(t.toAccountId)?.name,
        t.splits ? t.splits.map((p) => catName(s, p.catId)).join(" ") : catName(s, t.catId)].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    }).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [s, q, filter, acct]);
  const amountOf = (t: Tx) => {
    if (filter.catId && t.splits) return t.splits.filter((p) => p.catId === filter.catId).reduce((x, p) => x + p.amount, 0);
    return filter.accountId && t.toAccountId === filter.accountId ? -t.amount : t.amount;
  };
  const a = filter.accountId ? acct.get(filter.accountId) : undefined;
  const sum = list.reduce((x, t) => x + (t.toAccountId && !filter.accountId ? 0 : amountOf(t)), 0);
  const put = (p: Partial<Filter>) => { setFilter({ ...filter, ...p }); setMax(100); };
  let day = "";
  return (
    <div className="page">
      <header className="title">
        <h1>{a ? a.name : filter.loose ? "Needs a category" : filter.catId ? catName(s, filter.catId) : "Activity"}</h1>
        <div className="row">
          {a && <button type="button" onClick={() => setDialog("reconcile")}>Reconcile</button>}
          <button type="button" onClick={() => setDialog("csv")}>Import bank file</button>
        </div>
      </header>
      {a && bal[a.id] && (
        <div className="stats">
          <div><small>Balance</small><b className="num">{money(bal[a.id].total)}</b></div>
          <div><small>Cleared</small><b className="num">{money(bal[a.id].cleared)}</b></div>
          <div><small>Pending</small><b className="num">{money(bal[a.id].total - bal[a.id].cleared)}</b></div>
        </div>
      )}
      <div className="filters">
        <input id="search" type="search" aria-label="Search transactions" placeholder="Search payee, amount, note" value={q} onChange={(e) => { setQ(e.target.value); setMax(100); }} />
        <select aria-label="Account" value={filter.accountId ?? ""} onChange={(e) => put({ accountId: e.target.value || undefined })}><option value="">All accounts</option>{s.accounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select aria-label="Envelope" value={filter.loose ? "?" : filter.catId ?? ""} onChange={(e) => put(e.target.value === "?" ? { loose: true, catId: undefined } : { loose: undefined, catId: e.target.value || undefined })}>
          <option value="">All envelopes</option><option value="?">Needs a category</option><CatOptions s={s} />
        </select>
        {filter.month && <button type="button" onClick={() => put({ month: undefined })}>{fmtMonth(filter.month)} <Icon name="close" /></button>}
      </div>
      <p className="muted">{list.length} {list.length === 1 ? "transaction" : "transactions"}{(q || filter.catId || filter.month) && <>, <span className="num">{money(sum)}</span>{!filter.accountId && list.some((t) => t.toAccountId) ? " not counting transfers" : ""}</>}</p>
      <div className="txs">
        {list.slice(0, max).map((t) => {
          const head = t.date !== day ? (day = t.date) : null;
          const loose = needsCategory(t, acct);
          const mine = filter.accountId === t.toAccountId && t.toAccountId ? t.toAccountId : t.accountId;
          const mark = mine === t.toAccountId ? t.toCleared ?? 0 : t.cleared;
          const other = t.toAccountId && (t.amount < 0 ? [t.accountId, t.toAccountId] : [t.toAccountId, t.accountId]).map((x) => acct.get(x)?.name).join(" to ");
          return (
            <div key={t.id}>
              {head && <h2>{fmtDayLong(head)}{head.slice(0, 4) !== ctx.today.slice(0, 4) ? ", " + head.slice(0, 4) : ""}</h2>}
              <div className="tx">
                <button type="button" className={"mark-c c" + mark} aria-label={["Pending. Mark cleared", "Cleared. Mark pending", "Reconciled"][mark]} disabled={mark === 2} onClick={() => toggleCleared(t.id, mine)}><Icon name={mark === 2 ? "lock" : "check"} /></button>
                <button type="button" className="text what" onClick={() => open({ tx: t })}>
                  <b>{t.payee || (t.toAccountId ? "Transfer" : "No payee")}</b>
                  <small>{[other || (t.opening ? "" : t.splits ? "Split: " + t.splits.map((p) => catName(s, p.catId)).join(", ") : loose || acct.get(t.accountId)?.type === "tracking" ? "" : catName(s, t.catId)), !other && !filter.accountId ? acct.get(t.accountId)?.name : "", t.memo].filter(Boolean).join(" · ")}</small>
                </button>
                {loose && !t.splits && (
                  <select className="pick" aria-label={`Envelope for ${t.payee || "transaction"}`} value="" onChange={(e) => categorize(t.id, e.target.value)}><option value="" disabled>Choose envelope</option><CatOptions s={s} /></select>
                )}
                <Signed n={amountOf(t)} />
              </div>
            </div>
          );
        })}
      </div>
      {!list.length && <p className="empty">{s.txs.length ? "Nothing matches. Clear a filter to see more." : "No transactions yet. Add one, or import a file from your bank."}</p>}
      {list.length > max && <button type="button" onClick={() => setMax(max + 200)}>Show more</button>}
      {dialog === "csv" && <ImportCsv ctx={ctx} accountId={filter.accountId} onClose={() => setDialog("")} />}
      {dialog === "reconcile" && a && <Reconcile account={a} cleared={bal[a.id].cleared} onClose={() => setDialog("")} />}
    </div>
  );
}
