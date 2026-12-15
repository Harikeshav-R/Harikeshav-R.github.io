const WORDS_PER_MINUTE = 220;
const stripCode = (s: string): string => s.replace(/```[\s\S]*?```/g, " ");

export function readingMinutes(body: string): number {
  const words = stripCode(body).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export const showUpdateReadingTime = (minutes: number): boolean => minutes > 3;

export function excerpt(body: string, max = 180): string {
  const plain = stripCode(body)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/(\*\*|__|\*|~~)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const at = cut.lastIndexOf(" ");
  const base = at > 0 ? cut.slice(0, at) : cut;
  return `${base.replace(/[.,;:!?-]+$/, "")}…`;
}
