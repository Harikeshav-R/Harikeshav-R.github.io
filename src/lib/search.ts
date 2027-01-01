export type SearchKind = "Page" | "Projects" | "Research" | "Update" | "Writing" | "Notebook" | "CV" | "Action";

export interface SearchEntry {
  title: string;
  url: string;
  kind: SearchKind;
  hint?: string;
  keywords?: string;
}

const norm = (s: string): string => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

export function rank(entries: SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return entries.slice(0, limit);

  const scored: { entry: SearchEntry; score: number; index: number }[] = [];
  entries.forEach((entry, index) => {
    const title = norm(entry.title);
    const words = title.split(/[\s\-·:]+/);
    const rest = norm(`${entry.hint ?? ""} ${entry.keywords ?? ""} ${entry.kind}`);
    let score = 0;
    for (const t of tokens) {
      if (title.startsWith(t)) score += 4;
      else if (words.some((w) => w.startsWith(t))) score += 3;
      else if (title.includes(t)) score += 2;
      else if (rest.includes(t)) score += 1;
      else return; // every token must match
    }
    scored.push({ entry, score, index });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((s) => s.entry);
}
