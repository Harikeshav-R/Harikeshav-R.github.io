import { reduceMotion } from "./env";

/** Section hairlines draw once when their heading enters the viewport. */
export function initRules(): void {
  const heads = [...document.querySelectorAll<HTMLElement>(".sh")];
  const reveal = (h: Element) => h.querySelector(".fill")?.classList.add("in");
  if (reduceMotion() || !("IntersectionObserver" in window)) {
    heads.forEach(reveal);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        reveal(e.target);
        io.unobserve(e.target);
      }
    },
    { threshold: 0.9, rootMargin: "0px 0px -8% 0px" },
  );
  heads.forEach((h) => io.observe(h));
}
