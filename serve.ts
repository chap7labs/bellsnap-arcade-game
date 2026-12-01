import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
};

function parsePort(argv: string[]): number {
  const portIndex = argv.indexOf('--port');
  if (portIndex >= 0 && argv[portIndex + 1]) {
    const parsed = Number.parseInt(argv[portIndex + 1], 10);
    if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
      return parsed;
    }
  }
  return 8080;
}

function resolveSafeFile(gameRoot: string, rawUrlPath: string): string | null {
  const cleanUrlPath = rawUrlPath.split('?')[0].split('#')[0];
  let decodedPath = '/';
  try {
    decodedPath = decodeURIComponent(cleanUrlPath);
  } catch {
    return null;
  }
  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const resolved = resolve(gameRoot, relativePath);
  const rootPrefix = gameRoot.endsWith(sep) ? gameRoot : `${gameRoot}${sep}`;
  if (resolved !== gameRoot && !resolved.startsWith(rootPrefix)) {
    return null;
  }
  if (!existsSync(resolved)) {
    return null;
  }
  const stats = statSync(resolved);
  if (stats.isDirectory()) {
    const nestedIndex = join(resolved, 'index.html');
    return existsSync(nestedIndex) && statSync(nestedIndex).isFile() ? nestedIndex : null;
  }
  return stats.isFile() ? resolved : null;
}

const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameRoot = resolve(repoRoot, 'game');
const port = parsePort(process.argv.slice(2));

const server = createServer((req, res) => {
  const filePath = resolveSafeFile(gameRoot, req.url ?? '/');
  if (!filePath) {
    res.writeHead(404, {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
    });
    res.end('Not Found');
    return;
  }
  const ext = extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': contentType,
    'cache-control': 'no-store',
  });
  createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`BELLSNAP server listening on http://127.0.0.1:${port}`);
});
