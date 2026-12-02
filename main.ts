// BELLSNAP — Tether-Bell Risk-Pot Arena: Snap Inner Rings to Swell Pot, Ring Corner Bells to Bank · 60 Waves, 6 Courts, 12 Costed Tempers, 24 Feats
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function copyBundleFolder(sourceRoot: string, targetRoot: string, folderName: string): void {
  const srcDir = join(sourceRoot, folderName);
  const dstDir = join(targetRoot, folderName);
  if (existsSync(dstDir)) {
    rmSync(dstDir, { recursive: true, force: true });
  }
  if (existsSync(srcDir)) {
    cpSync(srcDir, dstDir, { recursive: true });
  }
}

function runPackageExport(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
  mkdirSync(outDir, { recursive: true });

  copyBundleFolder(repoRoot, outDir, 'game');
  copyBundleFolder(repoRoot, outDir, 'screenshots');

  try {
    const dossierPath = join(outDir, 'dossier.json');
    const dossierBytes = buildDossier(outDir, DOSSIER_CAPS);
    writeFileSync(dossierPath, dossierBytes);
    console.log(`[main.ts v4.1.0] wrote dossier.json (${dossierBytes.byteLength} bytes)`);
  } catch (err: unknown) {
    if (err instanceof DossierError) {
      const limitLabel = err.limit ? ` (${err.limit})` : '';
      console.error(`Dossier build failed${limitLabel}: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

runPackageExport();
