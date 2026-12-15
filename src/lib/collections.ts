import { getCollection } from "astro:content";
import { BUILD_NOW } from "./now";
import { published } from "./publish";
import { assertKnownThreads, sortNewest } from "./updates";

export async function getBuilding() {
  return (await getCollection("building")).sort((a, b) => a.data.order - b.data.order);
}

export async function getResearch() {
  return (await getCollection("research")).sort((a, b) => a.data.order - b.data.order);
}

export async function getUpdates() {
  const [all, threads] = await Promise.all([getCollection("updates"), getResearch()]);
  // Check every entry, drafts included, so a mistyped folder fails the build.
  assertKnownThreads(all, threads.map((t) => t.id));
  return sortNewest(published(all, BUILD_NOW));
}

export async function getWriting() {
  return sortNewest(published(await getCollection("writing"), BUILD_NOW));
}

export async function getNotebook() {
  return sortNewest(published(await getCollection("notebook"), BUILD_NOW));
}
