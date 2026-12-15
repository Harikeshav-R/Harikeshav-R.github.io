import Lenis from "lenis";
import { onReduceMotion, reduceMotion } from "./env";

/** Heavy, smooth scroll. Native touch scrolling is untouched; skipped under reduced motion. */
export function initSmoothScroll(): void {
  if (reduceMotion()) return;
  const lenis = new Lenis({
    autoRaf: true,
    lerp: 0.055,
    wheelMultiplier: 0.85,
    anchors: true,
    stopInertiaOnNavigate: true,
  });
  const drift = [...document.querySelectorAll<HTMLElement>("[data-drift]")];
  const preview = document.getElementById("preview");
  const controller = new AbortController();
  onReduceMotion(() => {
    controller.abort();
    lenis.destroy();
    for (const el of drift) el.style.removeProperty("translate");
  });
  lenis.on("scroll", ({ scroll, velocity }: { scroll: number; velocity: number }) => {
    for (const el of drift) el.style.translate = `0 ${(scroll * Number(el.dataset.drift)).toFixed(2)}px`;
    if (Math.abs(velocity) > 0.4) preview?.classList.remove("on");
    document.dispatchEvent(new CustomEvent("hk:scroll"));
  });
  document.addEventListener("hk:modal", (e) => {
    if ((e as CustomEvent<boolean>).detail) lenis.stop();
    else lenis.start();
  }, { signal: controller.signal });
}
