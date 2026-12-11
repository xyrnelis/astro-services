import { readFile, stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';

const root = resolve('build');
const base = process.env.BASE_PATH ?? '';
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const license = await readFile(resolve(root, 'LICENSE'), 'utf8');
assert.ok(license.length > 30000 && license.includes('GNU AFFERO GENERAL PUBLIC LICENSE'));
assert.ok(html.includes('https://github.com/xyrnelis/astro-services'));
assert.ok(html.includes(`href="${base}/NOTICE.html"`));
assert.ok(html.includes(`href="${base}/astro-icons/astro-icons.svg#`));
assert.ok(html.includes('./_app/immutable/entry/start.'));

const assets = new Set(['NOTICE.html', 'astro-icons/astro-icons.svg']);
const notice = await readFile(resolve(root, 'NOTICE.html'), 'utf8');
for (const match of notice.matchAll(/href="\.\/([^"]+)"/g)) assets.add(match[1]);
for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const url = match[1];
  if (url.startsWith('./_app/')) assets.add(url.slice(2).split(/[?#]/)[0]);
  if (url.startsWith('/_app/') && base) throw new Error(`Root-relative asset in subpath build: ${url}`);
}
for (const asset of assets) {
  const path = resolve(root, asset);
  assert.ok(path.startsWith(root + sep), `Invalid asset path: ${asset}`);
  assert.ok((await stat(path)).size > 0, `Empty asset: ${asset}`);
}
console.log(`Verified ${assets.size} static assets for ${base || '/'} and the project license.`);
