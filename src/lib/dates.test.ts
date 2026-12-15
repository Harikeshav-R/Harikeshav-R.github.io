import { describe, expect, it } from "vitest";
import {
  dateline, formatDay, formatMonthYear, formatRange, formatShortDay, formatShortMonthYear, isoDay,
} from "./dates";

describe("dates", () => {
  it("builds the dateline", () => {
    expect(dateline(new Date("2026-12-14T12:00:00Z"))).toBe("Columbus, Ohio · December 2026");
  });
  it("formats in UTC so a late UTC evening never rolls into the next month", () => {
    expect(formatMonthYear(new Date("2026-12-31T23:30:00Z"))).toBe("December 2026");
    expect(formatDay(new Date("2026-12-31T23:30:00Z"))).toBe("December 31, 2026");
  });
  it("formats days and months", () => {
    expect(formatDay(new Date("2026-12-20"))).toBe("December 20, 2026");
    expect(formatShortDay(new Date("2026-12-20"))).toBe("Dec 20, 2026");
    expect(formatShortMonthYear(new Date("2026-11-05"))).toBe("Nov 2026");
    expect(isoDay(new Date("2026-12-20T18:00:00Z"))).toBe("2026-12-20");
  });
  it("formats ranges with an open end as Present", () => {
    expect(formatRange("2026-10")).toBe("Oct 2026 – Present");
    expect(formatRange("2023-06", "2023-10")).toBe("Jun 2023 – Oct 2023");
  });
  it("rejects malformed months", () => {
    expect(() => formatRange("2026-13")).toThrow();
    expect(() => formatRange("Oct 2026")).toThrow();
  });
});
