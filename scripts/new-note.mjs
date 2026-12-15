import { scaffoldNote } from "./lib/scaffold.mjs";

try {
  const file = await scaffoldNote({ root: process.cwd(), title: process.argv.slice(2).join(" ") });
  console.log(file);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
