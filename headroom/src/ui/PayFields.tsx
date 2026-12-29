import type { Pay } from "../actions";
import { SEMI_FIRST, SEMI_MID, addDays, fmtDay, isDate, semiNext } from "../engine/dates";
import { money } from "../engine/money";
import { perCheck, perMonth } from "../engine/paycheck";
import type { Cents, Schedule } from "../engine/types";
import { Amount, Field } from "./bits";

/** How often you are paid, as one choice. */
const OFTEN = { weekly: "Every week", biweekly: "Every 2 weeks", first: "1st and 15th", mid: "15th and last day", monthly: "Every month" };
type Often = keyof typeof OFTEN;
export interface PayDraft { basis: "month" | "check"; amount: Cents | null; often: Often; next: string }

export const payDraft = (pay?: Schedule, basis: PayDraft["basis"] = "month"): PayDraft => {
  if (!pay) return { basis, amount: 0, often: "weekly", next: "" };
  const monthly = pay.monthly ?? perMonth(pay);
  const exact = perCheck(monthly, pay.freq) === pay.amount;
  return {
    basis: exact ? "month" : "check", amount: exact ? monthly : pay.amount, next: pay.next,
    often: pay.freq === "semimonthly" ? (pay.day === SEMI_FIRST ? "first" : "mid") : pay.freq === "biweekly" || pay.freq === "monthly" ? pay.freq : "weekly",
  };
};
/** The paycheck this describes, or null until it is complete. */
export function payOf(d: PayDraft, today: string): Pay | null {
  if (!d.amount || d.amount < 0 || !isDate(d.next) || d.next < addDays(today, -31)) return null;
  const semi = d.often === "first" || d.often === "mid";
  const freq = semi ? "semimonthly" as const : d.often as "weekly" | "biweekly" | "monthly";
  const day = d.often === "first" ? SEMI_FIRST : d.often === "mid" ? SEMI_MID : Number(d.next.slice(8));
  return d.basis === "month" ? { monthly: d.amount, amount: perCheck(d.amount, freq), freq, next: d.next, day }
    : { monthly: perMonth({ amount: d.amount, freq }), amount: d.amount, freq, next: d.next, day };
}

export function PayFields({ d, onChange, today }: { d: PayDraft; onChange: (d: PayDraft) => void; today: string }) {
  const p = payOf({ ...d, next: d.next || today }, today);
  const often = (o: Often) => onChange({ ...d, often: o, next: o === "first" ? semiNext(today, SEMI_FIRST) : o === "mid" ? semiNext(today, SEMI_MID) : d.next });
  return (
    <>
      <Field label="Take-home pay"><Amount id="income" className="num" value={d.amount} onChange={(amount) => onChange({ ...d, amount })} /></Field>
      <Field label="That is for"><select id="pay-basis" value={d.basis} onChange={(e) => onChange({ ...d, basis: e.target.value as "month" })}><option value="check">Each paycheck</option><option value="month">Each month</option></select></Field>
      <Field label="Paid"><select id="pay-freq" value={d.often} onChange={(e) => often(e.target.value as Often)}>{Object.entries(OFTEN).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
      <Field label="Next payday"><input id="payday" type="date" value={d.next} onChange={(e) => onChange({ ...d, next: e.target.value })} /></Field>
      <p className="muted" style={{ gridColumn: "1 / -1" }}>{!p ? "Use what lands in your account, after tax."
        : d.basis === "month" ? <>About <b>{money(p.amount)}</b> per paycheck{d.often === "weekly" ? ": a year of income over 52 paydays." : d.often === "biweekly" ? ": a year of income over 26 paydays." : "."}</>
          : <>About <b>{money(p.monthly)}</b> a month.{d.next ? ` Next one ${fmtDay(d.next)}.` : ""}</>}</p>
    </>
  );
}
