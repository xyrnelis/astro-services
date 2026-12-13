<script lang="ts">
  import { onMount, tick, type Snippet } from 'svelte';

  let { columns, minWidth = '16rem', gap = '20px', background = 'none', layout = 'flex', pageBackground = false }: {
    columns: readonly { id: string; content: Snippet; grow?: number; basis?: string }[];
    minWidth?: string;
    gap?: string;
    background?: 'none' | 'grid';
    layout?: 'flex' | 'weighted';
    pageBackground?: boolean;
  } = $props();
  let container: HTMLDivElement;
  let observer: ResizeObserver | undefined;
  let observedItems = new Set<HTMLElement>();

  function updateDividers() {
    const items = Array.from(container.children) as HTMLElement[];
    for (const item of observedItems) {
      if (!items.includes(item)) observer?.unobserve(item);
    }
    items.forEach((item, index) => {
      item.toggleAttribute('data-row-start', index === 0 || item.offsetTop !== items[index - 1].offsetTop);
      observer?.observe(item);
    });
    observedItems = new Set(items);
  }

  onMount(() => {
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateDividers);
      observer.observe(container);
    }
    updateDividers();
    return () => observer?.disconnect();
  });
  $effect(() => {
    columns;
    minWidth;
    gap;
    layout;
    void tick().then(() => { if (container?.isConnected) updateDividers(); });
  });
</script>

<div class="columns-container" class:page-background={pageBackground}>
<div class="columns-background" class:grid-background={background === 'grid'}>
<div class="content-columns" class:weighted={layout === 'weighted'} style:--column-tracks={columns.map(column => `${column.grow ?? 1}fr`).join(' ')} bind:this={container} style:--column-min-width={minWidth} style:--column-gap={gap}>
  {#each columns as column, index (column.id)}
    <div class="content-column" data-row-start={index === 0 ? '' : undefined} style:flex-grow={column.grow ?? 1} style:flex-basis={column.basis ?? 'min-content'}>
      {@render column.content()}
    </div>
  {/each}
</div>
</div>
</div>

<style>
  .content-columns { position: relative; display: flex; flex-wrap: wrap; column-gap: var(--column-gap); row-gap: var(--inner-section-gap); align-items: stretch; }
  .content-column { position: relative; flex-shrink: 1; min-width: min(100%, var(--column-min-width)); max-width: 100%; overflow-wrap: anywhere; }
  .content-column::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: calc(var(--column-gap) / -2); border-inline-start: 1px solid var(--border-subtle); pointer-events: none; }
  .content-column:first-child::before, .content-column[data-row-start]::before { display: none; }
  .columns-container { container: content-columns / inline-size; }
  .page-background { margin-inline: calc(-1 * var(--page-content-inset, 0px)); }
  .columns-background { position: relative; }
  .weighted { display: grid; grid-template-columns: var(--column-tracks); column-gap: 64px; row-gap: var(--inner-section-gap); }
  .weighted > .content-column { min-width: 0; }
  .grid-background { isolation: isolate; padding: var(--panel-padding-block) 36px; }
  .grid-background > .content-columns { margin-inline: 96px; }
  .page-background > .grid-background { padding-inline: 0; }
  .page-background > .grid-background > .content-columns { margin-inline: var(--page-content-inset, 132px); }
  .grid-background::before {
    content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background:
      linear-gradient(90deg, var(--details-grid-color) 1px, transparent 1px) 0 0 / 24px 24px,
      linear-gradient(0deg, var(--details-grid-color) 1px, transparent 1px) 0 0 / 24px 24px,
      var(--details-wash-color);
  }
  .weighted > .content-column::before {
    border: 0; width: 1px; inset-inline-start: -32px;
    background: linear-gradient(transparent, var(--details-divider-color) 24px, var(--details-divider-color) calc(100% - 24px), transparent);
  }
  @supports (mask-composite: intersect) {
    .grid-background::before {
      mask-image: linear-gradient(to right, transparent, #000 var(--details-fade-x, 96px), #000 calc(100% - var(--details-fade-x, 96px)), transparent), linear-gradient(to bottom, transparent, #000 var(--details-fade-y, 44px), #000 calc(100% - var(--details-fade-y, 44px)), transparent);
      mask-composite: intersect;
    }
  }
  @supports not (mask-composite: intersect) {
    .grid-background::before { background: radial-gradient(ellipse at center, var(--details-wash-color), transparent 78%); }
  }
  @container content-columns (width < 960px) {
    .grid-background { --details-fade-x: 32px; --details-fade-y: 28px; --details-divider-color: var(--details-divider-color-narrow); padding-inline: 28px; }
    .grid-background > .content-columns { margin-inline: clamp(16px, 4vw, 32px); }
    .weighted { grid-template-columns: minmax(0, 1fr); }
    .weighted > .content-column:not(:first-child)::before {
      display: block; inset: calc(var(--inner-section-gap) / -2) 0 auto; width: auto; height: 1px;
      background: linear-gradient(to right, transparent, var(--details-divider-color) 24px, var(--details-divider-color) calc(100% - 24px), transparent);
    }
  }
</style>
