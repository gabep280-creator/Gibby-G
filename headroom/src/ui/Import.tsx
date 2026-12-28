import { useMemo, useState } from "react";
import { draftToTx, draftsFrom, guessMapping, parseCsv, type Mapping } from "../engine/csv";
import { fmtDay } from "../engine/dates";
import type { AccountType } from "../engine/types";
import { fromYnab, guessType, isYnabPlan, isYnabRegister, ynabAccounts } from "../engine/ynab";
import { edit, replace } from "../store";
import type { Ctx } from "./App";
import { Dialog, Field, Signed, catName } from "./bits";
import { CURRENCIES, TYPES } from "./Welcome";

export function ImportCsv({ ctx: { s }, accountId, onClose }: { ctx: Ctx; accountId?: string; onClose: () => void }) {
  const [acc, setAcc] = useState(accountId ?? s.accounts.find((a) => !a.closed)?.id ?? "");
  const [rows, setRows] = useState<string[][] | null>(null);
  const [map, setMap] = useState<Mapping | null>(null);
  const [flipDupes, setFlipDupes] = useState(new Set<number>());
  const [error, setError] = useState("");
  const load = async (f?: File) => {
    if (!f) return;
    const r = parseCsv(await f.text());
    if (r.length < 1 || r.every((x) => x.length < 2)) return setError("That file doesn’t look like a CSV. Download your transactions from your bank as CSV and try again.");
    setError(""); setRows(r); setMap(guessMapping(r)); setFlipDupes(new Set());
  };
  const out = useMemo(() => (rows && map ? draftsFrom(rows, map, s, acc) : null), [rows, map, s, acc]);
  const cols = rows ? rows[0].map((x, i) => (map?.header ? x : `Column ${i + 1} (${x})`) || `Column ${i + 1}`) : [];
  const on = (i: number) => out!.drafts[i].duplicate === flipDupes.has(i);
  const count = out ? out.drafts.filter((_, i) => on(i)).length : 0;
  const col = (label: string, k: "date" | "payee" | "memo" | "amount" | "out" | "in") => (
    <Field label={label}><select value={map![k]} onChange={(e) => setMap({ ...map!, [k]: Number(e.target.value) })}><option value={-1}>None</option>{cols.map((c, i) => <option key={i} value={i}>{c}</option>)}</select></Field>
  );
  return (
    <Dialog title="Import a bank file" onClose={onClose} wide>
      <div className="two">
        <Field label="Into account"><select value={acc} onChange={(e) => setAcc(e.target.value)}>{s.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
        <Field label="CSV file"><input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => void load(e.target.files?.[0])} /></Field>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {rows && map && out && (
        <>
          <details open={!count}><summary>Columns</summary>
            <div className="three">{col("Date", "date")}{col("Payee", "payee")}{col("Note", "memo")}{col("Amount", "amount")}{map.amount < 0 && <>{col("Money out", "out")}{col("Money in", "in")}</>}</div>
            <label className="check"><input type="checkbox" checked={map.flip} onChange={(e) => setMap({ ...map, flip: e.target.checked })} />This file shows spending as positive numbers</label>
          </details>
          <p className="muted">{out.drafts.filter((d) => d.duplicate).length} already here, {out.drafts.filter((d) => d.catId).length} matched to an envelope{out.skipped ? `, ${out.skipped} rows without a date or amount left out` : ""}.</p>
          <div className="preview">
            {out.drafts.slice(0, 200).map((d, i) => (
              <label className="line" key={i}>
                <input type="checkbox" checked={on(i)} onChange={() => { const n = new Set(flipDupes); if (!n.delete(i)) n.add(i); setFlipDupes(n); }} />
                <span className="when">{fmtDay(d.date)}</span><span className="what"><b>{d.payee || "No payee"}</b><small>{d.duplicate ? "Looks like one you already have" : catName(s, d.catId)}</small></span><Signed n={d.amount} />
              </label>
            ))}
            {out.drafts.length > 200 && <p className="muted">And {out.drafts.length - 200} more.</p>}
          </div>
          <footer><button type="button" className="primary" disabled={!count || !acc} onClick={() => {
            const txs = out.drafts.filter((_, i) => on(i)).map((d) => draftToTx(d, acc));
            edit((x) => { x.txs.push(...txs); }, `Imported ${txs.length} transactions`);
            onClose();
          }}>Import {count}</button></footer>
        </>
      )}
    </Dialog>
  );
}

export function ImportYnab({ onClose, replacing }: { onClose: () => void; replacing?: boolean }) {
  const [reg, setReg] = useState<string[][] | null>(null);
  const [plan, setPlan] = useState<string[][] | null>(null);
  const [types, setTypes] = useState<Record<string, AccountType>>({});
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState("");
  const load = async (files: FileList | null) => {
    setError("");
    for (const f of files ?? []) {
      const rows = parseCsv(await f.text());
      if (isYnabRegister(rows)) { setReg(rows); setTypes(Object.fromEntries(ynabAccounts(rows).map((a) => [a, guessType(a)]))); }
      else if (isYnabPlan(rows)) setPlan(rows);
      else setError(`${f.name} isn’t a YNAB register or plan file.`);
    }
  };
  return (
    <Dialog title="Bring your YNAB budget" onClose={onClose} wide>
      <ol><li>In YNAB on the web, open the plan menu and choose Export.</li><li>Unzip the download. It holds a register file and a plan (or budget) file.</li><li>Choose both here.</li></ol>
      <Field label="YNAB files"><input type="file" multiple accept=".csv,text/csv" onChange={(e) => void load(e.target.files)} /></Field>
      {error && <p className="error" role="alert">{error}</p>}
      {plan && !reg && <p className="error">Now choose the register file too. It has your accounts and transactions.</p>}
      {reg && (
        <>
          <p>{reg.length - 1} transactions{plan ? " and your monthly plan" : ". Without the plan file, nothing will be assigned to envelopes"}.</p>
          <fieldset><legend>Check each account’s type</legend>
            {Object.entries(types).map(([a, t]) => <div className="split" key={a}><span>{a}</span><select aria-label={`Type of ${a}`} value={t} onChange={(e) => setTypes({ ...types, [a]: e.target.value as AccountType })}>{TYPES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>)}
          </fieldset>
          <Field label="Currency"><select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          {replacing && <p className="error">This replaces the budget you have open.</p>}
          <footer><button type="button" className="primary" onClick={() => { replace(fromYnab(reg, plan, types, currency), "YNAB budget imported"); location.hash = "plan"; onClose(); }}>Import budget</button></footer>
        </>
      )}
      <small>Targets and scheduled transactions aren’t in YNAB’s export, so you’ll set those again here.</small>
    </Dialog>
  );
}
