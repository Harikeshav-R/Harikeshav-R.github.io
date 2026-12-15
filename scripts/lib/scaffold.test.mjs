import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { scaffoldNote, scaffoldUpdate, slugify, threadIds } from "./scaffold.mjs";

let root;
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "scaffold-"));
  await mkdir(path.join(root, "src/content/research"), { recursive: true });
  for (const id of ["epfl", "tum"]) await writeFile(path.join(root, `src/content/research/${id}.mdx`), "---\n---\n");
});

describe("slugify", () => {
  it("lowercases and hyphenates", () => expect(slugify("Hello, World!")).toBe("hello-world"));
  it("strips accents", () => expect(slugify("Café déjà vu")).toBe("cafe-deja-vu"));
  it("returns an empty string when nothing survives", () => expect(slugify("¿?!")).toBe(""));
  it("caps the length without a trailing hyphen", () => {
    const s = slugify("word ".repeat(40));
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("threadIds", () => {
  it("lists research thread ids sorted", async () => {
    expect(await threadIds(path.join(root, "src/content/research"))).toEqual(["epfl", "tum"]);
  });
});

describe("scaffoldUpdate", () => {
  it("writes a dated file with the title in the front matter", async () => {
    const file = await scaffoldUpdate({ root, thread: "epfl", title: "First look", date: "2026-12-20" });
    expect(path.relative(root, file)).toBe("src/content/updates/epfl/2026-12-20-first-look.mdx");
    const text = await readFile(file, "utf8");
    expect(text).toContain("date: 2026-12-20");
    expect(text).toContain('title: "First look"');
    expect(text.startsWith("---\n")).toBe(true);
  });
  it("comments out the optional fields when there is no title", async () => {
    const file = await scaffoldUpdate({ root, thread: "tum", date: "2026-12-20" });
    expect(path.basename(file)).toBe("2026-12-20-update.mdx");
    const text = await readFile(file, "utf8");
    expect(text).toContain('# title: "Optional title"');
    expect(text).not.toMatch(/^title:/m);
  });
  it("never overwrites: a second file for the same day gets a numeric suffix", async () => {
    const a = await scaffoldUpdate({ root, thread: "epfl", title: "Same", date: "2026-12-20" });
    const b = await scaffoldUpdate({ root, thread: "epfl", title: "Same", date: "2026-12-20" });
    expect(path.basename(a)).toBe("2026-12-20-same.mdx");
    expect(path.basename(b)).toBe("2026-12-20-same-2.mdx");
  });
  it("rejects an unknown thread and lists the known ones", async () => {
    await expect(scaffoldUpdate({ root, thread: "mpi-sw", date: "2026-12-20" })).rejects.toThrow(/epfl, tum/);
  });
  it("rejects a malformed date", async () => {
    await expect(scaffoldUpdate({ root, thread: "epfl", date: "12/20/2026" })).rejects.toThrow(/YYYY-MM-DD/);
  });
  it("quotes titles that contain YAML-significant characters", async () => {
    const file = await scaffoldUpdate({ root, thread: "epfl", title: 'Time-slicing: "it" works', date: "2026-12-20" });
    expect(await readFile(file, "utf8")).toContain('title: "Time-slicing: \\"it\\" works"');
  });
});

describe("scaffoldNote", () => {
  it("writes into the notebook folder", async () => {
    const file = await scaffoldNote({ root, title: "A walk", date: "2026-12-20" });
    expect(path.relative(root, file)).toBe("src/content/notebook/2026-12-20-a-walk.mdx");
  });
  it("uses 'note' when there is no title", async () => {
    const file = await scaffoldNote({ root, date: "2026-12-20" });
    expect(path.basename(file)).toBe("2026-12-20-note.mdx");
  });
});
