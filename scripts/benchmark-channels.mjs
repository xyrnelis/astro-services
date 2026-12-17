import { createReadStream } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { benchmarkDataset } from './channel-benchmark/protocol.js';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--build-only')) throw new Error('Usage: node scripts/benchmark-channels.mjs [--build-only]');

const output = await mkdtemp(join(tmpdir(), 'astro-channel-benchmark-'));
try {
  const baseline = JSON.parse(await readFile(join(project, 'test/fixtures/channel-migration-baseline-v1.json'), 'utf8'));
  await build({
    configFile: false, logLevel: 'warn', root: join(project, 'scripts/channel-benchmark'),
    publicDir: join(project, 'static'), plugins: [svelte()],
    resolve: { alias: { '#lib': join(project, 'src/lib') } },
    define: {
      'import.meta.env.ASTRO_BASE_PATH': JSON.stringify(''),
      'import.meta.env.CHANNEL_BENCHMARK_DATASET': JSON.stringify(benchmarkDataset(baseline)),
    },
    build: { outDir: output, emptyOutDir: false },
  });
} catch (error) {
  await rm(output, { recursive: true, force: true });
  throw error;
}

console.log(`Isolated benchmark build: ${output}`);
if (!args.includes('--build-only')) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.otf': 'font/otf', '.ttf': 'font/ttf' };
  const server = createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
    let path;
    try { path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { response.writeHead(400).end(); return; }
    const file = resolve(output, `.${path === '/' ? '/index.html' : path}`);
    if (!file.startsWith(output + sep)) { response.writeHead(403).end(); return; }
    try {
      if (!(await stat(file)).isFile()) { response.writeHead(404).end(); return; }
      response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      if (request.method === 'HEAD') response.end();
      else createReadStream(file).on('error', () => response.destroy()).pipe(response);
    } catch { response.writeHead(404).end(); }
  });
  server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    console.log(`Open Chrome at http://127.0.0.1:${address.port}/`);
    console.log('Keep the tab visible. Run normally, then apply 4× CPU throttling in DevTools and repeat.');
    console.log('Ctrl+C stops the local server and removes this temporary build.');
  });
  const stop = () => server.close(async () => { await rm(output, { recursive: true, force: true }); });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
