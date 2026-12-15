import { describe, expect, it } from "vitest";
import { excerpt, readingMinutes, showUpdateReadingTime } from "./text";

const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

describe("readingMinutes", () => {
  it("is at least 1, even for an empty body", () => expect(readingMinutes("")).toBe(1));
  it("rounds at 220 words per minute", () => {
    expect(readingMinutes(words(220))).toBe(1);
    expect(readingMinutes(words(1100))).toBe(5);
  });
  it("ignores fenced code", () => {
    expect(readingMinutes(`${words(220)}\n\n\`\`\`ts\n${words(2000)}\n\`\`\``)).toBe(1);
  });
});

describe("showUpdateReadingTime", () => {
  it("shows only above 3 minutes", () => {
    expect(showUpdateReadingTime(3)).toBe(false);
    expect(showUpdateReadingTime(4)).toBe(true);
  });
});

describe("excerpt", () => {
  it("returns short text unchanged", () => expect(excerpt("Hello world.")).toBe("Hello world."));
  it("strips headings, links, emphasis, inline code and images", () => {
    const md = "# Title\n\nSee [the paper](https://x.y) for **bold** and `code`. ![alt](a.png)";
    expect(excerpt(md)).toBe("Title See the paper for bold and code.");
  });
  it("keeps snake_case identifiers", () => expect(excerpt("use foo_bar here")).toBe("use foo_bar here"));
  it("cuts at a word boundary with an ellipsis", () => {
    const out = excerpt(words(100), 50);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out.slice(0, -1).endsWith("word")).toBe(true);
  });
  it("does not crash on one very long word", () => expect(excerpt("x".repeat(300), 20)).toBe(`${"x".repeat(20)}…`));
  it("returns an empty string for image-only bodies", () => expect(excerpt("![a](b.png)")).toBe(""));
});
