import type { APIRoute } from "astro";
import { getBuilding, getNotebook, getResearch, getUpdates, getWriting } from "@/lib/collections";
import { industry, pastResearch } from "@/data/cv";
import { SITE } from "@/lib/site";
import { excerpt } from "@/lib/text";
import { formatShortDay } from "@/lib/dates";
import { threadOf, updateSlug } from "@/lib/updates";
import type { SearchEntry } from "@/lib/search";

export const GET: APIRoute = async () => {
  const [building, research, updates, writing, notebook] = await Promise.all([
    getBuilding(), getResearch(), getUpdates(), getWriting(), getNotebook(),
  ]);
  const threadById = new Map(research.map((t) => [t.id, t]));
  const orgs = [...industry, ...pastResearch].map((r) => r.org).join(" ");

  const entries: SearchEntry[] = [
    { title: "Home", url: "/", kind: "Page" },
    { title: "Projects", url: "/building/", kind: "Page", keywords: "building" },
    { title: "Research", url: "/research/", kind: "Page", keywords: "threads updates" },
    { title: "Writing", url: "/writing/", kind: "Page", keywords: "blog posts" },
    { title: "Notebook", url: "/notebook/", kind: "Page", keywords: "notes" },
    { title: "CV", url: "/cv/", kind: "Page", keywords: "resume curriculum vitae" },
    { title: "Now", url: "/now/", kind: "Page" },
    { title: "Download CV", url: "/CV.pdf", kind: "Action", hint: "PDF", keywords: "resume pdf" },
    { title: "RSS feed", url: "/rss.xml", kind: "Action", keywords: "subscribe" },
    { title: "Email me", url: `mailto:${SITE.email}`, kind: "Action", hint: SITE.email, keywords: "contact" },
    { title: "GitHub", url: SITE.github, kind: "Action" },
    { title: "LinkedIn", url: SITE.linkedin, kind: "Action" },
    { title: "Industry experience", url: "/cv/#industry", kind: "CV", keywords: orgs },
    { title: "Research experience", url: "/cv/#research", kind: "CV" },
    { title: "Education", url: "/cv/#education", kind: "CV", keywords: "Ohio State GPA coursework" },
    { title: "Selected projects", url: "/cv/#projects", kind: "CV" },
    { title: "Awards", url: "/cv/#awards", kind: "CV", keywords: "hackathon" },
    { title: "Skills", url: "/cv/#skills", kind: "CV", keywords: "languages tools" },
    ...building.map((b) => ({
      title: b.data.title, url: `/building/${b.id}/`, kind: "Projects" as const,
      hint: b.data.deck, keywords: b.data.stack.join(" "),
    })),
    ...research.map((t) => ({
      title: t.data.title, url: `/research/${t.id}/`, kind: "Research" as const,
      hint: t.data.lab, keywords: [t.id, ...t.data.tools, ...t.data.people, t.data.labFull].join(" "),
    })),
    ...updates.map((u) => {
      const thread = threadById.get(threadOf(u.id))!;
      return {
        title: u.data.title ?? `${thread.data.title}: update`,
        url: `/research/${threadOf(u.id)}/${updateSlug(u.id)}/`,
        kind: "Update" as const,
        hint: `${thread.data.lab} · ${formatShortDay(u.data.date)}`,
        keywords: excerpt(u.body ?? "", 300),
      };
    }),
    ...writing.map((p) => ({
      title: p.data.title, url: `/writing/${p.id}/`, kind: "Writing" as const,
      hint: p.data.summary, keywords: excerpt(p.body ?? "", 300),
    })),
    ...notebook.map((n) => ({
      title: n.data.title ?? (excerpt(n.body ?? "", 60) || formatShortDay(n.data.date)),
      url: `/notebook/${n.id}/`, kind: "Notebook" as const, hint: formatShortDay(n.data.date),
    })),
  ];

  return new Response(JSON.stringify(entries), { headers: { "Content-Type": "application/json" } });
};
