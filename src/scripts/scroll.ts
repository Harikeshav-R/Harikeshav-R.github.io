import { onReduceMotion, reduceMotion } from "./env";

export function initScrollEffects(): void {
  if (reduceMotion()) return;
  const drift = [...document.querySelectorAll<HTMLElement>("[data-drift]")];
  const preview = document.getElementById("preview");
  const controller = new AbortController();
  onReduceMotion(() => {
    controller.abort();
    for (const el of drift) el.style.removeProperty("translate");
  });
  addEventListener("scroll", () => {
    for (const el of drift) el.style.translate = `0 ${(scrollY * Number(el.dataset.drift)).toFixed(2)}px`;
    preview?.classList.remove("on");
    document.dispatchEvent(new CustomEvent("hk:scroll"));
  }, { passive: true, signal: controller.signal });
}
