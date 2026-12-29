import type { Cents } from "./types";

let currency = "USD";
let full = new Intl.NumberFormat(undefined, { style: "currency", currency });
let short = new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 });
export function setCurrency(c: string) {
  if (c === currency) return;
  full = new Intl.NumberFormat(undefined, { style: "currency", currency: c });
  short = new Intl.NumberFormat(undefined, { style: "currency", currency: c, maximumFractionDigits: 0 });
  currency = c;
}
export const money = (c: Cents) => full.format((c || 0) / 100);
export const money0 = (c: Cents) => short.format(Math.round((c || 0) / 100) || 0);
export const plain = (c: Cents) => (c / 100).toFixed(2);

/** "1,234.50" "(12.00)" "$5" "-3" -> cents, or null. */
export function toCents(text: string): Cents | null {
  let s = text.trim();
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (/[=*/]/.test(s) || /[a-z]/i.test(s.replace(/^[-+]?\s*[a-z]{1,3}(?=[\s$\d])|\s[a-z]{3}$/i, ""))) return null;
  s = s.replace(/[^\d.,+\-−]/g, "").replace("−", "-");
  if (/^[-+]/.test(s)) { if (s[0] === "-") neg = !neg; s = s.slice(1); }
  if (/-$/.test(s)) { neg = !neg; s = s.slice(0, -1); }
  // A final comma followed by exactly 1-2 digits is a decimal comma.
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Math.round(parseFloat(s) * 100 + 1e-7);
  return neg && n ? -n : n;
}

/** An amount field: a number, or sums such as "12.50+3*2". */
export function evalAmount(text: string): Cents | null {
  const s = text.replace(/[^\d.,+\-*/()]/g, "");
  if (!s) return null;
  if (!/[+\-*/]/.test(s.slice(1))) return toCents(s);
  const tokens = s.replace(/,(?=\d{1,2}(?:\D|$))/g, ".").replace(/,/g, "").match(/\d+\.?\d*|\.\d+|[+\-*/()]/g) ?? [];
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++];
    if (t === "-") return -atom();
    if (t === "+") return atom();
    if (t === "(") { const v = sum(); if (tokens[i++] !== ")") throw 0; return v; }
    const n = Number(t);
    if (t === undefined || isNaN(n)) throw 0;
    return n;
  };
  const product = (): number => {
    let v = atom();
    while (tokens[i] === "*" || tokens[i] === "/") v = tokens[i++] === "*" ? v * atom() : v / atom();
    return v;
  };
  const sum = (): number => {
    let v = product();
    while (tokens[i] === "+" || tokens[i] === "-") v = tokens[i++] === "+" ? v + product() : v - product();
    return v;
  };
  try {
    const v = sum();
    return i === tokens.length && isFinite(v) ? Math.round(v * 100) || 0 : null;
  } catch { return null; }
}
