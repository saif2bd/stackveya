#!/usr/bin/env node
/**
 * Downloads the Kokoro-82M voice model (Apache-2.0) used for narration into video-production/.voice/.
 * Works on Windows, macOS and Linux:   npm run videos:voice
 * Then:  pip install kokoro-onnx soundfile   and   npm run videos:render -- --tts=kokoro
 */
import { createWriteStream, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const dir = join(dirname(fileURLToPath(import.meta.url)), ".voice");
const base = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0";
const files = [["kokoro-v1.0.onnx", 300_000_000], ["voices-v1.0.bin", 25_000_000]];
mkdirSync(dir, { recursive: true });
for (const [name, minSize] of files) {
  const target = join(dir, name);
  if (existsSync(target) && statSync(target).size >= minSize) { console.log(`✓ ${name} already downloaded`); continue; }
  process.stdout.write(`Downloading ${name} … `);
  const res = await fetch(`${base}/${name}`);
  if (!res.ok || !res.body) { console.error(`failed (HTTP ${res.status})`); process.exit(1); }
  await pipeline(Readable.fromWeb(res.body), createWriteStream(`${target}.part`));
  renameSync(`${target}.part`, target);
  console.log(`${(statSync(target).size / 1048576).toFixed(0)} MB`);
}
console.log(`Voice model ready in ${dir}. Next: pip install kokoro-onnx soundfile`);
