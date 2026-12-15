import { expect, test } from "@playwright/test";

test("rss.xml is a valid channel, newest first, without notebook entries", async ({ request }) => {
  const res = await request.get("/rss.xml");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("xml");
  const xml = await res.text();
  expect(xml).toContain("<channel>");
  expect(xml).toMatch(/<title>(<!\[CDATA\[)?Harikeshav Rameshkumar/);
  expect(xml).not.toContain("/notebook/");
  const dates = [...xml.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)].map((m) => Date.parse(m[1]));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
});

test("sitemap lists the main pages and not the 404", async ({ request }) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  expect(index).toContain("sitemap-0.xml");
  const sm = await (await request.get("/sitemap-0.xml")).text();
  for (const p of ["/cv/", "/building/leap/", "/research/tum/", "/now/", "/writing/", "/notebook/"]) {
    expect(sm).toContain(`https://harikeshav.me${p}`);
  }
  expect(sm).not.toContain("/404");
});

test("robots.txt points at the sitemap", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Sitemap: https://harikeshav.me/sitemap-index.xml");
});

test("OG images exist for the paths pages reference", async ({ request }) => {
  for (const p of ["/og/index.png", "/og/cv.png", "/og/building/leap.png", "/og/research/epfl.png"]) {
    const res = await request.get(p);
    expect(res.status(), p).toBe(200);
    expect(res.headers()["content-type"], p).toBe("image/png");
    const body = await res.body();
    expect([...body.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }
});

test("every page declares an og:image that resolves", async ({ page, request }) => {
  for (const p of ["/", "/cv/", "/building/leap/", "/research/epfl/"]) {
    await page.goto(p);
    const url = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(url, p).toMatch(/^https:\/\/harikeshav\.me\/og\//);
    expect((await request.get(new URL(url!).pathname)).status(), p).toBe(200);
  }
});
