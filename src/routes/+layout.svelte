<script lang="ts">
  import { setContext } from 'svelte';
  import { THEME_CONTEXT_KEY, ThemeController } from '#lib/presentation/theme.svelte.ts';
  import '../styles.css';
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

{@render children()}
