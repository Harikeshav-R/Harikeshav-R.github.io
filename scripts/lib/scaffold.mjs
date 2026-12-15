import { access, mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

export function slugify(input) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

export const today = () => new Date().toISOString().slice(0, 10);

const exists = async (p) => {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
};

function assertDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Date must be YYYY-MM-DD, got "${date}"`);
}

async function uniquePath(dir, base) {
  let n = 1;
  let file = path.join(dir, `${base}.mdx`);
  while (await exists(file)) {
    n += 1;
    file = path.join(dir, `${base}-${n}.mdx`);
  }
  return file;
}

export async function threadIds(researchDir) {
  return (await readdir(researchDir))
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.slice(0, -4))
    .sort();
}

const titleLine = (title, optionalText) => (title ? `title: ${JSON.stringify(title)}` : `# title: "${optionalText}"`);

export async function scaffoldUpdate({ root, thread, title = "", date = today() }) {
  assertDate(date);
  const ids = await threadIds(path.join(root, "src/content/research"));
  if (!ids.includes(thread)) throw new Error(`Unknown thread "${thread}". Known threads: ${ids.join(", ")}`);
  const dir = path.join(root, "src/content/updates", thread);
  await mkdir(dir, { recursive: true });
  const file = await uniquePath(dir, `${date}-${slugify(title) || "update"}`);
  const text = [
    "---",
    `date: ${date}`,
    titleLine(title, "Optional title"),
    '# next: "Optional line about what comes next"',
    "---",
    "",
    "What I worked on, in a few sentences.",
    "",
  ].join("\n");
  await writeFile(file, text, "utf8");
  return file;
}

export async function scaffoldNote({ root, title = "", date = today() }) {
  assertDate(date);
  const dir = path.join(root, "src/content/notebook");
  await mkdir(dir, { recursive: true });
  const file = await uniquePath(dir, `${date}-${slugify(title) || "note"}`);
  const text = ["---", `date: ${date}`, titleLine(title, "Optional title"), "---", "", ""].join("\n");
  await writeFile(file, text, "utf8");
  return file;
}
