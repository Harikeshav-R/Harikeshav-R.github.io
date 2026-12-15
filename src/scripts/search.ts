import { rank, type SearchEntry } from "@/lib/search";

export function initSearch(): void {
  const dlg = document.getElementById("search") as HTMLDialogElement | null;
  if (!dlg) return;
  const input = dlg.querySelector<HTMLInputElement>("#search-input")!;
  const list = dlg.querySelector<HTMLUListElement>("#search-list")!;
  const root = document.documentElement;

  const isMac = /mac|iphone|ipad/i.test(navigator.userAgent);
  document.querySelectorAll(".search-open kbd").forEach((k) => (k.textContent = isMac ? "⌘K" : "Ctrl K"));

  let entries: SearchEntry[] = [];
  let loading: Promise<void> | null = null;
  let results: SearchEntry[] = [];
  let active = 0;
  let failed = false;

  const load = (): Promise<void> =>
    (loading ??= fetch("/search.json")
      .then((r) => {
        if (!r.ok) throw new Error(`Search index request failed: ${r.status}`);
        return r.json();
      })
      .then((data: SearchEntry[]) => {
        entries = data;
      })
      .catch((error: unknown) => {
        loading = null;
        throw error;
      }));

  const render = () => {
    if (results.length === 0) {
      const li = document.createElement("li");
      li.className = "none";
      li.setAttribute("role", "presentation");
      li.textContent = failed ? "Search is unavailable. Try again." : "No matches.";
      list.replaceChildren(li);
      input.removeAttribute("aria-activedescendant");
      return;
    }
    list.replaceChildren(
      ...results.map((r, i) => {
        const li = document.createElement("li");
        li.setAttribute("role", "presentation");
        const a = document.createElement("a");
        a.id = `s-${i}`;
        a.setAttribute("role", "option");
        a.setAttribute("aria-selected", String(i === active));
        a.href = r.url;
        a.tabIndex = -1;
        if (r.url.endsWith(".pdf")) a.download = "";
        a.addEventListener("click", () => dlg.close());
        const t = document.createElement("span");
        t.textContent = r.title;
        const k = document.createElement("span");
        k.className = "k";
        k.textContent = r.hint ? `${r.kind} · ${r.hint}` : r.kind;
        a.append(t, k);
        li.append(a);
        li.addEventListener("pointermove", () => select(i));
        return li;
      }),
    );
    input.setAttribute("aria-activedescendant", `s-${active}`);
  };

  const select = (i: number) => {
    if (i === active || results.length === 0) return;
    active = (i + results.length) % results.length;
    list.querySelectorAll('[role="option"]').forEach((option, n) => option.setAttribute("aria-selected", String(n === active)));
    input.setAttribute("aria-activedescendant", `s-${active}`);
    list.children[active]?.scrollIntoView({ block: "nearest" });
  };

  const update = () => {
    results = rank(entries, input.value);
    active = 0;
    render();
  };

  const open = async () => {
    if (dlg.open) return;
    dlg.showModal();
    root.classList.add("modal-open");
    document.dispatchEvent(new CustomEvent("hk:modal", { detail: true }));
    input.value = "";
    results = [];
    failed = false;
    render();
    try {
      await load();
      update();
    } catch {
      failed = true;
      render();
    }
  };

  dlg.addEventListener("close", () => {
    root.classList.remove("modal-open");
    document.dispatchEvent(new CustomEvent("hk:modal", { detail: false }));
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close(); // click on the backdrop
  });

  document.querySelectorAll("[data-search-open]").forEach((b) => b.addEventListener("click", open));

  addEventListener("keydown", (e) => {
    if (dlg.open) return;
    const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      void open();
    } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      void open();
    }
  });

  input.addEventListener("input", update);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      select(active + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      select(active - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      list.children[active]?.querySelector("a")?.click();
    }
  });
}
