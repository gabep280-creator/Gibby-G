import { useEffect, useMemo, useState } from "react";
import { deleteSchedule, deleteTx, enterDue, saveSchedule, saveTx } from "../actions";
import { claude } from "../claude";
import { onBudget } from "../engine/budget";
import { nextDate, semiDay } from "../engine/dates";
import { money } from "../engine/money";
import { perMonth } from "../engine/paycheck";
import { guessCategory, parseQuick } from "../engine/parse";
import { RTA, uid, type Cents, type Freq, type Split } from "../engine/types";
import { edit, getBudget, say } from "../store";
import type { Ctx, Entry } from "./App";
import { Amount, CatOptions, Dialog, Field, Icon, Seg } from "./bits";

type Kind = "out" | "in" | "move";
interface Form {
  quick: string; kind: Kind; amount: Cents | null; payee: string; catId: string; accountId: string; toId: string;
  date: string; memo: string; cleared: boolean; freq: Freq; splits: { catId: string; amount: Cents | null }[];
}
/** What was being typed, handed over if the page updates itself. */
let draft: Form | null = (claude?.hot?.data as { draft?: Form } | undefined)?.draft ?? null;
claude?.hot?.snapshot(() => ({ draft }));
let lastAccount = "";

export function TxDialog({ ctx: { s, today }, entry, onClose }: { ctx: Ctx; entry: Entry; onClose: () => void }) {
  const { tx, schedule } = entry;
  const planning = !!schedule || !!entry.planning;
  const fresh = !tx && !schedule;
  const open = s.accounts.filter((a) => !a.closed || a.id === tx?.accountId || a.id === tx?.toAccountId);
  const [f, setF] = useState<Form>(() => {
    if (fresh && draft && !planning) return draft;
    const x = tx ?? schedule;
    if (!x) return {
      quick: "", kind: "out", amount: 0, payee: "", catId: "", toId: "", date: today, memo: "", cleared: false, splits: [],
      accountId: entry.accountId ?? (open.some((a) => a.id === lastAccount) ? lastAccount : open.find(onBudget)?.id ?? open[0]?.id ?? ""),
      freq: planning ? "monthly" : "once",
    };
    const back = !!x.toAccountId && x.amount > 0; // stored the other way round
    return {
      quick: "", kind: x.toAccountId ? "move" : x.amount > 0 ? "in" : "out", amount: Math.abs(x.amount), payee: x.toAccountId ? "" : x.payee,
      catId: x.catId ?? "", accountId: back ? x.toAccountId! : x.accountId, toId: back ? x.accountId : x.toAccountId ?? "",
      date: tx?.date ?? schedule!.next, memo: tx?.memo ?? "", cleared: !!tx?.cleared, freq: schedule?.freq ?? "once",
      splits: tx?.splits?.map((p) => ({ catId: p.catId ?? "", amount: Math.abs(p.amount) * (p.amount > 0 === tx.amount > 0 ? 1 : -1) })) ?? [],
    };
  });
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(!fresh);
  const put = (p: Partial<Form>) => { setError(""); setF((x) => ({ ...x, ...p })); };
  useEffect(() => { if (fresh && !planning) draft = f; }, [f, fresh, planning]);
  const close = () => { draft = null; onClose(); };

  const payees = useMemo(() => [...new Set(s.txs.filter((t) => !t.toAccountId && !t.opening).map((t) => t.payee))].filter(Boolean).slice(-400), [s.txs]);
  const from = s.accounts.find((a) => a.id === f.accountId), to = s.accounts.find((a) => a.id === f.toId);
  const crosses = f.kind === "move" && !!from && !!to && onBudget(from) !== onBudget(to);
  const wantsCat = f.kind === "move" ? crosses : onBudget(from);
  const left = (f.amount ?? 0) - f.splits.reduce((x, p) => x + (p.amount ?? 0), 0);
  const locked = tx && (tx.cleared === 2 || tx.toCleared === 2);

  const quick = (text: string) => {
    const q = parseQuick(text, s, today);
    put({
      quick: text, payee: q.payee, date: q.date,
      ...(q.amount !== null ? { amount: Math.abs(q.amount), kind: q.amount > 0 ? "in" as const : "out" as const } : { amount: 0 }),
      catId: q.catId ?? "", ...(q.accountId ? { accountId: q.accountId } : {}),
    });
    setTouched(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.amount || f.amount < 0) return setError("Enter an amount above zero.");
    if (!f.accountId) return setError("Add an account first.");
    if (f.kind === "move" && (!f.toId || f.toId === f.accountId)) return setError("Choose two different accounts.");
    if (!f.date) return setError("Pick a date.");
    if (f.splits.length && left) return setError(`The split is off by ${money(Math.abs(left))}.`);
    const sign = f.kind === "in" ? 1 : -1;
    const amount = sign * f.amount;
    const catId = wantsCat && !f.splits.length ? f.catId || null : null;
    const payee = f.kind === "move" ? (tx?.toAccountId ? tx.payee : schedule?.toAccountId ? schedule.payee : "Transfer") : f.payee.trim();
    const move = f.kind === "move";
    const day = f.freq === "semimonthly" ? (schedule?.freq === "semimonthly" ? schedule.day : semiDay(f.date)) : Number(f.date.slice(8));
    if (planning) {
      // The paycheck remembers the monthly income it came from.
      const monthly = schedule?.monthly === undefined || f.kind !== "in" || f.freq === "once" ? undefined
        : schedule.amount === amount && schedule.freq === f.freq ? schedule.monthly : perMonth({ amount, freq: f.freq });
      saveSchedule({
        id: schedule?.id ?? uid(), next: f.date, freq: f.freq, day: schedule && f.freq !== "semimonthly" && schedule.next === f.date && schedule.day <= 31 ? schedule.day : day,
        accountId: f.accountId, payee, catId, amount, ...(move ? { toAccountId: f.toId } : {}),
        ...(schedule?.side && f.kind === "in" && f.freq === "once" ? { side: true as const } : {}), ...(monthly !== undefined ? { monthly } : {}),
      });
      return close();
    }
    if (fresh && f.date > today) {
      if (f.splits.length) return setError("Something in the future can’t be split yet. Add it whole, then split it once it’s entered.");
      // Anything in the future belongs on the schedule, so it shows in the forecast and not in balances.
      saveSchedule({ id: uid(), next: f.date, freq: f.freq, day, accountId: f.accountId, payee, catId, amount, ...(move ? { toAccountId: f.toId } : {}) });
      return close();
    }
    lastAccount = f.accountId;
    const splits: Split[] = f.splits.map((p) => ({ catId: p.catId || null, amount: sign * (p.amount ?? 0) }));
    // Keep each side's cleared state with its own account.
    const was = (id: string) => (tx?.accountId === id ? tx.cleared : tx?.toAccountId === id ? tx.toCleared ?? 0 : 0);
    const mark = f.cleared ? (was(f.accountId) || 1) : 0;
    const next = f.freq === "once" ? null : nextDate(f.date, f.freq, day);
    saveTx({
      id: tx?.id ?? uid(), date: f.date, accountId: f.accountId, payee, amount, catId, cleared: mark as 0 | 1 | 2,
      ...(f.memo.trim() ? { memo: f.memo.trim() } : {}), ...(splits.length && !move ? { splits } : {}),
      ...(move ? { toAccountId: f.toId, toCleared: was(f.toId) } : {}), ...(tx?.opening ? { opening: true } : {}), ...(tx?.bill && f.kind === "out" ? { bill: tx.bill } : {}),
    });
    if (next && fresh) {
      edit((d) => { d.schedules.push({ id: uid(), next, freq: f.freq, day, accountId: f.accountId, payee, catId, amount, ...(move ? { toAccountId: f.toId } : {}) }); });
      say("Saved, and scheduled to repeat");
    }
    close();
  };

  if (!open.length) return <Dialog title="Add an account first" onClose={close}><p>Transactions belong to an account. Add one on the Accounts screen.</p></Dialog>;
  return (
    <Dialog title={schedule ? "Edit scheduled item" : planning ? "Schedule something" : tx ? (tx.opening ? "Opening balance" : "Edit transaction") : "Add transaction"} onClose={close}>
      <form onSubmit={submit}>
        {fresh && !planning && (
          <Field label="Type it in one go" hint="Amount, payee, date and account in any order. The fields below fill in as you type.">
            <input id="quick" autoFocus value={f.quick} onChange={(e) => quick(e.target.value)} placeholder="14.50 coffee at Bean There yesterday" autoComplete="off" />
          </Field>
        )}
        {locked && <p className="error"><Icon name="lock" /> This was reconciled with your bank. Changing its amount, date or account will put you out of step.</p>}
        {!tx?.opening && <Seg label="Kind" value={f.kind} onChange={(kind) => put({ kind, splits: kind === "move" ? [] : f.splits, catId: kind === "in" && !f.catId ? RTA : kind !== "in" && f.catId === RTA ? "" : f.catId })} options={[["out", "Spent"], ["in", "Received"], ["move", "Transfer"]]} />}
        <div className="two">
          <Field label="Amount"><Amount id="amount" className="num" value={f.amount} onChange={(amount) => put({ amount })} /></Field>
          <Field label={planning ? "Next date" : "Date"}><input type="date" value={f.date} onChange={(e) => put({ date: e.target.value })} /></Field>
        </div>
        {f.kind !== "move" && !tx?.opening && (
          <Field label={f.kind === "in" ? "From" : "Payee"}>
            <input list="payees" value={f.payee} autoComplete="off" onChange={(e) => {
              const g = !touched && guessCategory(s, e.target.value);
              put({ payee: e.target.value, ...(g ? { catId: g } : {}) });
            }} />
            <datalist id="payees">{payees.map((p) => <option key={p} value={p} />)}</datalist>
          </Field>
        )}
        <div className="two">
          <Field label={f.kind === "move" ? "From account" : "Account"}><select value={f.accountId} onChange={(e) => put({ accountId: e.target.value })}>{open.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
          {f.kind === "move" && <Field label="To account"><select value={f.toId} onChange={(e) => put({ toId: e.target.value })}><option value="">Choose</option>{open.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>}
          {wantsCat && !f.splits.length && !tx?.opening && (
            <Field label="Envelope"><select value={f.catId} onChange={(e) => { setTouched(true); put({ catId: e.target.value }); }}><option value="">Decide later</option><CatOptions s={s} /></select></Field>
          )}
        </div>
        {f.splits.length > 0 && (
          <fieldset>
            <legend>Split between envelopes</legend>
            {f.splits.map((p, i) => (
              <div className="split" key={i}>
                <select aria-label={`Envelope ${i + 1}`} value={p.catId} onChange={(e) => put({ splits: f.splits.map((x, j) => (j === i ? { ...x, catId: e.target.value } : x)) })}><option value="">Decide later</option><CatOptions s={s} /></select>
                <Amount aria-label={`Amount ${i + 1}`} value={p.amount} onChange={(amount) => put({ splits: f.splits.map((x, j) => (j === i ? { ...x, amount } : x)) })} />
                <button type="button" className="ghost square" aria-label={`Remove line ${i + 1}`} onClick={() => put({ splits: f.splits.length <= 2 ? [] : f.splits.filter((_, j) => j !== i) })}><Icon name="close" /></button>
              </div>
            ))}
            <button type="button" className="link" onClick={() => put({ splits: [...f.splits, { catId: "", amount: left > 0 ? left : 0 }] })}>Add a line</button>
            <small>{left ? `${money(Math.abs(left))} ${left > 0 ? "left to split" : "too much"}` : "Adds up"}</small>
          </fieldset>
        )}
        {!planning && f.kind !== "move" && !f.splits.length && !tx?.opening && onBudget(from) && (
          <button type="button" className="link" onClick={() => put({ splits: [{ catId: f.catId, amount: f.amount }, { catId: "", amount: 0 }] })}>Split between envelopes</button>
        )}
        <div className="two">
          {!planning && <Field label="Note"><input value={f.memo} onChange={(e) => put({ memo: e.target.value })} /></Field>}
          {(planning || fresh) && (
            <Field label="Repeats"><select value={f.freq} onChange={(e) => put({ freq: e.target.value as Freq })}>
              <option value="once">Never</option><option value="weekly">Every week</option><option value="biweekly">Every 2 weeks</option><option value="semimonthly">Twice a month</option><option value="monthly">Every month</option><option value="quarterly">Every 3 months</option><option value="yearly">Every year</option>
            </select></Field>
          )}
        </div>
        {!planning && <label className="check"><input type="checkbox" checked={f.cleared} onChange={(e) => put({ cleared: e.target.checked })} />Cleared at the bank</label>}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {tx && <button type="button" className="ghost danger" onClick={() => { deleteTx(tx.id); close(); }}>Delete</button>}
          {schedule && <>
            <button type="button" className="ghost danger" onClick={() => { deleteSchedule(schedule.id); close(); }}>Delete</button>
            <button type="button" onClick={() => { if (getBudget()!.schedules.some((x) => x.id === schedule.id)) enterDue([schedule.id]); close(); }}>Enter now</button>
          </>}
          <button type="submit" className="primary">{fresh && !planning ? "Add" : "Save"}</button>
        </footer>
      </form>
    </Dialog>
  );
}
