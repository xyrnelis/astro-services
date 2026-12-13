<script lang="ts">
  import { setContext } from 'svelte';
  import { THEME_CONTEXT_KEY, ThemeController } from '#lib/presentation/theme.svelte.ts';
  import '#lib/presentation/patterns/surface-patterns.css';
  import '../styles.css';
  import '#lib/presentation/patterns/control-sizes.css';
  import '#lib/presentation/patterns/vertical-spacing.css';
  import '#lib/presentation/patterns/compact-patterns.css';
  import '#lib/presentation/patterns/navigation-patterns.css';
  import '#lib/presentation/patterns/chart-patterns.css';
  import '#lib/presentation/patterns/information-patterns.css';
  import '#lib/presentation/patterns/selection-patterns.css';
  import '#lib/presentation/patterns/small-control-patterns.css';
  import '#lib/presentation/patterns/natal-detail-patterns.css';
  import SiteStarfield from '#lib/components/SiteStarfield.svelte';
  import EntryZodiacAnimation from '#lib/components/EntryZodiacAnimation.svelte';
  import { readEntryZodiacPalette, type EntryZodiacPalette } from '#lib/components/entry-zodiac-canvas.ts';
  import { ENTRY_BACKGROUND_KEY, EntryBackgroundController } from '#lib/presentation/entry-background.svelte.ts';
  import { CHART_SESSION_KEY, ChartSession } from '#lib/application/chart-session.svelte.ts';

  let { children } = $props();
  const session = new ChartSession();
  setContext(CHART_SESSION_KEY, session);
  const theme = new ThemeController();
  setContext(THEME_CONTEXT_KEY, theme);
  const background = new EntryBackgroundController();
  setContext(ENTRY_BACKGROUND_KEY, background);
  let motionAllowed = $state(false);
  let palette = $state<EntryZodiacPalette>();
  let activation = $state.raw<{ token: symbol; ready: boolean } | null>(null);
  const animate = $derived(background.visible && motionAllowed);

  $effect(() => {
    document.documentElement.dataset.theme = theme.selected;
    palette = readEntryZodiacPalette(document.documentElement);
  });

  $effect(() => {
    if (!background.visible || !window.matchMedia) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { motionAllowed = !preference.matches; };
    sync();
    preference.addEventListener('change', sync);
    return () => { preference.removeEventListener('change', sync); motionAllowed = false; };
  });

  $effect(() => {
    if (animate) activation = { token: Symbol('entry-activation'), ready: false };
    return () => { activation = null; };
  });
</script>

<div class="app-frame">
  <SiteStarfield starsVisible={!(animate && activation?.ready)} />
  {#if animate && activation}
    {@const current = activation}
    {#key current.token}
      <EntryZodiacAnimation {palette} onReady={() => {
        if (activation?.token === current.token) activation = { ...current, ready: true };
      }} />
    {/key}
  {/if}
  {@render children()}
</div>

<style>
  .app-frame { position: relative; isolation: isolate; min-height: 100svh; display: flex; flex-direction: column; }
</style>
