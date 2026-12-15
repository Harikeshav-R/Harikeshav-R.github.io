import { describe, expect, it } from "vitest";
import { assertKnownThreads, forThread, latestByThread, sortNewest, threadOf, updateSlug } from "./updates";

const u = (id: string, date: string) => ({ id, data: { date: new Date(date) } });

describe("threadOf / updateSlug", () => {
  it("splits an id at the first slash", () => {
    expect(threadOf("mpi-sws/2026-12-20-first")).toBe("mpi-sws");
    expect(updateSlug("mpi-sws/2026-12-20-first")).toBe("2026-12-20-first");
  });
  it("throws for ids that are not <thread>/<file>", () => {
    expect(() => threadOf("no-slash")).toThrow(/<thread>\/<file>/);
    expect(() => threadOf("/x")).toThrow();
    expect(() => threadOf("x/")).toThrow();
  });
  it("rejects nested ids in threadOf", () => {
    expect(() => threadOf("epfl/typo/file")).toThrow("must look like <thread>/<file>");
  });
  it("rejects nested ids in updateSlug", () => {
    expect(() => updateSlug("epfl/typo/file")).toThrow("must look like <thread>/<file>");
  });
});

describe("sortNewest", () => {
  it("sorts by date descending and breaks ties by id descending, without mutating", () => {
    const input = [u("a/1", "2026-12-01"), u("a/3", "2026-12-05"), u("a/2", "2026-12-05")];
    expect(sortNewest(input).map((x) => x.id)).toEqual(["a/3", "a/2", "a/1"]);
    expect(input[0].id).toBe("a/1");
  });
});

describe("forThread / latestByThread", () => {
  const items = [u("epfl/x", "2026-12-02"), u("tum/y", "2026-12-09"), u("epfl/z", "2026-12-12")];
  it("filters by thread", () => expect(forThread(items, "epfl").map((i) => i.id)).toEqual(["epfl/x", "epfl/z"]));
  it("finds the latest date per thread", () => {
    const m = latestByThread(items);
    expect(m.get("epfl")?.toISOString().slice(0, 10)).toBe("2026-12-12");
    expect(m.get("tum")?.toISOString().slice(0, 10)).toBe("2026-12-09");
    expect(m.has("osu")).toBe(false);
  });
});

describe("assertKnownThreads", () => {
  const known = ["mpi-sws", "osu", "epfl", "tum"];
  it("passes when every update belongs to a known thread", () => {
    expect(() => assertKnownThreads([u("epfl/a", "2026-01-01")], known)).not.toThrow();
  });
  it("names the unknown thread so a typo fails the build loudly", () => {
    expect(() => assertKnownThreads([u("mpi-sw/a", "2026-01-01")], known)).toThrow(/mpi-sw/);
  });
  it("passes for an empty list", () => expect(() => assertKnownThreads([], known)).not.toThrow());
});
