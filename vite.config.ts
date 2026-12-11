import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapterAuto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';

const requestedBase = process.env.BASE_PATH ?? '';
if (requestedBase && (!requestedBase.startsWith('/') || requestedBase.endsWith('/'))) {
  throw new Error('BASE_PATH must start with / and have no trailing slash.');
}
const basePath = requestedBase as '' | `/${string}`;

// SvelteKit 3: framework configuration belongs to the Vite plugin.
// For Vercel use auto; `npm run build:static` creates standalone static files.
export default defineConfig({
  define: { 'import.meta.env.ASTRO_BASE_PATH': JSON.stringify(basePath) },
  plugins: [sveltekit({
    paths: { base: basePath },
    adapter: process.env.DEPLOY_TARGET === 'static'
      ? adapterStatic({ pages: 'build', assets: 'build' })
      : adapterAuto(),
  })],
});
