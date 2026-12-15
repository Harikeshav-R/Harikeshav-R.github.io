import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { checkSite, extractRefs, internalTarget, pagePathOf } from "./links.mjs";

let dist;
const put = async (rel, body = "") => {
  await mkdir(path.dirname(path.join(dist, rel)), { recursive: true });
  await writeFile(path.join(dist, rel), body);
};

beforeEach(async () => {
  dist = await mkdtemp(path.join(os.tmpdir(), "dist-"));
});

describe("pagePathOf", () => {
  it("maps files to URL paths", () => {
    expect(pagePathOf("/d", "/d/index.html")).toBe("/");
    expect(pagePathOf("/d", "/d/cv/index.html")).toBe("/cv/");
    expect(pagePathOf("/d", "/d/404.html")).toBe("/404.html");
  });
});

describe("extractRefs", () => {
  it("preserves commas inside srcset URLs and separates descriptorless candidates", () => {
    expect(extractRefs('<img srcset="/img/a,b.png 1x, /img/c.png 2x"><source srcset="/a.png, /b.png">'))
      .toEqual(["/img/a,b.png", "/img/c.png", "/a.png", "/b.png"]);
  });
  it("does not split descriptors at commas inside parentheses", () => {
    expect(extractRefs('<img srcset="/a.png future(1, 2), /b.png 2x">')).toEqual(["/a.png", "/b.png"]);
  });
  it("collects href, src and og:image", () => {
    const refs = extractRefs(
      '<a href="/a/">x</a><img src="/i.png"><meta property="og:image" content="https://harikeshav.me/og/a.png"><template><a href="/t/">t</a></template>',
    );
    expect(refs).toEqual(expect.arrayContaining(["/a/", "/i.png", "https://harikeshav.me/og/a.png", "/t/"]));
  });
});

describe("internalTarget", () => {
  it("ignores external, mailto and data refs", () => {
    expect(internalTarget("https://example.com/x", "/")).toBeNull();
    expect(internalTarget("mailto:a@b.c", "/")).toBeNull();
    expect(internalTarget("data:image/png;base64,AAAA", "/")).toBeNull();
  });
  it("resolves site URLs, relative paths and fragments", () => {
    expect(internalTarget("https://harikeshav.me/cv/#skills", "/")).toEqual({ pathname: "/cv/", hash: "skills" });
    expect(internalTarget("#top", "/now/")).toEqual({ pathname: "/now/", hash: "top" });
    expect(internalTarget("../cv/", "/now/")).toEqual({ pathname: "/cv/", hash: "" });
  });
});

describe("checkSite", () => {
  it("checks img and source srcset candidates while ignoring data URLs", async () => {
    await put("index.html", '<img srcset="/img/a.png 1x, /img/b.png 2x"><source srcset="data:image/png;base64,AAAA 1x, /img/c.png 2x">');
    await put("img/b.png");
    await put("img/c.png");
    expect(await checkSite(dist)).toEqual(["index.html: broken link /img/a.png"]);
    await put("img/a.png");
    expect(await checkSite(dist)).toEqual([]);
  });
  it("reports missing source srcset candidates after a data URL", async () => {
    await put("index.html", '<source srcset="data:image/png;base64,AAAA 1x, /img/missing.png 2x">');
    expect(await checkSite(dist)).toEqual(["index.html: broken link /img/missing.png"]);
  });
  it("checks candidates following a descriptorless data URL", async () => {
    await put("index.html", '<img srcset="data:image/png;base64,AAAA, /img/missing.png">');
    expect(await checkSite(dist)).toEqual(["index.html: broken link /img/missing.png"]);
  });
  it("ignores canonical links but reports broken anchors", async () => {
    await put("index.html", '<link rel="canonical" href="https://harikeshav.me/missing/"><a href="/broken/">broken</a>');
    expect(await checkSite(dist)).toEqual(["index.html: broken link /broken/"]);
  });
  it("passes a consistent site", async () => {
    await put("index.html", '<a href="/cv/">cv</a><a href="/cv/#industry">i</a><a href="#here" id="here">h</a><a href="/CV.pdf">p</a><a href="https://x.dev">e</a>');
    await put("cv/index.html", '<h2 id="industry">Industry</h2>');
    await put("CV.pdf", "%PDF-");
    expect(await checkSite(dist)).toEqual([]);
  });
  it("reports a missing page, a missing fragment and a missing og image", async () => {
    await put("index.html", '<a href="/missing/">m</a><a href="/cv/#nope">f</a><meta property="og:image" content="https://harikeshav.me/og/index.png">');
    await put("cv/index.html", '<h2 id="industry">Industry</h2>');
    const errors = await checkSite(dist);
    expect(errors).toEqual([
      "index.html: broken link /missing/",
      "index.html: broken link https://harikeshav.me/og/index.png",
      "index.html: missing fragment /cv/#nope",
    ].sort());
  });
  it("accepts extensionless URLs that map to a directory index", async () => {
    await put("index.html", '<a href="/cv">cv</a>');
    await put("cv/index.html", "<h1>cv</h1>");
    expect(await checkSite(dist)).toEqual([]);
  });
});
