/** Vite supplies the same base path used by SvelteKit; Node consumers use root. */
export function publicAsset(path) {
  return `${import.meta.env?.ASTRO_BASE_PATH ?? ''}/${path}`;
}
