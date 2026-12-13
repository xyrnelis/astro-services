<script lang="ts">
  import { onMount } from 'svelte';
  import { mountEntryZodiacCanvas, type EntryZodiacPalette, type EntryZodiacCounts, type EntryZodiacController } from './entry-zodiac-canvas.ts';

  let { palette, onReady }: { palette?: EntryZodiacPalette; onReady?: (counts: EntryZodiacCounts) => void } = $props();
  let canvas: HTMLCanvasElement;
  let renderer = $state.raw<EntryZodiacController | null>(null);

  $effect(() => { if (palette) renderer?.setPalette(palette); });
  onMount(() => {
    const mounted = mountEntryZodiacCanvas(canvas, { palette });
    renderer = mounted;
    void mounted.ready.then(ready => { if (ready && renderer === mounted) onReady?.(mounted.counts); });
    return () => { renderer = null; mounted.dispose(); };
  });
</script>

<canvas class="entry-zodiac-animation" aria-hidden="true" inert bind:this={canvas}></canvas>

<style>
  .entry-zodiac-animation { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; }
</style>
