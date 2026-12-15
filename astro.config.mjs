import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://harikeshav.me",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes("/404") })],
  markdown: {
    shikiConfig: { themes: { light: "min-light", dark: "min-dark" }, wrap: true },
  },
  devToolbar: { enabled: false },
});
