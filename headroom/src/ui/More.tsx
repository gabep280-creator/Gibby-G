import { useState } from "react";
import { saveFile } from "../claude";
import { toCalendar } from "../engine/calendar";
import type { Ctx } from "./App";
import { Icon, type IconName } from "./bits";

/** Phones have room for five tabs. The rest live here. */
export function More({ ctx: { go }, onSettings }: { ctx: Ctx; onSettings: () => void }) {
  const rows: [IconName, string, string, () => void][] = [
    ["forecast", "Forecast", "Your cash, day by day", () => go("forecast")],
    ["insights", "Insights", "Where your money went", () => go("insights")],
    ["accounts", "Accounts", "Balances and net worth", () => go("accounts")],
    ["gear", "Settings", "Reminders, backup and currency", onSettings],
  ];
  return (
    <div className="page">
      <h1>More</h1>
      <div>{rows.map(([icon, name, text, on]) => (
        <button type="button" key={name} className="check-row" onClick={on}><Icon name={icon} /><span className="what"><b>{name}</b><small>{text}</small></span><Icon name="right" /></button>
      ))}</div>
    </div>
  );
}

/** Bills and paydays as calendar events, so the phone does the reminding. */
export function Remind({ s }: { s: Ctx["s"] }) {
  const [error, setError] = useState("");
  return (
    <div>
      <button type="button" onClick={() => void saveFile("headroom-bills.ics", toCalendar(s, new Date())).then((e) => setError(e ?? ""))}><Icon name="paydays" />Add reminders to my calendar</button>
      <p className="muted" style={{ marginTop: 8 }}>Saves a calendar file. Open it to get a reminder at 9 am the day before each bill and on the day it’s due. If a bill changes, add it again.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
