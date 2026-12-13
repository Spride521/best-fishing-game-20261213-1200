// Sounding Slip No. 7 — hand-in program.
// Copies game/ and screenshots/ to the output directory and writes
// dossier.json with the kit's buildDossier. Deterministic: sorted walks,
// no timestamps, byte-identical on every run.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTreeSorted(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let copied = 0;
  const entries = readdirSync(fromDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(fromDir, entry.name);
    const to = join(toDir, entry.name);
    if (entry.isDirectory()) {
      copied += copyTreeSorted(from, to);
    } else if (entry.isFile()) {
      cpSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTreeSorted(join(repoRoot, "game"), join(outputDir, "game"));
  const shotFiles = copyTreeSorted(
    join(repoRoot, "screenshots"),
    join(outputDir, "screenshots"),
  );
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    "sounding-slip: handed in " + gameFiles + " game files, " +
      shotFiles + " screenshots, dossier " + dossier.length + " bytes",
  );
}

handIn();
