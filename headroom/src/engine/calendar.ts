import { SEMI_FIRST, addDays } from "./dates";
import { money } from "./money";
import { billName, isBill, paySchedule } from "./paycheck";
import type { Schedule, State } from "./types";

const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\s+/g, " ");
const day = (d: string) => d.replace(/-/g, "");
/** Lines over 75 bytes continue on the next one, after a space. */
const fold = (line: string) => {
  const enc = new TextEncoder(), out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > 73) { out.push(cur); cur = ""; }
    cur += ch;
  }
  return [...out, cur].join("\r\n ");
};
/** The 29th to 31st fall back to the last day of a short month, as they do in the app. */
const monthDay = (d: number) => (d <= 28 ? `BYMONTHDAY=${d}` : `BYMONTHDAY=${Array.from({ length: d - 27 }, (_, i) => 28 + i).join()};BYSETPOS=-1`);
export function rule(x: Schedule): string | null {
  switch (x.freq) {
    case "once": return null;
    case "weekly": return "FREQ=WEEKLY";
    case "biweekly": return "FREQ=WEEKLY;INTERVAL=2";
    case "semimonthly": return `FREQ=MONTHLY;BYMONTHDAY=${x.day === SEMI_FIRST ? "1,15" : "15,-1"}`;
    default: return `FREQ=MONTHLY;INTERVAL=${{ monthly: 1, quarterly: 3, yearly: 12 }[x.freq]};${monthDay(x.day)}`;
  }
}

/** Bills and paydays as a calendar file. Bills remind at 9 in the morning, the day before and on the day. */
export function toCalendar(s: State, stamp: Date): string {
  const at = stamp.toISOString().replace(/[-:]|\.\d+/g, "");
  const pay = paySchedule(s);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Headroom//Budget//EN", "CALSCALE:GREGORIAN"];
  for (const x of s.schedules) {
    const bill = isBill(s, x);
    if (!bill && x !== pay) continue;
    const r = rule(x), name = bill ? `${billName(s, x)} due, ${money(-x.amount)}` : `Payday, ${money(x.amount)}`;
    lines.push("BEGIN:VEVENT", `UID:${x.id}@headroom`, `DTSTAMP:${at}`, `DTSTART;VALUE=DATE:${day(x.next)}`, `DTEND;VALUE=DATE:${day(addDays(x.next, 1))}`,
      ...(r ? [`RRULE:${r}`] : []), `SUMMARY:${text(name)}`, "TRANSP:TRANSPARENT");
    for (const t of bill ? ["-PT15H", "PT9H"] : ["PT9H"]) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(name)}`, `TRIGGER:${t}`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
