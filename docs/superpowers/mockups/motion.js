// Throwaway mockup script: custom cursor, scroll-drawn rules, heavy inertial scroll (Lenis).
(() => {
let refreshCursor = () => {};
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

// Section rules draw once when they enter the viewport.
const fills = document.querySelectorAll(".sh .fill");
if (reduce || !("IntersectionObserver" in window)) {
  fills.forEach((f) => f.classList.add("in"));
} else {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.querySelector(".fill")?.classList.add("in");
      io.unobserve(e.target);
    }),
    { threshold: 0.9, rootMargin: "0px 0px -8% 0px" },
  );
  fills.forEach((f) => io.observe(f.parentElement));
}

if (fine && !reduce) {
  const cur = document.createElement("div");
  cur.id = "cur";
  cur.innerHTML = "<i></i>";
  document.body.append(cur);

  let x = 0, y = 0, cx = 0, cy = 0, raf = 0, shown = false;
  const root = document.documentElement;

  const draw = () => {
    cx += (x - cx) * 0.3;
    cy += (y - cy) * 0.3;
    cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(draw) : 0;
  };
  const show = () => {
    if (shown) return;
    shown = true;
    cx = x; cy = y;
    cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    root.classList.add("has-cursor");
    cur.classList.add("on");
  };
  const hide = () => {
    shown = false;
    root.classList.remove("has-cursor");
    cur.classList.remove("on");
  };
  const mode = (t) => {
    if (!(t instanceof Element)) return "";
    if (t.closest(".row")) return "row";
    if (t.closest("a, button, summary, [role=button]")) return "link";
    if (t.closest("p, h1, h2, .deck")) return "text";
    return "";
  };

  const setMode = (t) => {
    cur.className = (shown ? "on " : "") + mode(t) + (cur.classList.contains("down") ? " down" : "");
  };
  // Content moves under a still pointer while inertial scrolling; re-evaluate what is under it.
  refreshCursor = () => { if (shown) setMode(document.elementFromPoint(x, y)); };

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    show();
    setMode(e.target);
    if (!raf) raf = requestAnimationFrame(draw);
  }, { passive: true });
  addEventListener("pointerdown", () => cur.classList.add("down"));
  addEventListener("pointerup", () => cur.classList.remove("down"));
  document.documentElement.addEventListener("pointerleave", hide);
  addEventListener("blur", hide);

  // Keep the cursor continuous across page transitions.
  addEventListener("pagehide", () => sessionStorage.setItem("cur", `${x},${y}`));
  const last = sessionStorage.getItem("cur");
  if (last) {
    [x, y] = last.split(",").map(Number);
    show();
    if (!raf) raf = requestAnimationFrame(draw);
  }
}

// Heavy, smooth scroll: low lerp so the page keeps coasting after the wheel stops.
// Native touch scrolling is left alone. Skipped entirely under reduced motion.
if (!reduce && typeof Lenis === "function") {
  const lenis = new Lenis({
    autoRaf: true,
    lerp: 0.055,
    wheelMultiplier: 0.85,
    anchors: true,
    stopInertiaOnNavigate: true,
  });
  window.__lenis = lenis;
  const drift = [...document.querySelectorAll("[data-drift]")];
  const preview = document.getElementById("preview");
  lenis.on("scroll", ({ scroll, velocity }) => {
    for (const el of drift) el.style.translate = `0 ${(scroll * Number(el.dataset.drift)).toFixed(2)}px`;
    if (Math.abs(velocity) > 0.4) preview?.classList.remove("on");
    refreshCursor();
  });
}
})();
