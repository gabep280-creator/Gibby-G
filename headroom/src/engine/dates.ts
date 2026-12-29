import type { Freq } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const monthOf = (date: string) => date.slice(0, 7);
export const addDays = (date: string, n: number) => {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
export const daysBetween = (a: string, b: string) => Math.round((+parse(b) - +parse(a)) / 864e5);
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((((t % 12) + 12) % 12) + 1)}`;
};
export const monthsBetween = (a: string, b: string) => {
  const [y1, m1] = a.split("-").map(Number);
  const [y2, m2] = b.split("-").map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
};
export const daysInMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
/** The given day in a month, clamped to the month's last day. */
export const dayInMonth = (month: string, day: number) =>
  `${month}-${pad(Math.min(day, daysInMonth(month)))}`;
export const weekday = (date: string) => parse(date).getUTCDay();
export const isDate = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(+parse(s)) && iso(parse(s)) === s;

export const FREQ_MONTHS: Partial<Record<Freq, number>> = { monthly: 1, quarterly: 3, yearly: 12 };

/** The two days of a twice-a-month schedule, kept in its `day`: the 1st and 15th, or the 15th and last. */
export const SEMI_FIRST = 115, SEMI_MID = 1531;
export const semiDay = (date: string) => (Number(date.slice(8)) <= 15 ? SEMI_FIRST : SEMI_MID);
/** The first of those days on or after a date. */
export const semiNext = (from: string, code: number): string => {
  const m = monthOf(from), days = [Math.floor(code / 100), code % 100];
  return [...days.map((d) => dayInMonth(m, d)), dayInMonth(addMonths(m, 1), days[0])].find((d) => d >= from)!;
};

/** The date after `date`, or null when it does not repeat. */
export function nextDate(date: string, freq: Freq, day: number): string | null {
  if (freq === "once") return null;
  if (freq === "weekly") return addDays(date, 7);
  if (freq === "biweekly") return addDays(date, 14);
  if (freq === "semimonthly") return semiNext(addDays(date, 1), day > 100 ? day : semiDay(date));
  return dayInMonth(addMonths(monthOf(date), FREQ_MONTHS[freq]!), day);
}

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat(undefined, { ...o, timeZone: "UTC" });
  return (s: string) => f.format(parse(s.length === 7 ? s + "-01" : s));
};
export const fmtMonth = fmt({ month: "long", year: "numeric" });
export const fmtMonthShort = fmt({ month: "short" });
export const fmtDay = fmt({ month: "short", day: "numeric" });
export const fmtDayLong = fmt({ weekday: "short", month: "short", day: "numeric" });
