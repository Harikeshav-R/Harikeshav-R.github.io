import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getResearch, getUpdates, getWriting } from "@/lib/collections";
import { SITE } from "@/lib/site";
import { excerpt } from "@/lib/text";
import { threadOf, updateSlug } from "@/lib/updates";

export async function GET(context: APIContext) {
  const [updates, writing, research] = await Promise.all([getUpdates(), getWriting(), getResearch()]);
  const threads = new Map(research.map((t) => [t.id, t]));
  const items = [
    ...writing.map((p) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.summary,
      link: `/writing/${p.id}/`,
      categories: ["writing"],
    })),
    ...updates.map((u) => {
      const thread = threads.get(threadOf(u.id))!;
      return {
        title: u.data.title ?? `${thread.data.title}: update`,
        pubDate: u.data.date,
        description: excerpt(u.body ?? "", 240) || u.data.next || thread.data.title,
        link: `/research/${threadOf(u.id)}/${updateSlug(u.id)}/`,
        categories: ["research-update"],
      };
    }),
  ].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site!,
    items,
    customData: "<language>en-us</language>",
  });
}
