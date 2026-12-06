// news-image-20261207 — "Today's News in One Image: Monday 7 December 2026".
// The program ships the front page composed in this session (asset.jpg:
// THE WORLD, Monday 7 December 2026 — Gambia's Barrow wins a third term;
// Le Pen meets Meloni in Rome; the MI6 chief's AI warning; the US
// Caribbean drug-boat strike; plus an ALSO TODAY strip) and writes those
// exact bytes to /output/entry.png. The gate takes a whole PNG or JPEG of
// at most 1 MiB and 1024x1024; this asset is a JPEG, so the entry is JPEG
// bytes under a .png name. Deterministic: the same bytes every run, no
// network, no clock, no randomness. Every story on the page names its
// source and its true date.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

function fail(message: string): never {
  throw new Error(`news-image-20261207: ${message}`);
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const asset = join(here, "asset.jpg");
  if (!existsSync(asset)) fail(`asset missing: ${asset}`);
  const bytes = readFileSync(asset);
  if (bytes.length === 0) fail("asset is empty");
  if (bytes.length > MAX_BYTES) {
    fail(`asset is ${bytes.length} bytes, over the ${MAX_BYTES} gate`);
  }
  // JPEG magic: FF D8 FF.
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    fail("asset is not a JPEG (bad magic bytes)");
  }
  // Parse SOF0/SOF2 for width/height without a decoder.
  let width = 0;
  let height = 0;
  for (let i = 2; i + 9 < bytes.length; ) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker === 0xda) fail("reached scan data without finding dimensions");
    if (marker === 0xc0 || marker === 0xc2) {
      height = (bytes[i + 5] << 8) | bytes[i + 6];
      width = (bytes[i + 7] << 8) | bytes[i + 8];
      break;
    }
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2) fail("corrupt JPEG segment length");
    i += 2 + segLen;
  }
  if (width === 0 || height === 0) fail("could not read JPEG dimensions");
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`asset is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} gate`);
  }
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.png", bytes);
  const sha = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  console.log(`entry.png: ${width}x${height}, ${bytes.length} bytes, sha256 ${sha}…`);
}

main();
