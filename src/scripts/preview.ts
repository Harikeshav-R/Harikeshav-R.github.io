import { finePointer, onReduceMotion, reduceMotion } from "./env";

export function initPreview(): void {
  if (!finePointer() || reduceMotion()) return;
  const rows = [...document.querySelectorAll<HTMLElement>(".row")].filter((r) =>
    r.querySelector("template[data-preview-tpl]"),
  );
  if (rows.length === 0) return;

  const pv = document.createElement("div");
  pv.id = "preview";
  pv.setAttribute("aria-hidden", "true");
  document.body.append(pv);

  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const controller = new AbortController();
  const signal = controller.signal;
  onReduceMotion(() => {
    controller.abort();
    cancelAnimationFrame(raf);
    pv.remove();
  });
  const tick = () => {
    x += (tx - x) * 0.22;
    y += (ty - y) * 0.22;
    pv.style.transform = `translate(${x}px, ${y}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };
  const place = (e: PointerEvent) => {
    const w = pv.offsetWidth, h = pv.offsetHeight;
    tx = Math.min(e.clientX + 44, innerWidth - w - 16);
    ty = Math.min(Math.max(e.clientY - h / 2, 12), innerHeight - h - 12);
    if (!raf) raf = requestAnimationFrame(tick);
  };

  for (const row of rows) {
    const tpl = row.querySelector<HTMLTemplateElement>("template[data-preview-tpl]");
    if (!tpl) continue;
    row.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      pv.innerHTML = tpl.innerHTML;
      place(e);
      x = tx; y = ty;
      pv.style.transform = `translate(${x}px, ${y}px)`;
      pv.classList.add("on");
    }, { signal });
    row.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      place(e);
      pv.classList.add("on"); // returns after inertial scrolling hid it
    }, { signal });
    row.addEventListener("pointerleave", () => pv.classList.remove("on"), { signal });
  }
}
