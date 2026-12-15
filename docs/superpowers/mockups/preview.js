// Throwaway mockup script: ?theme=light|dark, and the floating row preview.
const q = new URLSearchParams(location.search).get("theme");
if (q === "light" || q === "dark") document.documentElement.dataset.theme = q;

const S = (body) =>
  `<svg viewBox="0 0 280 96" fill="none" stroke="currentColor" stroke-width="1.25" role="img" aria-hidden="true" font-family="JetBrains Mono, monospace" font-size="9">${body}</svg>`;
const box = (x, y, w, h, t, accent) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${accent ? 'stroke="var(--accent)"' : ""}/><text x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle" fill="currentColor" stroke="none">${t}</text>`;
const arrow = (x1, y, x2) =>
  `<path d="M${x1} ${y}H${x2}M${x2 - 4} ${y - 3}L${x2} ${y}L${x2 - 4} ${y + 3}"/>`;

const DATA = {
  "penumbra-fhe": {
    stat: ["8 ops", "hand-mapped to tfhe-rs"],
    tag: "Encrypted ML inference engine (Rust + Python)",
    svg: S(
      box(4, 34, 52, 28, "ONNX") + arrow(56, 48, 82) + box(82, 34, 52, 28, "IR") + arrow(134, 48, 160) +
        box(160, 34, 62, 28, "tfhe-rs", true) + `<path d="M222 48H276" stroke-dasharray="2 3"/>` +
        `<text x="249" y="30" text-anchor="middle" fill="currentColor" stroke="none">ciphertext</text>` +
        `<path d="M4 78H276" stroke-dasharray="2 3"/><text x="140" y="92" text-anchor="middle" fill="currentColor" stroke="none">inputs never leave ciphertext</text>`,
    ),
  },
  leap: {
    stat: ["4×", "smaller footprint (INT8)"],
    tag: "Distributed LLM inference engine in C++20",
    svg: S(
      [60, 140, 220].map((x, i) => box(x - 32, 8, 64, 26, `dev ${i + 1}`, i === 1)).join("") +
        arrow(92, 21, 108) + arrow(172, 21, 188) +
        `<path d="M252 34V70H28V34" /><path d="M24 38L28 34L32 38"/>` +
        `<text x="140" y="86" text-anchor="middle" fill="currentColor" stroke="none">pipeline-parallel ring</text>`,
    ),
  },
  understudy: {
    stat: ["Z3 SMT", "formal safety veto"],
    tag: "Twin-fleet incident response agent with formal safety verification",
    svg: S(
      box(4, 8, 60, 20, "twin 1") + box(4, 38, 60, 20, "twin 2") + box(4, 68, 60, 20, "twin N") +
        arrow(64, 18, 100) + arrow(64, 48, 100) + arrow(64, 78, 100) +
        box(100, 30, 70, 36, "rubric", false) + arrow(170, 48, 196) +
        box(196, 30, 52, 36, "Z3", true) + arrow(248, 48, 276) +
        `<text x="262" y="66" text-anchor="middle" fill="currentColor" stroke="none">prod</text>`,
    ),
  },
  distill: {
    stat: ["68%", "token reduction"],
    tag: "LLM context-compression engine",
    svg: S(
      `<text x="4" y="18" fill="currentColor" stroke="none">prompt</text>` +
        Array.from({ length: 34 }, (_, i) => `<rect x="${4 + i * 8}" y="24" width="6" height="14" ${[1,2,4,5,7,8,10,11,12,14,15,17,18,19,21,22,24,25,27,28,30,31,33].includes(i) ? 'stroke-dasharray="1 2" opacity=".45"' : 'fill="var(--accent)" stroke="none"'}/>`).join("") +
        `<text x="4" y="62" fill="currentColor" stroke="none">kept</text>` +
        Array.from({ length: 11 }, (_, i) => `<rect x="${4 + i * 8}" y="68" width="6" height="14" fill="var(--accent)" stroke="none"/>`).join(""),
    ),
  },
  "rssi-prediction": { stat: null, tag: "Predicting indoor Wi-Fi signal strength without a site survey", svg: "" },
};

const pv = document.createElement("div");
pv.id = "preview";
document.body.append(pv);
let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tick = () => {
  x += (tx - x) * 0.22; y += (ty - y) * 0.22;
  pv.style.transform = `translate(${x}px, ${y}px)`;
  raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
};
const place = (e) => {
  const w = pv.offsetWidth, h = pv.offsetHeight;
  tx = Math.min(e.clientX + 44, innerWidth - w - 16);
  ty = Math.min(Math.max(e.clientY - h / 2, 12), innerHeight - h - 12);
  if (!raf) raf = requestAnimationFrame(tick);
};
document.querySelectorAll("[data-preview]").forEach((el) => {
  const d = DATA[el.dataset.preview];
  if (!d) return;
  el.addEventListener("pointerenter", (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    pv.innerHTML = d.svg
      ? `${d.svg}<div class="stat"><b>${d.stat[0]}</b> ${d.stat[1]}</div>`
      : `<div class="tag">${d.tag}</div>`;
    place(e); x = tx; y = ty; pv.style.transform = `translate(${x}px, ${y}px)`;
    pv.classList.add("on");
  });
  el.addEventListener("pointermove", (e) => {
    place(e);
    if (!reduce && e.pointerType === "mouse") pv.classList.add("on");
  });
  el.addEventListener("pointerleave", () => pv.classList.remove("on"));
});
