const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" });

const MONTH_YEAR = fmt({ month: "long", year: "numeric" });
const SHORT_MONTH_YEAR = fmt({ month: "short", year: "numeric" });
const DAY = fmt({ month: "long", day: "numeric", year: "numeric" });
const SHORT_DAY = fmt({ month: "short", day: "numeric", year: "numeric" });

export const formatMonthYear = (d: Date): string => MONTH_YEAR.format(d);
export const formatShortMonthYear = (d: Date): string => SHORT_MONTH_YEAR.format(d);
export const formatDay = (d: Date): string => DAY.format(d);
export const formatShortDay = (d: Date): string => SHORT_DAY.format(d);
export const isoDay = (d: Date): string => d.toISOString().slice(0, 10);
export const dateline = (d: Date): string => `Columbus, Ohio · ${formatMonthYear(d)}`;

function parseMonth(s: string): Date {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) throw new Error(`Expected YYYY-MM, got "${s}"`);
  return new Date(`${s}-01T00:00:00Z`);
}

/** "2026-10" -> "Oct 2026 – Present"; ("2023-06", "2023-10") -> "Jun 2023 – Oct 2023". */
export function formatRange(start: string, end?: string): string {
  const from = formatShortMonthYear(parseMonth(start));
  const to = end ? formatShortMonthYear(parseMonth(end)) : "Present";
  return `${from} – ${to}`;
}
