<script lang="ts">
  import EntryZodiacAnimation from '../../src/lib/components/EntryZodiacAnimation.svelte';
  import type { EntryZodiacPalette, EntryZodiacCounts } from '../../src/lib/components/entry-zodiac-canvas.ts';
  import '../../src/styles.css';

  let visible = $state(true);
  let palette = $state<EntryZodiacPalette | undefined>();
  let counts = $state<EntryZodiacCounts | null>(null);
  export function show(value: boolean) { visible = value; }
  export function setPalette(value: EntryZodiacPalette) { palette = value; }
  export function snapshot() { return counts; }
</script>

<div class="preview">
  {#if visible}<EntryZodiacAnimation {palette} onReady={value => counts = value} />{/if}
  <output aria-label="Isolated renderer diagnostics">{counts ? `${counts.glyphs} glyphs · ${counts.stars} stars` : 'Renderer loading'}</output>
</div>

<style>
  .preview { position: relative; isolation: isolate; min-height: 100svh; background: var(--sky-background); }
  output { position: relative; margin: 20px; color: var(--text); font: 16px monospace; }
</style>
