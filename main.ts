// Lumen Vale — submission entrypoint (Node standard library only).
//
// The playable game is the dependency-free static site in game/.
// This program stages game/ and screenshots/ into the output folder
// and asks the vendored make.fun library to write dossier.json, the
// summary document the judge reads. The valley itself: one open map
// crossed on foot, horseback or by boat, with villagers, a quest
// route, three beacons to light and the Ash Guardian to face.
//
// Local check (MAKEFUN_OUTPUT_DIR replaces the grader's /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(rootDir, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
const shotsHere = join(rootDir, 'screenshots');
if (existsSync(shotsHere)) {
  cpSync(shotsHere, join(outDir, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's gate: text_max_bytes shapes the dossier
// bytes, the rest refuse early what the scorer would refuse anyway
// (over 4 screenshots or one over 256 KiB; over 993 entries or
// 48 MiB under game/; a game/ path over 1000 bytes).
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, limits));
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  // buildDossier stops at the first refusal, so print them all —
  // each offending path beside the cap it breaks — and exit 1.
  // The grader hides run output; a local run is where this is read.
  console.error(formatRefusals(outDir, 'game', limits, problem));
  process.exitCode = 1;
}

// ---- refusal reporting (shared shape across make.fun game kits) ----

/**
 * Collect every refusal buildDossier would raise for `dir` under
 * `caps`, one line each, where buildDossier itself stops at the
 * first. `root` is the staged tree (game or app). Only directory
 * listings and each screenshot's first 8 bytes are read.
 */
function collectRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const lines: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');
  const capOf = (kind: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${kind}`];
  const isFolder = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const readFolder = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      lines.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // Walk the tree the way buildDossier does: files, folders and
  // links all count as entries, and file sizes are summed.
  const treeDir = join(dir, root);
  const entryCap = capOf('max_files') ?? Infinity;
  const byteCap = capOf('max_bytes') ?? Infinity;
  const pathCap = capOf('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isFolder(treeDir)) {
    lines.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const plainFiles: { path: string; bytes: number }[] = [];
    const folderNames: string[] = [];
    const overLong: string[] = [];
    // Entries under each top-level name, so an over-cap count can
    // say where the bulk of the tree sits.
    const perTop = new Map<string, number>();
    let entryCount = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      const entries = readFolder(
        rel === '' ? treeDir : join(treeDir, rel),
        rel === '' ? `${root}/` : `${root}/${rel}/`,
      );
      for (const entry of entries) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > pathCap) {
          overLong.push(`dossier cap: ${root}/${path} is a path of ${fmt(pathBytes)} bytes (max ${fmt(pathCap)})`);
        }
        entryCount++;
        const topName = path.split('/')[0]!;
        const stat = lstatSync(join(treeDir, path));
        if (stat.isDirectory()) {
          folderNames.push(path);
          pending.push(path);
        } else if (stat.isFile()) {
          plainFiles.push({ path, bytes: stat.size });
        } else {
          lines.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        }
        if (rel !== '') perTop.set(topName, (perTop.get(topName) ?? 0) + 1);
      }
    }
    lines.push(...overLong.slice(0, 5));
    if (overLong.length > 5) {
      lines.push(`dossier cap: ... and ${fmt(overLong.length - 5)} more paths under ${root}/ over ${fmt(pathCap)} bytes`);
    }
    if (entryCount > entryCap) {
      const busiest = [...perTop]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([topName, count]) => `${root}/${topName}/ (${fmt(count)})`);
      const where = busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : '';
      lines.push(`dossier cap: ${root}/ has ${fmt(entryCount)} files and directories (max ${fmt(entryCap)})${where}`);
    }
    const totalBytes = plainFiles.reduce((sum, file) => sum + file.bytes, 0);
    if (totalBytes > byteCap) {
      const heaviest = [...plainFiles]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((file) => `${root}/${file.path} (${fmt(file.bytes)} bytes)`);
      lines.push(`dossier cap: ${root}/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(byteCap)}); the largest: ${heaviest.join(', ')}`);
    }
    const indexFile = plainFiles.find((file) => file.path === 'index.html');
    if (folderNames.includes('index.html')) {
      lines.push(`dossier: ${root}/index.html is a directory, not the page`);
    } else if (indexFile === undefined) {
      lines.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    } else if (indexFile.bytes > INDEX_HTML_MAX_BYTES) {
      lines.push(`dossier cap: ${root}/index.html is ${fmt(indexFile.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain files not starting with '.', in name order,
  // exactly as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const shotCap = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const shotByteCap = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isFolder(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shotNames = readFolder(shotsDir, 'screenshots/')
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shotNames.length === 0) {
      lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (shotNames.length > shotCap) {
      lines.push(`dossier cap: screenshots/ has ${fmt(shotNames.length)} files (max ${fmt(shotCap)}): ${shotNames.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shotNames) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(path).size;
      if (size > shotByteCap) {
        lines.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(shotByteCap)})`);
      }
      const head = Buffer.alloc(8);
      const handle = openSync(path, 'r');
      try {
        readSync(handle, head, 0, 8, 0);
      } finally {
        closeSync(handle);
      }
      const looksPng = head.equals(pngMagic);
      const looksJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!looksPng && !looksJpeg) {
        lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return lines;
}

/** The stderr report when buildDossier refuses: every refusal found, then its own words. */
function formatRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, root, caps);
  } catch {
    // A file vanished mid-walk; buildDossier's words still name the refusal.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const noun = found.length === 1 ? '1 reason' : `${found.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${noun}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
