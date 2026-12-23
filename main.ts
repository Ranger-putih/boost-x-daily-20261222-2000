// Boost-X daily 20261222-2000 entry validator.
// Reads POSTS.json beside this file (or under MAKEFUN_BOT_DIR), checks the
// list shape the bounty asks for, and copies it unchanged into the output
// directory so a run can be repeated byte for byte. Standard library only,
// no network: the house reads the posts themselves on X at submission.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(raw);

if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  console.error("POSTS.json must be an object with a posts array");
  process.exit(1);
}
const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  console.error("posts must name between one and four X post addresses");
  process.exit(1);
}

// One address per answered make.fun post, all from the same public account:
// duplicates and mixed handles are refused here before the house sees them.
const address = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;
const handles = new Set<string>();
const ids = new Set<string>();
for (const post of posts) {
  if (typeof post !== "string" || !address.test(post)) {
    console.error(`not an X post address: ${String(post)}`);
    process.exit(1);
  }
  const [, handle, , id] = new URL(post).pathname.split("/");
  if (ids.has(id)) {
    console.error(`duplicate status id: ${id}`);
    process.exit(1);
  }
  ids.add(id);
  handles.add(handle.toLowerCase());
}
if (handles.size !== 1) {
  console.error(`posts must share one X account, found ${[...handles].join(", ")}`);
  process.exit(1);
}

// Status ids grow with time, so numeric order is posting order; warn only,
// because POSTS.json in the repository is what the house reads.
const ordered = [...ids].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
const listed = posts.map((post) => new URL(post as string).pathname.split("/")[3]);
if (ordered.some((id, index) => id !== listed[index])) {
  console.error("warning: POSTS.json is not in posting order");
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
console.log(`validated ${posts.length} post addresses, copied to ${outputDir}/POSTS.json`);
