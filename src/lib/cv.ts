import { formatRange } from "./dates";

export interface Role {
  id: string;
  org: string;
  role: string;
  team?: string;
  location: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM; omitted while ongoing */
  end?: string;
  bullets: readonly string[];
  tech: readonly string[];
}

export function sortRoles<T extends { start: string; org: string }>(roles: readonly T[]): T[] {
  return [...roles].sort((a, b) => b.start.localeCompare(a.start) || a.org.localeCompare(b.org));
}

export const datesOf = (r: Pick<Role, "start" | "end">): string => formatRange(r.start, r.end);

export interface ResearchThreadLike {
  id: string;
  data: {
    labFull: string;
    location: string;
    started: string;
    people: string[];
    tools: string[];
    cv: { role: string; bullets: string[] };
  };
}

export function researchRoles(threads: readonly ResearchThreadLike[], past: readonly Role[]): Role[] {
  const current: Role[] = threads.map((t) => ({
    id: t.id,
    org: t.data.labFull,
    role: t.data.cv.role,
    team: t.data.people.join(", "),
    location: t.data.location,
    start: t.data.started,
    bullets: t.data.cv.bullets,
    tech: t.data.tools,
  }));
  return sortRoles([...current, ...past]);
}
