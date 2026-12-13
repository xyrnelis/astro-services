<script lang="ts">
  import { onMount } from 'svelte';
  import type { Snippet } from 'svelte';
  import type { RadialDatum } from './chart-types.ts';

  let { items, label, icon, selectedId = null, controlsId, onSelect, accent = 'var(--radar-accent)', locale = 'ru-RU', resultKey, visible = true }: {
    items: readonly RadialDatum[];
    label: string;
    icon?: Snippet<[string]>;
    selectedId?: string | null;
    controlsId?: string;
    onSelect?: (id: string, trigger: HTMLButtonElement) => void;
    accent?: string;
    locale?: string;
    resultKey?: unknown;
    visible?: boolean;
  } = $props();

  const uid = $props.id();
  const cx = 240;
  const cy = 205;
  const rim = 139;
  const duration = 940;
  const format = $derived(new Intl.NumberFormat(locale));
  const points = $derived(items.map(item => ({
    ...item, value: Number.isFinite(item.value) && item.value > 0 ? item.value : 0,
  })));
  const max = $derived(Math.max(0, ...points.map(item => item.value)));
  const leaders = $derived(points.filter(item => item.value === max));
  const radial = $derived(points.length >= 3 && points.length <= 8);
  const centerLabel = $derived(`${leaders.map(item => item.label).join(', ')}: ${format.format(max)}`);
  const centerWidth = $derived(leaders.length === 1
    ? (icon ? (leaders[0].iconCount ?? 1) * 20 + ((leaders[0].iconCount ?? 1) - 1) : 0) + 5 + format.format(max).length * 9
    : 20);
  const innerRadius = $derived(Math.max(34.75, (centerWidth + 16) / Math.sqrt(3)));
  let elapsed = $state(duration);
  let reducedMotion = $state(true);
  let mounted = $state(false);
  let currentResult: unknown;
  let initialized = false;
  let consumed = false;

  onMount(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { reducedMotion = preference.matches; };
    update();
    mounted = true;
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  });

  $effect(() => {
    // Observe settings data too: changing it interrupts entrance and shows final values.
    const data = items;
    const key = resultKey ?? data;
    const showing = visible;
    const reduce = reducedMotion;
    if (!mounted) return;
    if (!initialized || currentResult !== key) {
      initialized = true;
      currentResult = key;
      consumed = false;
    }
    elapsed = duration;
    if (!showing) return;
    if (consumed || reduce || !radial) {
      consumed = true;
      return;
    }
    consumed = true;
    elapsed = 0;
    let started: number | undefined;
    let frame: number;
    const tick = (time: number) => {
      started ??= time;
      elapsed = Math.min(duration, time - started);
      if (elapsed < duration) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  });

  function phase(start: number, end: number) {
    return Math.max(0, Math.min(1, (elapsed - start) / (end - start)));
  }
  function easeOut(progress: number) { return 1 - (1 - progress) ** 3; }
  const gridGrowth = $derived(easeOut(phase(0, 535)));
  const spokeGrowth = $derived(easeOut(phase(70, 540)));
  const shapeProgress = $derived(phase(195, 925));
  const shapeGrowth = $derived(shapeProgress === 1 ? 1 : 1 - Math.exp(-7 * shapeProgress) * Math.cos(7.5 * shapeProgress));
  const centerProgress = $derived(phase(250, 660));

  function point(index: number, radius: number) {
    const angle = 2 * Math.PI * index / points.length - Math.PI / 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  }
  function radius(value: number) { return max > 0 ? rim * value / max : 0; }
  function polygon(getRadius: (value: number) => number) {
    return points.map((item, index) => point(index, getRadius(item.value)).join(',')).join(' ');
  }
  function buttonPath(width: number, outset = 0) {
    return `M${6 - outset},${-outset} H${width + outset} V${20 + outset} L${width - 6 + outset},${26 + outset} H${-outset} V${6 - outset} Z`;
  }
</script>

{#snippet itemContent(item: RadialDatum, index: number)}
  {#if icon}<span class="glyph" aria-hidden="true">{@render icon(item.id)}</span>{/if}
  {#if !radial}<span>{item.label}</span>{:else if !icon}<span class="glyph" aria-hidden="true">{index + 1}.</span>{/if}
  <strong class="chart-value">{format.format(item.value)}</strong>
{/snippet}

{#snippet controlFace(item: RadialDatum, index: number)}
  {#if radial}
    {@const width = (item.iconCount ?? 1) > 1 ? 78 : 50}
    <span class="button-face" style:--face-width={`${width}`}>
      <svg class="button-frame" viewBox={`-4 -4 ${width + 8} 34`} aria-hidden="true">
        <path class="button-outline" d={buttonPath(width)} vector-effect="non-scaling-stroke" />
        <path class="focus-outline" d={buttonPath(width, 3)} vector-effect="non-scaling-stroke" />
      </svg>
      {@render itemContent(item, index)}
    </span>
  {:else}
    {@render itemContent(item, index)}
  {/if}
{/snippet}

<div class="constellation" class:radial style:--chart-accent={accent} role="group" aria-label={label}>
  {#if radial}
    <svg class="radar-geometry" viewBox="0 0 480 410" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={accent} stop-opacity=".5" />
          <stop offset="1" stop-color={accent} stop-opacity=".08" />
        </linearGradient>
        <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="-40" y="-40" width="560" height="490" style="mask-type: luminance">
          <rect x="-40" y="-40" width="560" height="490" fill="white" />
          <polygon points={polygon(() => innerRadius * gridGrowth)} fill="black" />
        </mask>
        <filter id={`${uid}-glow`} x="-100%" y="-100%" width="300%" height="300%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="near" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="far" />
          <feComponentTransfer in="far" result="halo"><feFuncA type="linear" slope=".38" /></feComponentTransfer>
          <feMerge><feMergeNode in="halo" /><feMergeNode in="near" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g mask={`url(#${uid}-mask)`}>
        {#each [69.5, 104.25, 139] as guide (guide)}
          <polygon class="guide" points={polygon(() => guide * gridGrowth)} vector-effect="non-scaling-stroke" />
        {/each}
        {#each points as item, index (item.id)}
          {@const end = point(index, rim * spokeGrowth)}
          <line class="guide" x1={cx} y1={cy} x2={end[0]} y2={end[1]} vector-effect="non-scaling-stroke" />
        {/each}
        {#if max > 0}
          <g opacity={Math.min(1, shapeProgress * 4)}>
            <polygon class="profile" points={polygon(value => radius(value) * shapeGrowth)} fill={`url(#${uid}-fill)`} />
            <polygon class="profile-outline" points={polygon(value => radius(value) * shapeGrowth)} filter={`url(#${uid}-glow)`} vector-effect="non-scaling-stroke" />
          </g>
          {#each points as item, index (item.id)}
            {@const position = point(index, radius(item.value) * shapeGrowth)}
            <circle class="node" class:picked={item.id === selectedId} cx={position[0]} cy={position[1]} r="3.5" opacity={phase(600, 870)} vector-effect="non-scaling-stroke" />
          {/each}
        {/if}
      </g>
      <polygon class="center-ring" points={polygon(() => innerRadius * gridGrowth)} vector-effect="non-scaling-stroke" />
    </svg>
    <div class="center-mark" role="img" aria-label={centerLabel} style:opacity={centerProgress}
      style:--center-scale={.78 + .22 * centerProgress}>
      <span class="center-content" aria-hidden="true">
        {#if leaders.length === 1}
          {#if icon}<span class="glyph">{@render icon(leaders[0].id)}</span>{/if}
          <strong class="chart-value">{format.format(max)}</strong>
        {:else}<span class="neutral">✦</span>{/if}
      </span>
    </div>
  {/if}

  {#each points as item, index (item.id)}
    {@const position = radial ? point(index, 174) : [0, 0]}
    {@const caption = `${item.label}: ${format.format(item.value)}`}
    <div class="marker" style:left={radial ? `${100 * position[0] / 480}%` : undefined}
      style:top={radial ? `${100 * position[1] / 410}%` : undefined}>
      {#if onSelect}
        <button type="button" class="chart-control marker-control" aria-label={caption}
          aria-controls={controlsId} aria-pressed={item.id === selectedId} title={caption}
          style:opacity={phase(125, 430)} onclick={(event) => onSelect?.(item.id, event.currentTarget)}>
          {@render controlFace(item, index)}
        </button>
      {:else}
        <span class="chart-control marker-control" aria-label={caption} title={caption} style:opacity={phase(125, 430)}>{@render controlFace(item, index)}</span>
      {/if}
    </div>
  {/each}
</div>
{#if radial && !icon}
  <ol class="key" aria-label={label}>{#each points as item (item.id)}<li>{item.label}</li>{/each}</ol>
{/if}

<style>
  .constellation { display: flex; flex-wrap: wrap; gap: .45rem; min-width: 0; --radar-unit: 1px; }
  .radial { display: block; container-type: inline-size; position: relative; width: min(100%, 480px); margin-inline: auto; isolation: isolate; }
  .radial::before { content: ''; position: absolute; z-index: -1; inset: -1%; border-radius: 50%; pointer-events: none; background: radial-gradient(ellipse at 50% 46%, color-mix(in srgb, var(--radar-wash) 96%, transparent), color-mix(in srgb, var(--radar-wash) 66%, transparent) 35%, transparent 71%); }
  .radar-geometry { display: block; width: 100%; height: auto; overflow: visible; }
  .guide { fill: none; stroke: var(--border); stroke-opacity: .35; stroke-width: 1; stroke-dasharray: 3 4; }
  .profile { stroke: none; }
  .profile-outline { fill: none; stroke: var(--chart-accent); stroke-width: 1.9; stroke-linejoin: round; }
  .node { fill: var(--chart-accent); stroke: var(--chart-accent); stroke-width: 1.7; }
  .node.picked { fill: var(--text); stroke: var(--highlight-element); filter: drop-shadow(0 0 4px var(--highlight-element)); }
  .center-ring { fill: none; stroke: var(--chart-accent); stroke-opacity: .72; stroke-width: 1.05; filter: drop-shadow(0 0 3px color-mix(in srgb, var(--chart-accent) 62%, transparent)); }
  .radial .marker, .center-mark { --radar-unit: calc(100cqw / 480); position: absolute; transform: translate(-50%, -50%); }
  .center-mark { inset: 50% auto auto 50%; color: var(--text); pointer-events: none; }
  .center-content { display: flex; align-items: baseline; gap: calc(5 * var(--radar-unit)); transform: scale(var(--center-scale)); }
  .center-content .glyph { align-self: center; }
  .neutral { font-size: calc(20 * var(--radar-unit)); line-height: 1; }
  .marker-control { display: inline-flex; min-width: max(44px, calc(50 * var(--radar-unit))); min-height: max(44px, calc(42 * var(--radar-unit))); align-items: center; justify-content: center; padding: 0; border: 0; outline: none; background: transparent; box-shadow: none; color: var(--text-muted); transform: none; filter: none; }
  .button-face { position: relative; display: inline-flex; flex: none; align-items: center; justify-content: center; width: calc(var(--face-width) * var(--radar-unit)); height: calc(26 * var(--radar-unit)); gap: calc(5 * var(--radar-unit)); }
  .button-frame { position: absolute; inset: calc(-4 * var(--radar-unit)); width: calc((var(--face-width) + 8) * var(--radar-unit)); height: calc(34 * var(--radar-unit)); overflow: visible; pointer-events: none; }
  .button-outline, .focus-outline { fill: none; stroke: var(--border); stroke-width: 1; stroke-opacity: .88; transition: stroke 150ms cubic-bezier(.66, 0, .34, 1), stroke-opacity 150ms cubic-bezier(.66, 0, .34, 1), filter 110ms cubic-bezier(.66, 0, .34, 1); }
  .focus-outline { stroke: var(--text); stroke-opacity: 1; stroke-width: 1.25; stroke-dasharray: 3 3; visibility: hidden; }
  .marker-control:focus-visible .focus-outline { visibility: visible; }
  .marker-control { transition: color 150ms cubic-bezier(.66, 0, .34, 1), filter 110ms cubic-bezier(.66, 0, .34, 1); }
  .marker-control:active { filter: brightness(.88); transform: none; }
  .constellation:not(.radial) .marker-control { gap: 5px; padding: 5px; border: 1px solid var(--border); }
  .constellation:not(.radial) .marker-control:focus-visible { outline: 1.25px dashed var(--text); outline-offset: 3px; }
  .glyph { display: inline-flex; align-items: center; gap: calc(1 * var(--radar-unit)); }
  .glyph :global(.astro-symbol) { --astro-symbol-height: calc(20 * var(--radar-unit)); }
  .chart-value { font-family: var(--font-technical); font-size: calc(15 * var(--radar-unit)); line-height: 1; font-weight: 400; font-variant-numeric: tabular-nums; }
  .key { display: flex; flex-wrap: wrap; column-gap: 1.8rem; row-gap: 4px; padding-inline-start: 1.5rem; color: var(--text-muted); font-size: .875rem; }
  .marker:focus-within { z-index: 1; }
  @media (hover: hover) { .marker-control:hover { color: var(--text); } }
  @media (prefers-reduced-motion: reduce) { .marker-control, .button-outline, .focus-outline { transition: none; } }
</style>
