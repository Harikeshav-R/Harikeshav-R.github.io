import { scaffoldUpdate } from "./lib/scaffold.mjs";

const [thread, ...rest] = process.argv.slice(2);
if (!thread) {
  console.error("Usage: pnpm new:update <thread> [title words...]");
  process.exit(1);
}
try {
  const file = await scaffoldUpdate({ root: process.cwd(), thread, title: rest.join(" ") });
  console.log(file);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
