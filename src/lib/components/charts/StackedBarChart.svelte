<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ChartKey, StackedRow, StackSelection } from './chart-types.ts';

  let { rows, series, label, icon, selection = null, controlsId, onSelect,
    emptyLabel = 'Нет начислений', legendLabel = 'Состав', locale = 'ru-RU' }: {
    rows: readonly StackedRow[];
    series: readonly ChartKey[];
    label: string;
    icon?: Snippet<[string]>;
    selection?: StackSelection | null;
    controlsId?: string;
    onSelect?: (selection: StackSelection, trigger: HTMLButtonElement) => void;
    emptyLabel?: string;
    legendLabel?: string;
    locale?: string;
  } = $props();

  const format = $derived(new Intl.NumberFormat(locale));
  const data = $derived(rows.map(row => {
    const values = new Map(row.segments.map(item => [item.id, item.value]));
    const cells = series.flatMap((item, index) => {
      const value = values.get(item.id);
      if (value === undefined || !Number.isFinite(value) || value <= 0) return [];
      return [{ ...item, value, color: colorFor(item, index) }];
    });
    return { ...row, cells, total: cells.reduce((sum, item) => sum + item.value, 0) };
  }));
  const max = $derived(Math.max(0, ...data.map(row => row.total)));
  const visibleSeries = $derived(new Set(data.flatMap(row => row.cells.map(cell => cell.id))));

  function colorFor(item: ChartKey, index: number) {
    return item.color ?? `var(--chart-series-${index % 6 + 1}, var(--accent-primary))`;
  }

  function fire(rowId: string, segmentId: string | null, event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    onSelect?.({ rowId, segmentId }, event.currentTarget);
  }
</script>

{#snippet glyph(id: string)}
  {#if icon}<span class="glyph" aria-hidden="true">{@render icon(id)}</span>{/if}
{/snippet}

<div class="stack" role="group" aria-label={label}>
  <div class="scale" aria-hidden="true"><span>0</span><span>{format.format(max)}</span></div>
  {#each data as row (row.id)}
    {@const active = selection?.rowId === row.id}
    <div class="row" class:active>
      {#snippet rowLabel()}
        <span class="identity">{@render glyph(row.id)}<span>{row.label}</span></span>
        <strong class="chart-value">{format.format(row.total)}</strong>
      {/snippet}
      {#if onSelect}
        <button type="button" class="secondary-button chart-control row-label" aria-label={`${row.label}: ${format.format(row.total)}`}
          aria-controls={controlsId} aria-pressed={active && selection?.segmentId === null}
          onclick={(event) => fire(row.id, null, event)}>
          {@render rowLabel()}
        </button>
      {:else}
        <div class="chart-control row-label">{@render rowLabel()}</div>
      {/if}
      <div class="track" role="group" aria-label={row.label}>
        {#each row.cells as cell (cell.id)}
          {@const picked = active && selection?.segmentId === cell.id}
          {@const caption = `${row.label} → ${cell.label}: ${format.format(cell.value)}`}
          {@const width = `${(cell.value / max) * 100}%`}
          {#snippet value()}
            <span class="segment-value" aria-hidden="true">{@render glyph(cell.id)}<strong class="chart-value">{format.format(cell.value)}</strong></span>
          {/snippet}
          {#if onSelect}
            <button type="button" class="segment" style:flex-basis={width} style:--segment-color={cell.color}
              style:--segment-units={Number.isSafeInteger(cell.value) ? cell.value : 1}
              aria-pressed={picked} aria-controls={controlsId} aria-label={caption} title={caption}
              onclick={(event) => fire(row.id, cell.id, event)}>{@render value()}</button>
          {:else}
            <div class="segment" style:flex-basis={width} style:--segment-color={cell.color}
              style:--segment-units={Number.isSafeInteger(cell.value) ? cell.value : 1}
              aria-label={caption} role="img" title={caption}>{@render value()}</div>
          {/if}
        {:else}
          <span class="empty">{emptyLabel}</span>
        {/each}
      </div>
    </div>
  {/each}
  {#if visibleSeries.size}
    <ul class="legend" aria-label={legendLabel}>
      {#each series as item, index (item.id)}
        {#if visibleSeries.has(item.id)}
          <li style:--segment-color={colorFor(item, index)}>
            {@render glyph(item.id)}<span>{item.label}</span>
          </li>
        {/if}
      {/each}
    </ul>
  {/if}
</div>

<style>
  .stack { --row-label-min-width: 150px; container: stack / inline-size; min-width: 0; }
  .scale, .row { display: grid; grid-template-columns: minmax(var(--row-label-min-width), 26%) minmax(0, 1fr); gap: 2px 8px; align-items: center; }
  .scale { color: var(--text-muted); font: .875rem var(--font-technical); grid-template-columns: minmax(var(--row-label-min-width), 26%) auto minmax(0, 1fr); }
  .scale::before { content: ''; }
  .scale span:last-child { text-align: right; }
  .row + .row { margin-top: 5px; }
  .row-label { display: flex; align-items: center; justify-content: space-between; gap: .25rem; min-width: 0; padding-inline: 6px; text-align: start; }
  .row-label > .chart-value { flex: none; }
  .active .row-label { border-color: var(--accent-primary); }
  .identity { display: flex; min-width: 0; align-items: center; gap: 3px; white-space: nowrap; overflow-wrap: normal; }
  .glyph { display: inline-flex; flex: none; }
  .glyph :global(.astro-symbol) { --astro-symbol-height: 15px; }
  .track { display: flex; isolation: isolate; min-width: 0; min-height: 44px; align-items: stretch; background-color: var(--field);
    background-image: repeating-linear-gradient(to right, transparent 0 calc(25% - 1px), color-mix(in srgb, var(--border) 40%, transparent) calc(25% - 1px) 25%); }
  .segment { container: segment / inline-size; position: relative; display: grid; place-items: center; flex: 0 0 auto; min-width: 0; padding: 0; border: 0; background: none; color: var(--chart-series-ink, var(--on-primary)); }
  .segment::before { content: ''; position: absolute; inset: 7px 0; background-color: var(--segment-color); border-inline-end: 1px solid color-mix(in srgb, currentColor 35%, transparent);
    background-image: linear-gradient(to right, transparent calc(100% - 1px), color-mix(in srgb, currentColor 18%, transparent) 0);
    background-size: calc(100% / var(--segment-units)) 100%; }
  .segment:first-child::before { border-start-start-radius: 4px; border-end-start-radius: 4px; }
  .segment:last-child::before { border-start-end-radius: 4px; border-end-end-radius: 4px; border-inline-end: 0; }
  button.segment::before { box-shadow: var(--control-shadow); transition: box-shadow 150ms ease; }
  button.segment:is([aria-pressed='true'], :active, :focus-visible):not(:disabled)::before {
    box-shadow: inset 0 0 0 1px var(--selection-outline), var(--selection-shadow);
  }
  @media (hover: hover) {
    button.segment:hover:not(:disabled)::before { box-shadow: inset 0 0 0 1px var(--selection-outline), var(--selection-shadow); }
  }
  button.segment:focus-visible { box-shadow: none; }
  .segment:focus-visible { z-index: 1; }
  .segment-value { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 3px; overflow: hidden; max-width: 100%; font-size: 16px; }
  .empty { align-self: center; padding-inline: 8px; color: var(--text-muted); font-size: .875rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 11px; margin: 8px 0 0; padding: 6px 0 0; border-top: 1px solid var(--border); list-style: none; color: var(--text-muted); font-size: .875rem; }
  .legend li { display: flex; align-items: center; gap: 3px; }
  .legend .glyph { color: var(--segment-color); }
  @container segment (max-width: 48px) { .segment-value .glyph { display: none; } }
  @container segment (max-width: 20px) { .segment-value { visibility: hidden; } }
  @container stack (max-width: 560px) {
    .row { grid-template-columns: minmax(0, 1fr); }
    .scale { grid-template-columns: auto minmax(0, 1fr); }
    .scale::before { display: none; }
  }
</style>
