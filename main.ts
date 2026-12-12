// TIDEBOUND hand-in program.
//
// Copies this repository's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with buildDossier from the vendored make.fun game library.
// The output is a pure function of the repository files: no timestamps, no
// randomness, sorted traversal — so two runs write identical bytes.

import { createHash } from "node:crypto";
import {
  cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The dossier caps from the competition contract. Only text_max_bytes shapes
// the dossier bytes; the rest make this program refuse exactly what the
// scorer would refuse, so a local run predicts the gate.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function requireDirectory(path: string, label: string): void {
  if (!existsSync(path)) {
    throw new Error(`missing ${label}: expected a directory at ${path}`);
  }
}

function clearDirectoryContents(dir: string): void {
  // Empty the output directory without removing the directory itself:
  // the grader mounts it, and removing the mount point would fail.
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTreeSorted(source: string, destination: string): void {
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    const from = join(source, entry.name);
    const to = join(destination, entry.name);
    if (entry.isDirectory()) copyTreeSorted(from, to);
    else cpSync(from, to);
  }
}

function validateScreenshots(screenshotsDir: string): string[] {
  // Fail loudly here, with a fixable message, instead of at the gate:
  // 3-4 PNG/JPEG images, each at most 256 KiB, plain filenames.
  const images = readdirSync(screenshotsDir)
    .filter((name) => !name.startsWith("."))
    .sort((a, b) => a.localeCompare(b));
  if (images.length < 3 || images.length > 4) {
    throw new Error(
      `screenshots/ must hold 3 or 4 images, found ${images.length}: ${images.join(", ") || "(none)"}`);
  }
  for (const name of images) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(png|jpe?g)$/i.test(name)) {
      throw new Error(`screenshots/${name}: name must be plain letters/digits and end .png or .jpg`);
    }
    const bytes = statSync(join(screenshotsDir, name)).size;
    if (bytes > DOSSIER_CAPS.screenshots.max_bytes) {
      throw new Error(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
    }
  }
  return images;
}

function manifestHash(root: string): string {
  // A stable fingerprint of everything handed in, printed for the log so a
  // human can confirm the two grader runs saw the same bytes.
  const hash = createHash("sha256");
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else {
        hash.update(relative(root, path));
        hash.update(readFileSync(path));
      }
    }
  };
  walk(root);
  return hash.digest("hex");
}

function main(): void {
  const gameDir = join(repoRoot, "game");
  const screenshotsDir = join(repoRoot, "screenshots");
  requireDirectory(gameDir, "game/");
  requireDirectory(screenshotsDir, "screenshots/");
  if (!existsSync(join(gameDir, "index.html"))) {
    throw new Error("game/index.html is missing: the game entry page must exist");
  }
  const screenshots = validateScreenshots(screenshotsDir);

  mkdirSync(outputDir, { recursive: true });
  clearDirectoryContents(outputDir);
  copyTreeSorted(gameDir, join(outputDir, "game"));
  copyTreeSorted(screenshotsDir, join(outputDir, "screenshots"));

  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    `tidebound: wrote game/, ${screenshots.length} screenshots and dossier.json ` +
    `to ${outputDir} (manifest sha256 ${manifestHash(outputDir)})`);
}

main();
