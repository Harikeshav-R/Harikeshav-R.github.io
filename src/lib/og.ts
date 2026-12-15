import { readFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

const fontDir = path.resolve("node_modules/@fontsource/newsreader/files");
let fonts: { regular: Buffer; italic: Buffer } | undefined;

async function loadFonts() {
  fonts ??= {
    regular: await readFile(path.join(fontDir, "newsreader-latin-400-normal.woff")),
    italic: await readFile(path.join(fontDir, "newsreader-latin-400-italic.woff")),
  };
  return fonts;
}

const el = (style: Record<string, string | number>, children: unknown) => ({ type: "div", props: { style, children } });

export async function renderOg({ title, kicker }: { title: string; kicker: string }): Promise<Uint8Array> {
  const f = await loadFonts();
  const tree = el(
    { display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", boxSizing: "border-box", background: "#f6f2e9", color: "#1d1a15", padding: "72px 80px", fontFamily: "Newsreader" },
    [
      el({ display: "flex", fontSize: 30, fontStyle: "italic", color: "#6a6358" }, kicker),
      el({ display: "flex", fontSize: title.length > 48 ? 64 : 84, lineHeight: 1.05, letterSpacing: "-0.02em" }, title),
      el(
        { display: "flex", justifyContent: "space-between", fontSize: 28, color: "#6a6358", borderTop: "2px solid #1d1a15", paddingTop: 24 },
        [el({ display: "flex" }, "Harikeshav Rameshkumar"), el({ display: "flex" }, "harikeshav.me")],
      ),
    ],
  );
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Newsreader", data: f.regular, weight: 400, style: "normal" },
      { name: "Newsreader", data: f.italic, weight: 400, style: "italic" },
    ],
  });
  return new Resvg(svg).render().asPng();
}
