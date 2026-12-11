<script lang="ts">
  import { onMount } from 'svelte';
  import { PLANET_LABELS } from '#lib/presentation/icons.js';
  import { initializeParallax } from '#lib/presentation/parallax.js';

  let scene: HTMLDivElement;
  const glyphs = ['Sun', 'Moon', 'Saturn', 'Mars', 'Venus', 'Chiron'] as const;
  onMount(() => initializeParallax(scene));
</script>

<div class="workspace-graphics" aria-hidden="true" bind:this={scene}>
  <div class="coordinate-grid"></div>
  <div class="nebula-texture"></div>
  <svg class="orbital-lines" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMin slice">
    <g fill="none" stroke="currentColor" stroke-width=".7">
      <ellipse cx="650" cy="180" rx="330" ry="115" transform="rotate(-20 650 180)" />
      <ellipse cx="650" cy="180" rx="260" ry="150" transform="rotate(16 650 180)" />
      <path d="M150 360Q450 -60 920 220M300 370Q600 80 950 110" stroke-dasharray="3 12" />
    </g>
  </svg>
  <svg class="constellation-pattern" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMin slice">
    <g fill="none" stroke="currentColor" stroke-width="1">
      <path d="M50 110L120 55L210 105L260 30M680 310L770 360L855 275L940 330" />
      {#each [[50,110],[120,55],[210,105],[260,30],[680,310],[770,360],[855,275],[940,330]] as [x,y]}
        <circle cx={x} cy={y} r="3" fill="currentColor" />
      {/each}
    </g>
  </svg>
  {#each [0.2, 0.55, 0.95] as depth, layer}
    <div class="star-layer" style={`--depth:${depth}; --glyph-size:${26 + layer * 10}px`}>
      {#each Array(layer === 0 ? 34 : 33) as _, i}
        <i class="star-point" style={`left:${(i * 37 + layer * 19) % 100}%;top:${(i * 61 + layer * 23) % 100}%;--star-size:${i % 5 === 0 ? 3 : 1}px`}></i>
      {/each}
      {#each glyphs.slice(layer * 2, layer * 2 + 2) as glyph, i}
        <span class="star-glyph" style={`left:${18 + layer * 24 + i * 12}%;top:${10 + layer * 12 + i * 35}%`}>{@html PLANET_LABELS[glyph]}</span>
      {/each}
    </div>
  {/each}
</div>
