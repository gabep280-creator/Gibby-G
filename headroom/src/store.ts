import { produce } from "immer";
import { useSyncExternalStore } from "react";
import { claude, type Db } from "./claude";
import { setCurrency } from "./engine/money";
import { canon, fromShards, toShards, type Shards } from "./engine/shards";
import type { State } from "./engine/types";

export type Sync = "loading" | "waiting" | "saved" | "saving" | "error" | "local" | "demo";
interface Store {
  /** null until a budget exists. */
  budget: State | null;
  sync: Sync;
  problem?: string;
  toast?: { text: string; undo: boolean; key: number };
}

let store: Store = { budget: null, sync: "loading" };
const subs = new Set<() => void>();
const set = (p: Partial<Store>) => {
  store = { ...store, ...p };
  if (store.budget) setCurrency(store.budget.currency);
  subs.forEach((f) => f());
};
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => store);
export const getBudget = () => store.budget;

// ---- editing and undo ----

let past: (State | null)[] = [], future: (State | null)[] = [];
let toastKey = 0;
export const say = (text: string, undo = false) => set({ toast: { text, undo, key: ++toastKey } });
export const hush = () => set({ toast: undefined });

/** Every change goes through here. Pass a label to confirm it with an Undo button. */
export function edit(fn: (s: State) => void, label?: string) {
  if (!store.budget) return;
  const next = produce(store.budget, (d) => { fn(d as State); });
  if (next === store.budget) return;
  replace(next, label);
}
export function replace(next: State | null, label?: string) {
  past = [...past.slice(-99), store.budget];
  future = [];
  set({ budget: next, ...(label ? { toast: { text: label, undo: true, key: ++toastKey } } : {}) });
  changed();
}
const step = (from: "past" | "future") => {
  const list = from === "past" ? past : future;
  if (!list.length) return;
  const to = list.pop()!;
  (from === "past" ? future : past).push(store.budget);
  set({ budget: to, toast: { text: from === "past" ? "Undone" : "Redone", undo: false, key: ++toastKey } });
  changed();
};
export const undo = () => step("past");
export const redo = () => step("future");

// ---- sample mode: nothing is saved ----

let before: Store | null = null;
export function startDemo(s: State) {
  before = store;
  past = []; future = [];
  set({ budget: s, sync: "demo" });
}
export function endDemo() {
  past = []; future = [];
  set({ budget: before?.budget ?? null, sync: before?.sync ?? "local", toast: undefined });
  before = null;
}
/** Where storage news goes while the sample is open. */
const setReal = (p: Partial<Store>) => {
  if (before) before = { ...before, ...p };
  else set(p);
};
const real = () => before ?? store;

// ---- saving ----

let cloud: ReturnType<Db["collection"]> | null = null;
/** Each stored document as last read or written. */
const known = new Map<string, string>();
let timer = 0, writing = false;
const KEY = "headroom.v1";

function changed() {
  if (store.sync === "demo") return;
  set({ sync: cloud ? "saving" : store.sync === "error" ? "error" : "local" });
  clearTimeout(timer);
  timer = window.setTimeout(flush, 350);
}

function dirty(): [string, string][] {
  const now = toShards(real().budget);
  const out: [string, string][] = [];
  for (const [id, body] of Object.entries(now)) {
    const j = canon(body);
    if (known.get(id) !== j) out.push([id, j]);
  }
  for (const [id, j] of known) if (!now[id] && j !== "{}") out.push([id, "{}"]);
  return out;
}

async function flush() {
  timer = 0;
  if (!cloud) {
    try {
      localStorage.setItem(KEY, JSON.stringify(toShards(real().budget)));
    } catch { setReal({ sync: "error", problem: "This browser is not letting the app save. Export a backup before you close it." }); }
    return;
  }
  if (writing) return;
  writing = true;
  try {
    for (let list = dirty(), tries = 0; list.length; list = dirty()) {
      const [id, j] = list[0];
      try {
        await cloud.doc(id).set(JSON.parse(j));
        known.set(id, j);
        tries = 0;
      } catch (e) {
        const code = (e as { code?: string }).code;
        const transient = code === "unavailable" || code === "resource_exhausted";
        if (!transient || ++tries > 3) throw e;
        await new Promise((r) => setTimeout(r, 800 * tries + Math.random() * 400));
      }
    }
    setReal({ sync: "saved", problem: undefined });
  } catch (e) {
    const code = (e as { code?: string }).code;
    setReal({
      sync: "error",
      problem: code === "quota_exceeded" ? "Storage is full, so the latest changes are not saved. Export a backup now."
        : "The latest changes are not saved yet. Check your connection, then try again.",
    });
  } finally { writing = false; }
}
export const retrySave = () => { set({ sync: "saving" }); void flush(); };

function useLocal(problem?: string) {
  let budget: State | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) budget = fromShards(JSON.parse(raw) as Shards);
  } catch { problem ??= "This browser is not letting the app save. Export a backup before you close it."; }
  setReal({ budget, sync: "local", problem });
}

export async function boot() {
  if (!claude) {
    useLocal();
    window.addEventListener("storage", (e) => {
      if (e.key === KEY && !before) useLocal();
    });
    return;
  }
  const slow = setTimeout(() => setReal({ sync: "waiting" }), 10_000);
  const [db, user] = await Promise.all([claude.use("db").catch(() => null), claude.use("user").catch(() => null)]);
  const id = await user?.id().catch(() => null);
  if (!db || !id) {
    clearTimeout(slow);
    useLocal("Your account's storage is not available here, so this budget is only kept in this browser. Export a backup often.");
    return;
  }
  // data/users/<id> is private to the signed-in person, even on a shared page.
  const col = db.collection("data/users/" + id);
  col.onSnapshot((snap) => {
    // Wait for the store's own answer: a cached copy can be older than another device's changes.
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    clearTimeout(slow);
    const first = !cloud;
    const unsaved = first ? new Set<string>() : new Set(dirty().map(([k]) => k));
    let news = false;
    const merged: Shards = first ? {} : toShards(real().budget);
    for (const d of snap.docs) {
      const body = d.data() ?? {};
      const j = canon(body);
      if (unsaved.has(d.id)) continue; // an edit made here and not yet saved wins
      merged[d.id] = body;
      if (known.get(d.id) !== j) news = true;
      known.set(d.id, j);
    }
    cloud = col;
    if (first || news) {
      if (!before) { past = []; future = []; }
      setReal({ budget: fromShards(merged), ...(first || !unsaved.size ? { sync: "saved" as const, problem: undefined } : {}) });
    }
  }, () => {
    clearTimeout(slow);
    if (cloud) { cloud = null; setReal({ sync: "error", problem: "Lost the connection to your saved budget. Reload the page before making more changes." }); }
    else useLocal("Your account's storage could not be reached, so this budget is only kept in this browser.");
  });
}

// Kept in this browser only: write the last edit now instead of losing it with the page.
window.addEventListener("pagehide", () => { if (timer && !cloud) { clearTimeout(timer); void flush(); } });
window.addEventListener("beforeunload", (e) => {
  if (store.sync === "saving" || store.sync === "error") { void flush(); e.preventDefault(); }
});
