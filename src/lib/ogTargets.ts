import { getBuilding, getNotebook, getResearch, getUpdates, getWriting } from "./collections";
import { excerpt } from "./text";
import { formatDay } from "./dates";
import { threadOf } from "./updates";

export interface OgTarget {
  slug: string;
  title: string;
  kicker: string;
}

export async function ogTargets(): Promise<OgTarget[]> {
  const [building, research, updates, writing, notebook] = await Promise.all([
    getBuilding(), getResearch(), getUpdates(), getWriting(), getNotebook(),
  ]);
  const threads = new Map(research.map((t) => [t.id, t]));
  return [
    { slug: "index", title: "Harikeshav Rameshkumar", kicker: "Low-level systems, production AI and research" },
    { slug: "cv", title: "Curriculum vitae", kicker: "Harikeshav Rameshkumar" },
    ...building.map((b) => ({ slug: `building/${b.id}`, title: b.data.title, kicker: "Building" })),
    ...research.map((t) => ({ slug: `research/${t.id}`, title: t.data.title, kicker: `Research · ${t.data.lab}` })),
    ...updates.map((u) => {
      const t = threads.get(threadOf(u.id))!;
      return { slug: `research/${u.id}`, title: u.data.title ?? `${t.data.title}: update`, kicker: `Research update · ${t.data.lab}` };
    }),
    ...writing.map((p) => ({ slug: `writing/${p.id}`, title: p.data.title, kicker: "Writing" })),
    ...notebook.map((n) => ({
      slug: `notebook/${n.id}`,
      title: n.data.title ?? (excerpt(n.body ?? "", 80) || formatDay(n.data.date)),
      kicker: "Notebook",
    })),
  ];
}
