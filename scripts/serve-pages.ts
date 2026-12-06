/**
 * Serves build/client the way Cloudflare Pages does, so the built site can be checked locally
 * with its real redirects, security headers and 404 page:  npm run preview
 *
 * Follows the parts of Pages this site relies on: `_redirects` rules first (fixed paths and a
 * trailing `*`), then the file itself, `x.html` for `/x`, `x/index.html` for `/x/`, and the
 * nearest `404.html` with a 404 status. `_headers` rules are added to every response they match.
 */
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] ?? 'build/client');
const PORT = Number(process.env.PORT ?? 4173);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
};

type Redirect = { from: string; to: string; status: number };
type HeaderRule = { pattern: string; headers: [string, string][] };

/** `/media/*` matches `/media/a.avif`; a pattern without `*` must match exactly. */
const matches = (pattern: string, pathname: string) =>
  pattern.endsWith('*') ? pathname.startsWith(pattern.slice(0, -1)) : pattern === pathname;

const meaningfulLines = (text: string) =>
  text.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith('#'));

async function readOptional(file: string) {
  return readFile(path.join(ROOT, file), 'utf8').catch(() => '');
}

const redirects: Redirect[] = meaningfulLines(await readOptional('_redirects')).map((line) => {
  const [from = '', to = '', status = '302'] = line.trim().split(/\s+/);
  return { from, to, status: Number(status) };
});

const headerRules: HeaderRule[] = [];
for (const line of meaningfulLines(await readOptional('_headers'))) {
  if (!/^\s/.test(line)) headerRules.push({ pattern: line.trim(), headers: [] });
  else {
    const at = line.indexOf(':');
    headerRules.at(-1)?.headers.push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
  }
}

async function isFile(file: string) {
  return stat(file).then(
    (info) => info.isFile(),
    () => false,
  );
}

/** The file Pages would serve for this path, or the nearest 404.html. */
async function resolve(pathname: string): Promise<{ file: string; status: number }> {
  const local = path.join(ROOT, decodeURIComponent(pathname));
  if (!local.startsWith(ROOT)) return { file: path.join(ROOT, '404.html'), status: 404 };
  const candidates = pathname.endsWith('/')
    ? [path.join(local, 'index.html')]
    : [local, `${local}.html`];
  for (const file of candidates) if (await isFile(file)) return { file, status: 200 };
  for (let dir = path.dirname(local); dir.startsWith(ROOT); dir = path.dirname(dir)) {
    const notFound = path.join(dir, '404.html');
    if (await isFile(notFound)) return { file: notFound, status: 404 };
    if (dir === ROOT) break;
  }
  return { file: '', status: 404 };
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const headers: Record<string, string> = {};
  for (const rule of headerRules)
    if (matches(rule.pattern, url.pathname))
      for (const [name, value] of rule.headers) headers[name] = value;

  const redirect = redirects.find((rule) => matches(rule.from, url.pathname));
  if (redirect) {
    response.writeHead(redirect.status, { Location: redirect.to });
    return response.end();
  }

  const { file, status } = await resolve(url.pathname);
  if (!file) {
    response.writeHead(404, headers);
    return response.end('Not found');
  }
  // Pages' default for files no rule caches: the browser checks back and gets a 304 if unchanged.
  const modified = (await stat(file)).mtime;
  modified.setMilliseconds(0);
  headers['Cache-Control'] ??= 'public, max-age=0, must-revalidate';
  headers['Last-Modified'] = modified.toUTCString();
  const since = Date.parse(request.headers['if-modified-since'] ?? '');
  if (status === 200 && since >= modified.getTime()) {
    response.writeHead(304, headers);
    return response.end();
  }
  response.writeHead(status, {
    ...headers,
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(response);
}).listen(PORT, () =>
  console.log(`Serving ${ROOT} like Cloudflare Pages on http://localhost:${PORT}`),
);
