<script lang="ts">
  import { setContext } from 'svelte';
  import { THEME_CONTEXT_KEY, ThemeController } from '#lib/presentation/theme.svelte.ts';
  import '#lib/presentation/patterns/surface-patterns.css';
  import '../styles.css';
  import '#lib/presentation/patterns/control-sizes.css';
  import '#lib/presentation/patterns/compact-patterns.css';
  import '#lib/presentation/patterns/chart-patterns.css';
  import '#lib/presentation/patterns/natal-detail-patterns.css';
  import SiteStarfield from '#lib/components/SiteStarfield.svelte';
  import { CHART_SESSION_KEY, ChartSession } from '#lib/application/chart-session.svelte.ts';

  let { children } = $props();
  const session = new ChartSession();
  setContext(CHART_SESSION_KEY, session);
  const theme = new ThemeController();
  setContext(THEME_CONTEXT_KEY, theme);

  $effect(() => {
    document.documentElement.dataset.theme = theme.selected;
  });
</script>

<div class="app-frame">
  <SiteStarfield />
  {@render children()}
</div>

<style>
  .app-frame { position: relative; isolation: isolate; min-height: 100svh; display: flex; flex-direction: column; }
</style>
