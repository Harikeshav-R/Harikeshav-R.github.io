import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "use YYYY-MM");

const building = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/building" }),
  schema: z.object({
    title: z.string(),
    deck: z.string(),
    order: z.number().int(),
    repo: z.string().regex(/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/),
    marginFigure: z.string(),
    facts: z.array(z.string()).min(1),
    stack: z.array(z.string()).min(1),
    award: z.string().optional(),
    diagram: z.enum(["penumbra", "leap", "understudy", "distill"]).optional(),
    previewStat: z.object({ value: z.string(), label: z.string() }).optional(),
  }),
});

const research = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/research" }),
  schema: z.object({
    title: z.string(),
    lab: z.string(),
    labFull: z.string(),
    people: z.array(z.string()).min(1),
    location: z.string(),
    started: month,
    order: z.number().int(),
    tools: z.array(z.string()).min(1),
    cv: z.object({ role: z.string(), bullets: z.array(z.string()).min(1) }),
  }),
});

const updates = defineCollection({
  loader: glob({ pattern: "*/*.mdx", base: "./src/content/updates" }),
  schema: z.object({
    title: z.string().optional(),
    date: z.coerce.date(),
    next: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const notebook = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/notebook" }),
  schema: z.object({
    title: z.string().optional(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { building, research, updates, writing, notebook };
