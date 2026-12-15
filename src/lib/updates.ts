export interface WithId {
  id: string;
}
export interface Dated extends WithId {
  data: { date: Date };
}

export function threadOf(id: string): string {
  const i = id.indexOf("/");
  if (i <= 0 || i === id.length - 1 || id.indexOf("/", i + 1) !== -1) {
    throw new Error(`Update id "${id}" must look like <thread>/<file>`);
  }
  return id.slice(0, i);
}

export function updateSlug(id: string): string {
  threadOf(id);
  return id.slice(id.indexOf("/") + 1);
}

export function sortNewest<T extends Dated>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || b.id.localeCompare(a.id),
  );
}

export const forThread = <T extends WithId>(items: readonly T[], thread: string): T[] =>
  items.filter((i) => threadOf(i.id) === thread);

export function latestByThread<T extends Dated>(items: readonly T[]): Map<string, Date> {
  const out = new Map<string, Date>();
  for (const i of items) {
    const t = threadOf(i.id);
    const prev = out.get(t);
    if (!prev || i.data.date > prev) out.set(t, i.data.date);
  }
  return out;
}

export function assertKnownThreads(items: readonly WithId[], known: readonly string[]): void {
  const bad = [...new Set(items.map((i) => threadOf(i.id)).filter((t) => !known.includes(t)))];
  if (bad.length > 0) {
    throw new Error(
      `Updates reference unknown research thread(s): ${bad.join(", ")}. Known threads: ${known.join(", ")}.`,
    );
  }
}
