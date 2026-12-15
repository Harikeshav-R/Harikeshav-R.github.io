import { describe, expect, it } from "vitest";
import { datesOf, researchRoles, sortRoles, type Role } from "./cv";

const role = (over: Partial<Role>): Role => ({
  id: "x", org: "Org", role: "R", location: "L", start: "2026-01", bullets: ["b"], tech: ["t"], ...over,
});

describe("sortRoles", () => {
  it("orders by start month, newest first", () => {
    const out = sortRoles([role({ id: "a", start: "2025-06" }), role({ id: "b", start: "2026-06" }), role({ id: "c", start: "2025-12" })]);
    expect(out.map((r) => r.id)).toEqual(["b", "c", "a"]);
  });
  it("breaks ties by organisation name", () => {
    const out = sortRoles([role({ id: "z", org: "Zed", start: "2026-10" }), role({ id: "a", org: "Alpha", start: "2026-10" })]);
    expect(out.map((r) => r.id)).toEqual(["a", "z"]);
  });
  it("does not mutate its input", () => {
    const input = [role({ id: "a", start: "2025-01" }), role({ id: "b", start: "2026-01" })];
    sortRoles(input);
    expect(input[0].id).toBe("a");
  });
});

describe("datesOf", () => {
  it("shows Present for an open end", () => expect(datesOf(role({ start: "2026-10" }))).toBe("Oct 2026 – Present"));
  it("shows a closed range", () => expect(datesOf(role({ start: "2023-06", end: "2023-10" }))).toBe("Jun 2023 – Oct 2023"));
});

describe("researchRoles", () => {
  const thread = (id: string, labFull: string, started: string) => ({
    id,
    data: { labFull, location: "Remote", started, people: ["Dr. A", "B"], tools: ["CUDA"], cv: { role: `${id} role`, bullets: ["x"] } },
  });
  it("merges current threads with past roles, newest first", () => {
    const threads = [
      thread("tum", "Technical University of Munich", "2026-10"),
      thread("osu", "The Ohio State University", "2026-11"),
      thread("epfl", "EPFL (École polytechnique fédérale de Lausanne)", "2026-10"),
      thread("mpi-sws", "Max Planck Institute for Software Systems", "2026-11"),
    ];
    const past = [role({ id: "iit-madras", org: "Indian Institute of Technology, Madras", start: "2023-06", end: "2023-10" })];
    expect(researchRoles(threads, past).map((r) => r.id)).toEqual(["mpi-sws", "osu", "epfl", "tum", "iit-madras"]);
  });
  it("maps thread fields onto the role shape", () => {
    const [r] = researchRoles([thread("tum", "Technical University of Munich", "2026-10")], []);
    expect(r).toMatchObject({ org: "Technical University of Munich", role: "tum role", team: "Dr. A, B", start: "2026-10", tech: ["CUDA"] });
    expect(r.end).toBeUndefined();
  });
});
