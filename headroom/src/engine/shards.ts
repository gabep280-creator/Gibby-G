import { emptyState, type State, type Tx } from "./types";
import { monthOf } from "./dates";

/**
 * The budget is stored as small documents, so that two devices rarely touch the same one:
 * "core" for the setup, one per year of assignments, one per month of transactions.
 */
export type Shards = Record<string, Record<string, unknown>>;

export function toShards(s: State | null): Shards {
  if (!s) return {};
  const { assigned, txs, ...core } = s;
  const out: Shards = { core: { ...core } };
  for (const [m, a] of Object.entries(assigned)) {
    const d = (out["plan-" + m.slice(0, 4)] ??= { months: {} });
    (d.months as State["assigned"])[m] = a;
  }
  for (const t of txs) ((out["tx-" + monthOf(t.date)] ??= { txs: [] }).txs as Tx[]).push(t);
  return JSON.parse(JSON.stringify(out));
}

export function fromShards(d: Shards): State | null {
  if (!d.core || d.core.v !== 1) return null;
  const s: State = { ...emptyState(), ...(structuredClone(d.core) as Partial<State>), assigned: {}, txs: [] };
  for (const [id, body] of Object.entries(d)) {
    if (id.startsWith("plan-")) Object.assign(s.assigned, structuredClone(body.months ?? {}));
    // Moving a transaction to another month touches two documents; never show it twice between them.
    if (id.startsWith("tx-")) s.txs.push(...structuredClone((body.txs ?? []) as Tx[]));
  }
  const seen = new Set<string>();
  s.txs = s.txs.filter((t) => !seen.has(t.id) && seen.add(t.id));
  return s;
}

/** JSON with sorted keys, so equal documents compare equal. */
export const canon = (x: unknown): string =>
  JSON.stringify(x, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v);
