<script lang="ts">
  import { getThemeController, type ThemeId } from '#lib/presentation/theme.svelte.ts';
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';

  const theme = getThemeController();
  const session = getChartSession();
  let value = $state('Synthetic input');
  export function setTheme(id: ThemeId) { theme.setTheme(id); }
  export function snapshot() { return { selected: theme.selected, session }; }
</script>

<input aria-label="Test input" bind:value />
<details><summary>Test explanation</summary><p>Existing explanation</p></details>
<p role="tooltip">Existing help</p>
<div data-result>{@html '<table><tbody><tr><td class="total-cell">5 / 8 (+3 рец.)</td></tr></tbody></table>'}</div>
<svg aria-hidden="true"><circle cx="5" cy="5" r="3" fill="currentColor" /></svg>
