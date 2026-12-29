import { useState } from "react";
import { saveFile } from "../claude";
import { toCsv } from "../engine/csv";
import { plain } from "../engine/money";
import { isBill } from "../engine/paycheck";
import { fromShards, toShards } from "../engine/shards";
import { edit, redo, replace, say, undo, useStore } from "../store";
import type { Ctx } from "./App";
import { Remind } from "./More";
import { Dialog, Field, Icon, catName } from "./bits";
import { ImportYnab } from "./Import";
import { CURRENCIES } from "./Welcome";

const show = (el: HTMLElement | null) => el?.scrollIntoView({ block: "end" });

export function Settings({ ctx: { s, today }, onClose }: { ctx: Ctx; onClose: () => void }) {
  const { sync } = useStore();
  const [sure, setSure] = useState(false);
  const [ynab, setYnab] = useState(false);
  const [error, setError] = useState("");
  const save = async (name: string, data: string) => { const e = await saveFile(name, data); if (e) setError(e); };
  const backup = () => void save(`headroom-backup-${today}.json`, JSON.stringify(toShards(s)));
  const csv = () => {
    const acc = (id?: string) => s.accounts.find((a) => a.id === id)?.name ?? "";
    const rows = [["Date", "Account", "Payee", "Envelope", "Note", "Amount", "Transfer to"]];
    for (const t of [...s.txs].sort((a, b) => (a.date < b.date ? -1 : 1)))
      for (const p of t.splits ?? [{ catId: t.catId, amount: t.amount }])
        rows.push([t.date, acc(t.accountId), t.payee, t.toAccountId || t.opening ? "" : catName(s, p.catId), t.memo ?? "", plain(p.amount), acc(t.toAccountId)]);
    return toCsv(rows);
  };
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const b = fromShards(JSON.parse(await f.text()));
      if (!b || !Array.isArray(b.accounts) || !Array.isArray(b.cats) || !Array.isArray(b.groups) || !Array.isArray(b.schedules)) throw 0;
      replace(b, "Backup restored");
      onClose();
    } catch { setError("That isn’t a Headroom backup file."); }
  };
  if (ynab) return <ImportYnab replacing onClose={onClose} />;
  return (
    <Dialog title="Settings" onClose={onClose}>
      <p className="muted">{sync === "demo" ? "You’re looking at sample data. Nothing is saved." : sync === "local" ? "This budget is kept in this browser only. Export a backup now and then." : "This budget is saved to your account and stays in step across your devices."}</p>
      <Field label="Currency" hint="Changes the symbol only. Amounts are not converted."><select value={s.currency} onChange={(e) => edit((d) => { d.currency = e.target.value; })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
      {s.schedules.some((x) => isBill(s, x)) && <fieldset><legend>Bill reminders</legend><Remind s={s} /></fieldset>}
      <fieldset><legend>Your data</legend>
        <div className="row">
          <button type="button" onClick={backup}>Export backup</button>
          <button type="button" onClick={() => void save(`headroom-transactions-${today}.csv`, csv())}>Export transactions</button>
          <button type="button" onClick={() => setYnab(true)}>Import from YNAB</button>
        </div>
        <Field label="Restore a backup" hint="Replaces the budget you have open."><input type="file" accept=".json,application/json" onChange={(e) => void restore(e.target.files?.[0])} /></Field>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <fieldset><legend>History</legend><div className="row"><button type="button" onClick={undo}>Undo</button><button type="button" onClick={redo}>Redo</button></div></fieldset>
      <p className="muted keys"><kbd>N</kbd> add transaction <kbd>/</kbd> search <kbd>←</kbd> <kbd>→</kbd> change month <kbd>Ctrl Z</kbd> undo</p>
      {sync !== "demo" && <fieldset><legend>Start over</legend>
        {!sure ? <>
          <p className="muted">Clears everything and takes you back to the first screen, as if the app were new.</p>
          <div className="row"><button type="button" className="danger" onClick={() => setSure(true)}>Reset and start from scratch</button></div>
        </> : <div className="warnbox" role="alert" ref={show}>
          <b><Icon name="warn" /> Erase this whole budget?</b>
          <span>Your accounts, paycheck, bills, side money, envelopes and transactions will all be deleted. You can undo it for a few seconds afterwards. After that, only a backup can bring it back.</span>
          <div className="row">
            <button type="button" onClick={backup}>Save a backup first</button>
            <button type="button" className="danger" onClick={() => { replace(null); say("Budget reset", true); onClose(); }}>Yes, erase everything</button>
            <button type="button" className="ghost" onClick={() => setSure(false)}>Keep my budget</button>
          </div>
        </div>}
      </fieldset>}
    </Dialog>
  );
}
