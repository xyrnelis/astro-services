<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { renderMatrixParts, selectResultView } from '#lib/presentation/render.js';
  import { CHANNELS } from '#lib/calculation/domain/channels.js';
  import ChannelDetail from './ChannelDetail.svelte';

  const session = getChartSession();
  // Result variants are precomputed in the core. UI toggles select cached data.
  const view = $derived(session.response ? selectResultView(
    session.response.calculation as any,
    session.receptionEnabled,
    session.receptionKey,
    { includeBoundaries: session.boundaryEnabled, boundaryOptionKey: session.boundaryKey },
  ) : null);
  const matrix = $derived(view ? renderMatrixParts(view.selected, view.composite) : null);
</script>

{#if session.response && view && matrix}
  {#key session.response}
  <section id="results" class="results" aria-live="polite">
    <section id="matrix" class="result-section">
      <h2>Матрица каналов</h2>
      <!-- Keyboard users focus this region to scroll the matrix. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="table-scroll" tabindex="0" role="region" aria-label="Матрица каналов">{@html matrix.table}</div>
      {@html matrix.summary}
    </section>
    <section id="calculation" class="result-section">
      <h2>Подробный расчёт</h2>
      <div class="channel-list">
        {#each CHANNELS as channel (channel.id)}
          <ChannelDetail {channel} {view} includeReceptions={session.receptionEnabled} includeBoundaries={session.boundaryEnabled} />
        {/each}
      </div>
    </section>
  </section>
  {/key}
{/if}
