import { finePointer, onReduceMotion, reduceMotion } from "./env";

type Mode = "" | "link" | "row" | "text";

function modeOf(target: EventTarget | null): Mode {
  if (!(target instanceof Element)) return "";
  if (target.closest(".row")) return "row";
  if (target.closest("a, button, summary, [role=button], [role=option]")) return "link";
  if (target.closest("p, h1, h2, h3, li, .deck")) return "text";
  return "";
}

export function initCursor(): void {
  if (!finePointer() || reduceMotion()) return;
  const root = document.documentElement;
  const cur = document.createElement("div");
  cur.id = "cur";
  cur.setAttribute("aria-hidden", "true");
  cur.innerHTML = "<i></i>";
  document.body.append(cur);

  let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
  let shown = false, down = false, mode: Mode = "";
  const controller = new AbortController();
  const signal = controller.signal;
  onReduceMotion(() => {
    controller.abort();
    cancelAnimationFrame(raf);
    root.classList.remove("has-cursor");
    sessionStorage.removeItem("hk-cur");
    cur.remove();
  });

  const paint = () => {
    cur.className = [shown ? "on" : "", mode, down ? "down" : ""].filter(Boolean).join(" ");
  };
  const place = () => {
    cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
  };
  const frame = () => {
    cx += (x - cx) * 0.3;
    cy += (y - cy) * 0.3;
    place();
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const show = () => {
    if (shown) return;
    shown = true;
    cx = x; cy = y;
    place();
    root.classList.add("has-cursor");
    paint();
  };
  const hide = () => {
    shown = false;
    root.classList.remove("has-cursor");
    paint();
  };

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    show();
    mode = modeOf(e.target);
    paint();
    kick();
  }, { passive: true, signal });
  addEventListener("pointerdown", () => { down = true; paint(); }, { signal });
  addEventListener("pointerup", () => { down = false; paint(); }, { signal });
  root.addEventListener("pointerleave", hide, { signal });
  addEventListener("blur", hide, { signal });

  // Inertial scrolling moves content under a still pointer: re-evaluate what is there.
  document.addEventListener("hk:scroll", () => {
    if (!shown) return;
    mode = modeOf(document.elementFromPoint(x, y));
    paint();
  }, { signal });

  // Keep the cursor continuous across page transitions.
  addEventListener("pagehide", () => {
    if (shown) sessionStorage.setItem("hk-cur", `${x},${y}`);
    else sessionStorage.removeItem("hk-cur");
  }, { signal });
  const last = sessionStorage.getItem("hk-cur");
  if (last) {
    const [lx, ly] = last.split(",").map(Number);
    if (Number.isFinite(lx) && Number.isFinite(ly)) {
      x = lx; y = ly;
      show();
      kick();
    }
  }
}
