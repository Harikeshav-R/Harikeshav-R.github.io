import { describe, expect, it } from "vitest";
import { rank, type SearchEntry } from "./search";

const e = (title: string, extra: Partial<SearchEntry> = {}): SearchEntry => ({ title, url: `/${title}`, kind: "Page", ...extra });
const entries: SearchEntry[] = [
  e("Home"),
  e("LEAP", { kind: "Building", hint: "Runs Llama 3 70B", keywords: "C++20 distributed inference" }),
  e("Penumbra-FHE", { kind: "Building", keywords: "Rust encryption" }),
  e("GPU TLB characterization", { kind: "Research", hint: "TU Munich", keywords: "CUDA benchmark" }),
  e("GPU resource sharing for robotic learning", { kind: "Research", hint: "EPFL" }),
  e("Download CV", { kind: "Action", keywords: "resume pdf" }),
];

describe("rank", () => {
  it("returns the first entries for an empty query, honoring the limit", () => {
    expect(rank(entries, "  ", 3).map((x) => x.title)).toEqual(["Home", "LEAP", "Penumbra-FHE"]);
  });
  it("finds a title by prefix, ignoring case", () => expect(rank(entries, "leap")[0].title).toBe("LEAP"));
  it("matches words inside a title", () => expect(rank(entries, "fhe")[0].title).toBe("Penumbra-FHE"));
  it("requires every token to match somewhere", () => {
    expect(rank(entries, "gpu tlb").map((x) => x.title)).toEqual(["GPU TLB characterization"]);
    expect(rank(entries, "gpu zzz")).toEqual([]);
  });
  it("matches hints and keywords below title matches", () => {
    expect(rank(entries, "cuda").map((x) => x.title)).toEqual(["GPU TLB characterization"]);
    expect(rank(entries, "resume")[0].title).toBe("Download CV");
  });
  it("ranks a title-prefix match above a keyword-only match", () => {
    const list = [e("Other", { keywords: "gpu" }), e("GPU notes")];
    expect(rank(list, "gpu").map((x) => x.title)).toEqual(["GPU notes", "Other"]);
  });
  it("ignores accents", () => expect(rank([e("Café notes")], "cafe")).toHaveLength(1));
  it("keeps original order for equal scores", () => {
    const list = [e("Alpha one"), e("Alpha two")];
    expect(rank(list, "alpha").map((x) => x.title)).toEqual(["Alpha one", "Alpha two"]);
  });
  it("respects the limit", () => expect(rank(entries, "g", 1)).toHaveLength(1));
});
