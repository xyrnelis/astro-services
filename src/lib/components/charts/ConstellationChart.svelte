<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { RadialDatum } from './chart-types.ts';

  let { items, label, icon, selectedId = null, controlsId, onSelect, accent = 'var(--accent-primary)', locale = 'ru-RU' }: {
    items: readonly RadialDatum[];
    label: string;
    icon?: Snippet<[string]>;
    selectedId?: string | null;
    controlsId?: string;
    onSelect?: (id: string, trigger: HTMLButtonElement) => void;
    accent?: string;
    locale?: string;
  } = $props();

  const width = 384;
  const height = 318;
  const cx = width / 2;
  const cy = height / 2;
  const base = 25;
  const rim = 106;
  const format = $derived(new Intl.NumberFormat(locale));
  const points = $derived(items.map(item => ({
    ...item, value: Number.isFinite(item.value) && item.value > 0 ? item.value : 0,
  })));
  const max = $derived(Math.max(0, ...points.map(item => item.value)));
  const leaders = $derived(max > 0 ? points.filter(item => item.value === max) : []);
  const radial = $derived(points.length >= 3 && points.length <= 8);

  function point(index: number, radius: number) {
    const angle = 2 * Math.PI * index / points.length - Math.PI / 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  }

  function radius(value: number) {
    return base + (rim - base) * value / (max || 1);
  }

  function polygon(getRadius: (value: number) => number) {
    return points.map((item, index) => point(index, getRadius(item.value)).join(',')).join(' ');
  }
</script>

{#snippet itemContent(item: RadialDatum, index: number)}
  {#if icon}<span class="glyph" aria-hidden="true">{@render icon(item.id)}</span>{/if}
  {#if !radial}<span>{item.label}</span>{:else if !icon}<span class="glyph" aria-hidden="true">{index + 1}.</span>{/if}
  <strong class="chart-value">{format.format(item.value)}</strong>
{/snippet}

<div class="constellation" class:radial style:--chart-accent={accent} role="group" aria-label={label}>
  {#if radial}
    <svg viewBox="0 0 384 318" aria-hidden="true">
      {#each [25, 53, 79] as guide (guide)}
        <polygon class="guide" points={polygon(() => guide)} />
      {/each}
      <polygon class="rim" points={polygon(() => rim)} />
      <polygon class="profile" points={polygon(radius)} />
      {#each points as item, index (item.id)}
        {@const [x, y] = point(index, radius(item.value))}
        {@const leader = max > 0 && item.value === max}
        <circle class="node" class:leader class:picked={item.id === selectedId} cx={x} cy={y} r={leader ? 4.8 : 3.4} />
      {/each}
      <circle class="center-ring" cx={cx} cy={cy} r="20" />
    </svg>
    <div class="center-mark" aria-hidden="true">
      {#if leaders.length === 1 && icon}{@render icon(leaders[0].id)}{:else}✦{/if}
    </div>
  {/if}

  {#each points as item, index (item.id)}
    {@const position = radial ? point(index, 131) : [0, 0]}
    {@const caption = `${item.label}: ${format.format(item.value)}`}
    {@const leader = max > 0 && item.value === max}
    <div class="marker" class:leader style:left={radial ? `${100 * position[0] / width}%` : undefined}
      style:top={radial ? `${100 * position[1] / height}%` : undefined}>
      {#if onSelect}
        <button type="button" class="secondary-button chart-control marker-control" aria-label={caption}
          aria-controls={controlsId} aria-pressed={item.id === selectedId} title={caption}
          onclick={(event) => onSelect?.(item.id, event.currentTarget)}>
          {@render itemContent(item, index)}
        </button>
      {:else}
        <span class="chart-control marker-control" aria-label={caption} title={caption}>{@render itemContent(item, index)}</span>
      {/if}
    </div>
  {/each}
</div>
{#if radial && !icon}
  <ol class="key" aria-label={label}>{#each points as item (item.id)}<li>{item.label}</li>{/each}</ol>
{/if}

<style>
  .constellation { display: flex; flex-wrap: wrap; gap: .45rem; min-width: 0; }
  .radial { display: block; container-type: inline-size; position: relative; width: min(100%, 405px); margin-inline: auto; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .guide, .rim { fill: none; stroke: color-mix(in srgb, var(--border) 62%, transparent); }
  .guide { stroke-dasharray: 2 4; }
  .profile { fill: color-mix(in srgb, var(--chart-accent) 16%, transparent); stroke: var(--chart-accent); stroke-width: 1.7; stroke-linejoin: round; }
  .node { fill: var(--field); stroke: var(--chart-accent); stroke-width: 1.5; }
  .node.leader { fill: var(--chart-accent); stroke: var(--text); }
  .node.picked { stroke-width: 3; }
  .center-ring { fill: var(--surface); stroke: var(--border); }
  .center-mark { position: absolute; inset: 50% auto auto 50%; transform: translate(-50%, -50%); color: var(--chart-accent); display: flex; gap: 1px; align-items: center; pointer-events: none; }
  .center-mark :global(.astro-symbol) { --astro-symbol-height: clamp(10px, 4.3cqw, 18px); }
  .radial .marker { position: absolute; transform: translate(-50%, -50%); }
  .marker-control { display: inline-flex; min-width: 44px; align-items: center; justify-content: center; gap: 3px; white-space: nowrap; padding-inline: 5px; font-family: var(--font-technical); font-variant-numeric: tabular-nums; }
  .glyph { display: inline-flex; align-items: center; gap: 1px; }
  .glyph :global(.astro-symbol) { --astro-symbol-height: 17px; }
  .leader .marker-control { border-color: var(--chart-accent); }
  .leader .glyph, .marker-control[aria-pressed='true'] .glyph { color: var(--chart-accent); }
  .key { display: flex; flex-wrap: wrap; column-gap: 1.8rem; row-gap: 4px; padding-inline-start: 1.5rem; color: var(--text-muted); font-size: .875rem; }
  .marker:focus-within { z-index: 1; }
  @media (max-width: 390px) {
    .glyph :global(.astro-symbol) { --astro-symbol-height: 14px; }
  }
</style>
