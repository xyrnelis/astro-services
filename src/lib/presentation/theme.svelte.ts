import { getContext } from 'svelte';

export type ThemeId = 'dark' | 'light';
export const THEME_CONTEXT_KEY = Symbol('theme');

/** Presentation state owned by one root layout, independent of chart state. */
export class ThemeController {
  #selected = $state<ThemeId>('dark');

  get selected(): ThemeId {
    return this.#selected;
  }

  setTheme(id: ThemeId) {
    if (id !== 'dark' && id !== 'light') throw new TypeError('Unknown theme.');
    this.#selected = id;
  }
}

export function getThemeController(): ThemeController {
  const theme = getContext<ThemeController>(THEME_CONTEXT_KEY);
  if (!theme) throw new Error('Theme context is missing.');
  return theme;
}
