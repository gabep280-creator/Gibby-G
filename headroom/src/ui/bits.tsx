import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { evalAmount, money, plain } from "../engine/money";
import { RTA, type Cents, type State } from "../engine/types";

const PATHS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  more: "M4 12a1 1 0 102 0 1 1 0 10-2 0M11 12a1 1 0 102 0 1 1 0 10-2 0M18 12a1 1 0 102 0 1 1 0 10-2 0",
  plan: "M4 6h16M4 12h16M4 18h10",
  paydays: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  activity: "M7 7h13l-3-3M17 17H4l3 3",
  forecast: "M3 17l5-6 4 3 8-9M15 5h5v5",
  insights: "M5 20V11M12 20V4M19 20v-6",
  accounts: "M4 7h16v12H4zM4 11h16M15 15h2",
  plus: "M12 5v14M5 12h14",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  close: "M6 6l12 12M18 6L6 18",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5",
  warn: "M12 4L2.500 20h19zM12 10v4M12 17v.5",
  check: "M5 12.500l4.500 4.500L19 7.500",
  lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3",
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

export function Dialog({ title, onClose, children, wide, keep }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; /** A stray tap outside does not close it. */ keep?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={wide ? "wide" : ""} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current && !keep) onClose(); }}>
      <div className="sheet">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="ghost square" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) => (
  <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
);

/** Text amount that understands sums. Reports null while it cannot be read. */
export function Amount({ value, onChange, ...rest }: {
  value: Cents | null; onChange: (v: Cents | null) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const [text, setText] = useState(value ? plain(value) : "");
  const last = useRef(value);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    if (value !== last.current) { last.current = value; setBad(false); setText(value ? plain(value) : ""); }
  }, [value]);
  return (
    <input {...rest} type="text" inputMode="decimal" placeholder={rest.placeholder ?? "0.00"} autoComplete="off" value={text} aria-invalid={bad || undefined}
      onChange={(e) => {
        setText(e.target.value);
        const v = e.target.value.trim() ? evalAmount(e.target.value) : 0;
        last.current = v;
        if (v !== null) setBad(false);
        onChange(v);
      }}
      onBlur={() => { if (last.current === null) setBad(true); else setText(last.current ? plain(last.current) : ""); }} />
  );
}

export function CatOptions({ s, income = true, cards = false }: { s: State; income?: boolean; cards?: boolean }) {
  return (
    <>
      {income && <option value={RTA}>Income: ready to assign</option>}
      {s.groups.map((g) => {
        const list = s.cats.filter((c) => c.groupId === g.id && !c.hidden && (cards || !c.cardId));
        return list.length ? (
          <optgroup key={g.id} label={g.name}>{list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
        ) : null;
      })}
      {s.cats.some((c) => c.hidden) && (
        <optgroup label="Hidden">{s.cats.filter((c) => c.hidden).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
      )}
    </>
  );
}

export const catName = (s: State, id: string | null) =>
  !id ? "No category" : id === RTA ? "Income" : s.cats.find((c) => c.id === id)?.name ?? "No category";

export function Seg<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
/** A day of the month. Zero, where allowed, means there is no due date. */
export const DueDay = ({ value, onChange, none, ...rest }: { value: number; onChange: (d: number) => void; none?: boolean | string; id?: string; "aria-label"?: string }) => (
  <select {...rest} value={value} onChange={(e) => onChange(Number(e.target.value))}>
    {none && <option value={0}>{none === true ? "No date" : none}</option>}
    {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{ordinal(i + 1)}</option>)}
  </select>
);

export const Signed = ({ n }: { n: Cents }) => <span className={"num" + (n > 0 ? " in" : "")}>{n > 0 ? "+" : ""}{money(n)}</span>;
