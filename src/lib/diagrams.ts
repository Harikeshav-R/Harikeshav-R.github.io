export type DiagramName = "penumbra" | "leap" | "understudy" | "distill";

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

interface Style { head: number; textDy: number }
const SMALL: Style = { head: 3, textDy: 3 };

const box = (st: Style, x: number, y: number, w: number, h: number, label: string, accent = false): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${accent ? ' stroke="var(--accent)"' : ""}/>` +
  `<text x="${x + w / 2}" y="${y + h / 2 + st.textDy}" text-anchor="middle" fill="currentColor" stroke="none">${esc(label)}</text>`;

const arrow = (st: Style, x1: number, y: number, x2: number): string =>
  `<path d="M${x1} ${y}H${x2}M${x2 - st.head - 1} ${y - st.head}L${x2} ${y}L${x2 - st.head - 1} ${y + st.head}"/>`;

const label = (x: number, y: number, text: string, italic = false): string =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="currentColor" stroke="none"${italic ? ' font-style="italic"' : ""}>${esc(text)}</text>`;

const preview = (body: string): string =>
  `<svg viewBox="0 0 280 96" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true" font-family="JetBrains Mono Variable, ui-monospace, monospace" font-size="9">${body}</svg>`;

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
      box(SMALL, 160, 34, 110, 28, "TFHE or CKKS", true) +
      `<path d="M4 78H276" stroke-dasharray="2 3"/>` + label(140, 92, "inputs never leave ciphertext"),
  ),
  leap: preview(
    ["M3 Pro", "Linux VM", "Pi 3B+"].map((device, i) => box(SMALL, 28 + i * 80, 8, 64, 26, device, i === 1)).join("") +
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
