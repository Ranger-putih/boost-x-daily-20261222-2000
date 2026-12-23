// Boost-X daily 20261222-2000 — entry validator (handed-over rewrite).
// The entry itself is the four X quote posts named in POSTS.json. This
// program only checks that list's shape locally (1-4 addresses, one
// account, no duplicates, posting order) and copies it byte-for-byte to
// the output directory. Standard library only, no network calls.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}
if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  fail("POSTS.json must be an object with a posts array");
}
const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail("posts must name between one and four X post addresses");
}

const address = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const handles = new Set<string>();
const ids: string[] = [];
for (const post of posts) {
  if (typeof post !== "string") fail(`not an X post address: ${String(post)}`);
  const match = address.exec(post);
  if (!match) fail(`not an X post address: ${post}`);
  const [, handle, id] = match;
  if (ids.includes(id)) fail(`duplicate status id: ${id}`);
  ids.push(id);
  handles.add(handle.toLowerCase());
}
if (handles.size !== 1) {
  fail(`posts must share one X account, found ${[...handles].join(", ")}`);
}
// Status ids increase with time, so ascending order is posting order.
const ascending = [...ids].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
if (ascending.some((id, index) => id !== ids[index])) {
  console.error("warning: POSTS.json is not in posting order");
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
console.log(`validated ${posts.length} post addresses, copied to ${outputDir}/POSTS.json`);
