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
    <div class="channel-graphs">
      <section class="result-section channel-radar">
        <h2 class="heading-2 chart-heading" tabindex="-1" bind:this={chartHeading}>Созвездие</h2>
        <p class="chart-caption caption-medium">Нажми на символ, чтобы посмотреть шаги начисления.</p>
        <ConstellationChart items={totals} accent="var(--radar-accent)" label="Баллы по каналам" icon={channelIcon}
          resultKey={session.response} {visible}
          selectedId={selection?.rowId} controlsId={panelId}
          onSelect={selectRadar} />
      </section>
      <section class="channel-composition">
        <h2 class="heading-2 chart-heading">Состав каналов</h2>
        <p class="chart-caption caption-medium">Строка показывает все начисления, цветной сегмент — только выбранную пару.</p>
        <div class="result-section card--stellar">
          <StackedBarChart {rows} {series} label="Состав каналов" icon={channelIcon}
            {selection} controlsId={panelId} onSelect={showSteps} />
        </div>
      </section>
    </div>

    <section id={panelId} class="result-section card--stellar channel-detail" hidden={!detail} aria-labelledby={headingId}>
      {#if detail}
        <header class="detail-heading">
          <div>
            <h2 id={headingId} class="heading-2 chart-heading" tabindex="-1" bind:this={detailHeading}>{detail.title}</h2>
            <p class="chart-caption caption-medium">Баллы: {detail.total}</p>
          </div>
          <button type="button" class="secondary-button" onclick={closeSteps}>Закрыть</button>
        </header>
        {#if detail.html}
          <div class="channel-body">{@html detail.html}</div>
        {:else}
          <p class="chart-caption caption-medium">При этих настройках начислений нет.</p>
        {/if}
      {/if}
    </section>
  </section>
{/if}

<style>
  .results { animation: none; }
  .channel-graphs { display: grid; grid-template-columns: minmax(0, .94fr) minmax(0, 1.26fr); gap: 12px; align-items: start; }
  .channel-radar { padding: 0; background: transparent; border: 0; box-shadow: none; overflow: visible; }
  .channel-composition { min-width: 0; }
  .detail-heading { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px; }
  .channel-detail { width: calc((100% - 12px) * .572727); align-self: flex-end; }
  .channel-detail:not([hidden]) { animation: channel-panel-in 225ms cubic-bezier(.22, .75, .22, 1); }
  @keyframes channel-panel-in { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: none; } }
  @media (max-width: 800px) {
    .channel-graphs { grid-template-columns: minmax(0, 1fr); }
    .channel-detail { width: 100%; }
  }
  @media (prefers-reduced-motion: reduce) { .channel-detail:not([hidden]) { animation: none; } }
</style>
