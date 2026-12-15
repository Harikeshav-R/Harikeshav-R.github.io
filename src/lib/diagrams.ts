export type DiagramName = "penumbra" | "leap" | "understudy" | "distill";

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

interface Style { head: number; textDy: number }
const SMALL: Style = { head: 3, textDy: 3 };
const LARGE: Style = { head: 5, textDy: 5 };

const box = (st: Style, x: number, y: number, w: number, h: number, label: string, accent = false): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${accent ? ' stroke="var(--accent)"' : ""}/>` +
  `<text x="${x + w / 2}" y="${y + h / 2 + st.textDy}" text-anchor="middle" fill="currentColor" stroke="none">${esc(label)}</text>`;

const arrow = (st: Style, x1: number, y: number, x2: number): string =>
  `<path d="M${x1} ${y}H${x2}M${x2 - st.head - 1} ${y - st.head}L${x2} ${y}L${x2 - st.head - 1} ${y + st.head}"/>`;

const label = (x: number, y: number, text: string, italic = false): string =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="currentColor" stroke="none"${italic ? ' font-style="italic"' : ""}>${esc(text)}</text>`;

const preview = (body: string): string =>
  `<svg viewBox="0 0 280 96" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true" font-family="JetBrains Mono Variable, ui-monospace, monospace" font-size="9">${body}</svg>`;

const figure = (aria: string, body: string): string =>
  `<svg viewBox="0 0 640 170" fill="none" stroke="currentColor" stroke-width="1.25" role="img" aria-label="${esc(aria)}" font-family="Newsreader Variable, serif" font-size="15">${body}</svg>`;

const tokens = (x0: number, y: number, dim: Set<number>, count: number, step: number, w: number, h: number): string =>
  Array.from({ length: count }, (_, i) =>
    dim.has(i)
      ? `<rect x="${x0 + i * step}" y="${y}" width="${w}" height="${h}" stroke-dasharray="1 2" opacity=".45"/>`
      : `<rect x="${x0 + i * step}" y="${y}" width="${w}" height="${h}" fill="var(--accent)" stroke="none"/>`,
  ).join("");

const DIM = new Set([1, 2, 4, 5, 7, 8, 10, 11, 12, 14, 15, 17, 18, 19, 21, 22, 24, 25, 27, 28, 30, 31, 33]);
const KEPT = 34 - DIM.size; // 11 of 34 tokens survive

export const previews: Record<DiagramName, string> = {
  penumbra: preview(
    box(SMALL, 4, 34, 52, 28, "ONNX") + arrow(SMALL, 56, 48, 82) +
      box(SMALL, 82, 34, 52, 28, "IR") + arrow(SMALL, 134, 48, 160) +
      box(SMALL, 160, 34, 62, 28, "tfhe-rs", true) +
      `<path d="M222 48H276" stroke-dasharray="2 3"/>` + label(249, 30, "ciphertext") +
      `<path d="M4 78H276" stroke-dasharray="2 3"/>` + label(140, 92, "inputs never leave ciphertext"),
  ),
  leap: preview(
    [60, 140, 220].map((x, i) => box(SMALL, x - 32, 8, 64, 26, `dev ${i + 1}`, i === 1)).join("") +
      arrow(SMALL, 92, 21, 108) + arrow(SMALL, 172, 21, 188) +
      `<path d="M252 34V70H28V34"/><path d="M24 38L28 34L32 38"/>` + label(140, 86, "pipeline-parallel ring"),
  ),
  understudy: preview(
    box(SMALL, 4, 8, 60, 20, "twin 1") + box(SMALL, 4, 38, 60, 20, "twin 2") + box(SMALL, 4, 68, 60, 20, "twin N") +
      arrow(SMALL, 64, 18, 100) + arrow(SMALL, 64, 48, 100) + arrow(SMALL, 64, 78, 100) +
      box(SMALL, 100, 30, 70, 36, "rubric") + arrow(SMALL, 170, 48, 196) +
      box(SMALL, 196, 30, 52, 36, "Z3", true) + arrow(SMALL, 248, 48, 276) + label(262, 66, "prod"),
  ),
  distill: preview(
    `<text x="4" y="18" fill="currentColor" stroke="none">prompt</text>` + tokens(4, 24, DIM, 34, 8, 6, 14) +
      `<text x="4" y="62" fill="currentColor" stroke="none">kept</text>` + tokens(4, 68, new Set(), KEPT, 8, 6, 14),
  ),
};

export const figures: Record<DiagramName, { svg: string; caption: string }> = {
  penumbra: {
    svg: figure(
      "ONNX graph, versioned IR, tfhe-rs operations on ciphertext",
      box(LARGE, 10, 20, 130, 56, "ONNX graph") + arrow(LARGE, 140, 48, 190) +
        box(LARGE, 190, 20, 130, 56, "Versioned IR") + arrow(LARGE, 320, 48, 370) +
        box(LARGE, 370, 20, 130, 56, "tfhe-rs", true) + arrow(LARGE, 500, 48, 540) + label(583, 53, "ciphertext") +
        `<path d="M10 118H630" stroke-dasharray="2 4"/>` + label(320, 150, "inputs and outputs stay in ciphertext", true),
    ),
    caption: "Figure 1. A model becomes an ONNX graph, then a versioned IR, then tfhe-rs operations on ciphertext.",
  },
  leap: {
    svg: figure(
      "Three devices in a ring passing activations",
      box(LARGE, 40, 20, 130, 50, "device 1") + box(LARGE, 255, 20, 130, 50, "device 2", true) + box(LARGE, 470, 20, 130, 50, "device 3") +
        arrow(LARGE, 170, 45, 255) + arrow(LARGE, 385, 45, 470) +
        `<path d="M535 70V130H105V70M100 78L105 70L110 78"/>` + label(320, 152, "pipeline-parallel ring", true),
    ),
    caption: "Figure 1. Pipeline-parallel ring, three devices shown.",
  },
  understudy: {
    svg: figure(
      "Candidate fixes rehearsed on twins, scored by a rubric, checked by a Z3 safety kernel, then applied to production",
      box(LARGE, 10, 8, 110, 34, "twin 1") + box(LARGE, 10, 56, 110, 34, "twin 2") + box(LARGE, 10, 104, 110, 34, "twin N") +
        `<path d="M120 25H160M120 73H160M120 121H160M160 25V121"/>` + arrow(LARGE, 160, 73, 200) +
        box(LARGE, 200, 53, 110, 40, "rubric") + arrow(LARGE, 310, 73, 350) +
        box(LARGE, 350, 43, 120, 60, "Z3 safety kernel", true) + arrow(LARGE, 470, 73, 510) +
        box(LARGE, 510, 53, 120, 40, "production") + label(320, 162, "rehearse on twins, then a formal veto", true),
    ),
    caption: "Figure 1. Candidate fixes are rehearsed on twins and scored, then checked by the Z3 safety kernel before production.",
  },
  distill: {
    svg: figure(
      "A classifier scores each prompt token and only the necessary tokens are kept",
      `<text x="10" y="24" fill="currentColor" stroke="none">prompt</text>` + tokens(10, 34, DIM, 34, 15, 11, 22) +
        `<path d="M320 56V70M315 65L320 70L325 65"/>` + box(LARGE, 220, 72, 200, 32, "BERT scores each token") +
        `<path d="M320 104V120M315 115L320 120L325 115"/>` +
        `<text x="10" y="148" fill="currentColor" stroke="none">kept</text>` + tokens(60, 128, new Set(), KEPT, 15, 11, 22) +
        label(320, 164, "illustrative", true),
    ),
    caption: "Figure 1. A classifier scores each token and only the necessary ones are kept (illustrative).",
  },
};

export interface PreviewInput {
  diagram?: DiagramName;
  stat?: { value: string; label: string };
  tagline: string;
}

/** HTML placed inside <template data-preview-tpl>; the browser script copies it into #preview. */
export function previewHtml({ diagram, stat, tagline }: PreviewInput): string {
  if (diagram && stat) {
    return `${previews[diagram]}<div class="stat"><b>${esc(stat.value)}</b> ${esc(stat.label)}</div>`;
  }
  return `<div class="tag">${esc(tagline)}</div>`;
}
