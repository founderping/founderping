#!/usr/bin/env node
/**
 * Sync the iOS Swift SDK sources from `devkit/ios/Sources/FounderPing/` into
 * `devkit/react-native/ios/Core/` so CocoaPods compiles the single canonical
 * Swift implementation without duplicating maintenance or publishing a separate pod.
 *
 * Output headers match `scripts/commands/assets.ts` (`buildRnIosCoreFiles`) byte
 * for byte so `fp test drift` stays green regardless of which script ran last.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(here, "..");
const srcDir = path.resolve(pkgRoot, "..", "ios", "Sources", "FounderPing");
const dstDir = path.join(pkgRoot, "ios", "Core");

if (!fs.existsSync(srcDir)) {
  console.error(`Source directory not found: ${srcDir}`);
  process.exit(1);
}

const entries = fs
  .readdirSync(srcDir, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .filter((name) => name.endsWith(".swift") || name === "PrivacyInfo.xcprivacy")
  .sort();

const expectedNames = new Set(entries);

fs.mkdirSync(dstDir, { recursive: true });

// Remove stale files previously synced into ios/Core/
for (const existing of fs.readdirSync(dstDir, { withFileTypes: true })) {
  if (existing.isFile() && !expectedNames.has(existing.name)) {
    fs.unlinkSync(path.join(dstDir, existing.name));
  }
}

for (const name of entries) {
  const srcPath = path.join(srcDir, name);
  const dstPath = path.join(dstDir, name);
  const raw = fs.readFileSync(srcPath, "utf8");
  const out = name.endsWith(".swift")
    ? `// Auto-generated from devkit/ios/Sources/FounderPing/${name}. Do not edit.\n\n${raw}`
    : raw;
  fs.writeFileSync(dstPath, out, "utf8");
}

console.log(`Synced ${entries.length} files to ${path.relative(pkgRoot, dstDir)}`);
