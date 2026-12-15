import type { APIRoute, GetStaticPaths } from "astro";
import { renderOg } from "@/lib/og";
import { ogTargets, type OgTarget } from "@/lib/ogTargets";

export const getStaticPaths: GetStaticPaths = async () =>
  (await ogTargets()).map((t) => ({ params: { slug: t.slug }, props: { ...t } }));

export const GET: APIRoute = async ({ props }) => {
  const { title, kicker } = props as OgTarget;
  const png = await renderOg({ title, kicker });
  return new Response(png as BodyInit, { headers: { "Content-Type": "image/png" } });
};
