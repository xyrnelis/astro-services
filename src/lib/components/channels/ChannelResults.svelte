<script lang="ts">
  import { tick } from 'svelte';
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import type { CalculationResponse } from '#lib/application/contracts.ts';
  import { renderChannelBody, renderMatrixParts, selectResultView } from '#lib/presentation/render.js';
  import { PLANET_LABELS } from '#lib/presentation/icons.js';
  import { CHANNELS } from '#lib/calculation/domain/channels.js';
  import ConstellationChart from '#lib/components/charts/ConstellationChart.svelte';
  import StackedBarChart from '#lib/components/charts/StackedBarChart.svelte';
  import type { StackSelection } from '#lib/components/charts/chart-types.ts';

  let { visible = true }: { visible?: boolean } = $props();
  const session = getChartSession();
  const uid = $props.id();
  const panelId = `${uid}-steps`;
  const headingId = `${panelId}-heading`;
  const number = new Intl.NumberFormat('ru-RU');
  const series = CHANNELS.map(({ id, label }) => ({ id, label }));
  const channelById = new Map(CHANNELS.map((channel, index) => [channel.id, { channel, index }]));
  const view = $derived(session.response ? selectResultView(
    session.response.calculation as Parameters<typeof selectResultView>[0],
    session.receptionEnabled,
    session.receptionKey,
    { includeBoundaries: session.boundaryEnabled, boundaryOptionKey: session.boundaryKey },
  ) : null);
  // Retained for the matrix and summary follow-up decision.
  const legacyMatrix = $derived(view ? renderMatrixParts(view.selected, view.composite) : null);
  const totals = $derived(view ? series.map((item, index) => ({
    ...item, value: view.selected.rowTotals[index].total,
    iconCount: item.id === 'luminaries' ? 2 : 1,
  })) : []);
  const rows = $derived(view ? series.map((item, row) => ({
    ...item, segments: series.map((seriesItem, column) => ({
      id: seriesItem.id, value: view.selected.matrix[row][column].total,
    })),
  })) : []);
  let picked = $state.raw<{ selection: StackSelection; response: CalculationResponse } | null>(null);
  const selection = $derived(picked && picked.response === session.response ? picked.selection : null);
  let trigger: HTMLButtonElement | null = null;
  let detailHeading = $state<HTMLHeadingElement>();
  let chartHeading = $state<HTMLHeadingElement>();

  const detail = $derived.by(() => {
    if (!view || !selection) return null;
    const source = channelById.get(selection.rowId);
    const target = selection.segmentId ? channelById.get(selection.segmentId) : undefined;
    if (!source) return null;
    const score = target ? view.selected.matrix[source.index][target.index] : view.selected.rowTotals[source.index];
    const html = renderChannelBody(
      source.channel, view.selected, view.positions, view.pairs,
      session.receptionEnabled, session.boundaryEnabled,
      { targetIndex: target?.index ?? null },
    );
    return {
      title: target ? `${source.channel.label} → ${target.channel.label}` : `${source.channel.label} · все начисления`,
      total: number.format(score.total),
      html,
    };
  });

  // Minimum outer card widths while the cards share a row. Stacked cards use available width.
  const CHART_CARD_MIN_WIDTH = 320;
  const DETAIL_CARD_MIN_WIDTH = 360;
  const CARD_COLUMN_GAP = 12;
  let cardContainer = $state<HTMLDivElement>();
  let availableWidth = $state(0);
  const requiredWidth = $derived(CHART_CARD_MIN_WIDTH * 2 + CARD_COLUMN_GAP
    + (detail ? DETAIL_CARD_MIN_WIDTH + CARD_COLUMN_GAP : 0));
  const stacked = $derived(availableWidth < requiredWidth);

  $effect(() => {
    if (!cardContainer) return;
    const container = cardContainer;
    const measure = () => { availableWidth = container.clientWidth; };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  });

  async function showSteps(next: StackSelection, button: HTMLButtonElement) {
    if (!session.response) return;
    picked = { selection: next, response: session.response };
    trigger = button;
    await tick();
    detailHeading?.focus();
  }

  function closeSteps() {
    picked = null;
    if (trigger?.isConnected) trigger.focus();
    else chartHeading?.focus();
    trigger = null;
  }

  function selectRadar(id: string, button: HTMLButtonElement) {
    if (selection?.rowId === id && selection.segmentId === null) {
      picked = null;
      trigger = null;
      button.focus();
    } else {
      void showSteps({ rowId: id, segmentId: null }, button);
    }
  }
</script>

{#snippet channelIcon(id: string)}
  {@const channel = channelById.get(id)?.channel}
  {#if channel}
    {#each (id === 'luminaries' ? channel.planets : channel.planets.slice(0, 1)) as planet (planet)}
      {@html PLANET_LABELS[planet as keyof typeof PLANET_LABELS]}
    {/each}
  {/if}
{/snippet}

{#if view}
  <section id="results" class="results">
    <!-- Legacy matrix and summaries are retained for the follow-up decision.
    <section id="matrix" class="result-section">
      <h2>Матрица каналов</h2>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Матрица каналов">{@html legacyMatrix.table}</div>
      {@html legacyMatrix.summary}
    </section>
    -->
    <div class="channel-graphs" class:has-detail={Boolean(detail)} class:stacked bind:this={cardContainer}
      style:--chart-card-min-width={`${CHART_CARD_MIN_WIDTH}px`}
      style:--detail-card-min-width={`${DETAIL_CARD_MIN_WIDTH}px`}
      style:--card-column-gap={`${CARD_COLUMN_GAP}px`}>
      <section class="result-section card--stellar channel-radar">
        <h2 class="heading-2 chart-heading" tabindex="-1" bind:this={chartHeading}>Баланс каналов</h2>
        <p class="chart-caption caption-medium">Нажми на символ, чтобы посмотреть шаги начисления.</p>
        <ConstellationChart items={totals} accent="var(--radar-accent)" label="Баланс каналов" icon={channelIcon}
          resultKey={session.response} {visible}
          selectedId={selection?.rowId} controlsId={panelId}
          onSelect={selectRadar} />
      </section>
      <section class="result-section card--stellar channel-composition">
        <h2 class="heading-2 chart-heading">Состав каналов</h2>
        <p class="chart-caption caption-medium">Строка показывает все начисления, цветной сегмент — только выбранную пару.</p>
        <StackedBarChart {rows} {series} label="Состав каналов" icon={channelIcon}
          {selection} controlsId={panelId} onSelect={showSteps} />
      </section>
      <section id={panelId} class="result-section card--stellar channel-detail" hidden={!detail} aria-labelledby={headingId}>
        {#if detail}
          <button type="button" class="detail-close-button bp-compact-cut bp-compact-control bp-pad-icon-sm bp-surface-quiet"
            aria-label="Закрыть" title="Закрыть" onclick={closeSteps}>
            <span class="cut-selection-outline" aria-hidden="true"></span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
          <header class="detail-heading">
            <div>
              <h2 id={headingId} class="heading-2 chart-heading" tabindex="-1" bind:this={detailHeading}>{detail.title}</h2>
              <p class="chart-caption caption-medium" class:detail-total={!selection?.segmentId}>Баллы: {detail.total}</p>
            </div>
          </header>
          {#if detail.html}
            <div class="channel-body">{@html detail.html}</div>
          {:else}
            <p class="chart-caption caption-medium">При этих настройках начислений нет.</p>
          {/if}
        {/if}
      </section>
    </div>

  </section>
{/if}

<style>
  .results { animation: none; }
  .detail-total { font-family: var(--font-body); font-size: 18px; }
  .channel-graphs {
    --card-header-inset: max(var(--panel-padding-block), calc(var(--compact-icon-sm-size) + var(--small-row-gap) * 2));
    --radar-share: 1.2fr;
    --bars-share: 1.5fr;
    --detail-share: 1fr;
    display: grid;
    grid-template-columns: minmax(var(--chart-card-min-width), var(--radar-share)) minmax(var(--chart-card-min-width), var(--bars-share));
    column-gap: var(--card-column-gap); row-gap: var(--section-gap); align-items: start;
  }
  .channel-graphs > .result-section { padding-top: var(--card-header-inset); }
  .channel-graphs.has-detail { grid-template-columns: minmax(var(--chart-card-min-width), var(--radar-share)) minmax(var(--chart-card-min-width), var(--bars-share)) minmax(var(--detail-card-min-width), var(--detail-share)); }
  .channel-graphs.stacked { grid-template-columns: minmax(0, 1fr); justify-items: stretch; }
  .channel-composition { min-width: 0; }
  .channel-detail > .detail-close-button {
    position: absolute;
    top: calc(var(--card-header-inset) - var(--compact-icon-sm-size) - var(--small-row-gap));
    right: var(--panel-padding-inline);
  }
  .channel-detail:not([hidden]) { animation: channel-panel-in 225ms cubic-bezier(.22, .75, .22, 1); }
  @keyframes channel-panel-in { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .channel-detail:not([hidden]) { animation: none; } }
</style>
