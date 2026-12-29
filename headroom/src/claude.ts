/** The parts of the claude.ai page runtime this app uses. All of it is optional. */
interface Snap { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean; hasPendingWrites: boolean } }
export interface Db {
  collection(path: string): {
    doc(id: string): { set(d: Record<string, unknown>): Promise<void> };
    onSnapshot(next: (s: { docs: Snap[]; metadata: Snap["metadata"] }) => void, error: (e: { code: string }) => void): () => void;
  };
}
interface Runtime {
  use(name: "db"): Promise<Db | null>;
  use(name: "user"): Promise<{ id(): Promise<string | null> } | null>;
  use(name: "downloads"): Promise<{ save(f: { filename: string; data: string }): Promise<void> } | null>;
  hot?: { data?: unknown; ready?(f: (d: unknown) => void): void; snapshot(f: () => unknown): void };
}
export const claude = (window as unknown as { claude?: Runtime }).claude;

/** Saves a text file. Resolves to an error message, or null when it was offered to the person. */
export async function saveFile(filename: string, data: string): Promise<string | null> {
  if (claude) {
    try {
      const d = await claude.use("downloads");
      if (!d) return "Downloads are not available here.";
      await d.save({ filename, data });
      return null;
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "declined") return null;
      if (code === "host_unavailable") return "This app can’t save files. Open Headroom in a browser to do this.";
      return "The file wasn’t saved. Try again in a moment.";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: filename.endsWith(".ics") ? "text/calendar" : "" }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return null;
}
