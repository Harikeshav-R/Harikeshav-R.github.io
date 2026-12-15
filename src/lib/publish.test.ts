import { describe, expect, it } from "vitest";
import { isPublished, published } from "./publish";

const now = new Date("2026-12-20T07:00:00Z");

describe("isPublished", () => {
  it("publishes past dates", () => expect(isPublished({ date: new Date("2026-12-19") }, now)).toBe(true));
  it("publishes a date equal to the build instant", () => expect(isPublished({ date: new Date(now) }, now)).toBe(true));
  it("hides a date one millisecond in the future", () =>
    expect(isPublished({ date: new Date(now.getTime() + 1) }, now)).toBe(false));
  it("hides drafts even when the date has passed", () =>
    expect(isPublished({ draft: true, date: new Date("2026-01-01") }, now)).toBe(false));
});

describe("published", () => {
  it("filters a list and keeps order", () => {
    const items = [
      { id: "a", data: { date: new Date("2026-12-01") } },
      { id: "b", data: { date: new Date("2027-01-01") } },
      { id: "c", data: { date: new Date("2026-11-01"), draft: true } },
      { id: "d", data: { date: new Date("2026-10-01") } },
    ];
    expect(published(items, now).map((i) => i.id)).toEqual(["a", "d"]);
  });
});
