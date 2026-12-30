import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const todayArg = args.find((arg) => arg.startsWith("--today="))?.slice("--today=".length);
const limitArg = args.find((arg) => arg.startsWith("--limit="))?.slice("--limit=".length);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

if (todayArg && !datePattern.test(todayArg)) {
  throw new Error("--today must use YYYY-MM-DD");
}

const limit = limitArg ? Number.parseInt(limitArg, 10) : 2;
if (!Number.isInteger(limit) || limit < 1) {
  throw new Error("--limit must be a positive integer");
}

function shanghaiToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

const today = todayArg || shanghaiToday();
const contentDir = join(process.cwd(), "content", "news");
const candidates = [];

for (const file of await readdir(contentDir)) {
  if (!file.endsWith(".mdoc")) continue;
  const path = join(contentDir, file);
  const source = await readFile(path, "utf8");
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!frontmatter) continue;
  const status = frontmatter[1].match(/^status:\s*(["']?)([\w-]+)\1\s*$/m)?.[2];
  const publishAt = frontmatter[1].match(/^publishAt:\s*(["']?)(\d{4}-\d{2}-\d{2})\1\s*$/m)?.[2];
  const publishOrderRaw = frontmatter[1].match(/^publishOrder:\s*(-?\d+)\s*$/m)?.[1];
  const publishOrder = publishOrderRaw ? Number.parseInt(publishOrderRaw, 10) : 0;
  if (status !== "scheduled") continue;
  if (!publishAt) throw new Error(`${file} is scheduled but has no publishAt date`);
  if (publishAt <= today) {
    candidates.push({ file, slug: file.replace(/\.mdoc$/, ""), path, source, frontmatter: frontmatter[1], publishAt, publishOrder });
  }
}

candidates.sort(
  (a, b) =>
    a.publishAt.localeCompare(b.publishAt) ||
    a.publishOrder - b.publishOrder ||
    a.file.localeCompare(b.file),
);

const selected = candidates.slice(0, limit);

if (selected.length === 0) {
  console.error(`No scheduled article is due on ${today} (Asia/Shanghai).`);
  process.exit(0);
}

for (const item of selected) {
  const updatedFrontmatter = item.frontmatter.replace(/^(status:\s*)(["']?)scheduled\2\s*$/m, "$1published");
  if (updatedFrontmatter === item.frontmatter) throw new Error(`Could not update status in ${item.file}`);
  if (!dryRun) {
    const updated = item.source.replace(item.frontmatter, updatedFrontmatter);
    await writeFile(item.path, updated, "utf8");
  }
  console.log(item.slug);
  console.error(`${dryRun ? "Would publish" : "Promoted"} ${item.file} scheduled for ${item.publishAt}; checked on ${today} (Asia/Shanghai).`);
}
