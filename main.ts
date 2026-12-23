// Boost-X 20261222 entry check, written in the handed-over session.
// The entry is the four X quote posts listed in POSTS.json; this
// program guards the list's shape and copies it to the output folder
// byte for byte. Node standard library only, no network access.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

function reject(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

const rawText = readFileSync(join(sourceDir, "POSTS.json"), "utf8");
let document: unknown;
try {
  document = JSON.parse(rawText);
} catch {
  reject("the file is not valid JSON");
}
if (typeof document !== "object" || document === null) {
  reject("the top level must be an object");
}
const posts = (document as { posts?: unknown }).posts;
if (!Array.isArray(posts)) reject("posts must be an array");
if (posts.length < 1 || posts.length > 4) {
  reject(`posts holds ${posts.length} entries, the bounty allows 1 to 4`);
}

const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})$/;
const accounts = new Set<string>();
const seenIds = new Set<string>();
let previousId = 0n;
for (const entry of posts) {
  if (typeof entry !== "string") reject(`not a string: ${String(entry)}`);
  const match = pattern.exec(entry);
  if (!match) reject(`not an X status address: ${entry}`);
  const account = match[1].toLowerCase();
  const statusId = match[2];
  if (seenIds.has(statusId)) reject(`status ${statusId} appears twice`);
  seenIds.add(statusId);
  accounts.add(account);
  const numericId = BigInt(statusId);
  if (numericId < previousId) {
    console.error("note: posts are not in posting order");
  }
  previousId = numericId;
}
if (accounts.size !== 1) {
  reject(`posts span ${accounts.size} X accounts, expected exactly one`);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), rawText);
const [accountName] = [...accounts];
console.log(`ok: ${posts.length} quote posts from @${accountName}, copied unchanged`);
