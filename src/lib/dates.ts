const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export const formatMonthYear = (d: Date): string => MONTH_YEAR.format(d);
export const dateline = (d: Date): string => `Columbus, Ohio · ${formatMonthYear(d)}`;
