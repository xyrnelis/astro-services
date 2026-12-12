<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { renderPositionParts } from '#lib/presentation/render.js';
  import { PLANET_LABELS, SIGN_LABELS, HOUSE_LABELS } from '#lib/presentation/icons.js';
  import { DISPLAY_PLANETS, PLANET_NAMES } from '#lib/calculation/domain/channels.js';
  import { SIGN_NAMES } from '#lib/calculation/domain/zodiac-signs.js';
  import PersonalityCore from './PersonalityCore.svelte';
  import ContentColumns from '../ContentColumns.svelte';

  const planetIcons: Record<string, string> = PLANET_LABELS;
  const planetNames: Record<string, string> = PLANET_NAMES;
  const signIcons: Record<string, string> = SIGN_LABELS;
  const houseIcons: Record<number, string> = HOUSE_LABELS;
  const session = getChartSession();
  const chart = $derived(session.response?.chart);
  const parts = $derived(session.response ? renderPositionParts(
    session.response.chart, session.response.birthDetails, session.response.calculation.pairs as any,
    { memberships: session.response.calculation.memberships, boundaryReceptions: session.response.calculation.boundaryReceptions } as any,
  ) : null);
  function cuspPosition(longitude: number) {
    const normalized = ((longitude % 360) + 360) % 360;
    const within = normalized % 30;
    return { sign: SIGN_NAMES[Math.floor(normalized / 30)], text: `${String(Math.floor(within)).padStart(2, '0')}°${String(Math.floor((within % 1) * 60)).padStart(2, '0')}′` };
  }
</script>

{#if parts && chart}
  <div id="positions" class="positions-results" aria-live="polite">
    {#if session.response?.birthDetails.chartMode === 'cosmogram'}
      <p class="approximation">Время рождения неизвестно; расчёт на 00:00 UTC. Положения приблизительные и могут измениться в течение дня.</p>
    {/if}
    <div class="natal-overview">
      <div class="chart-placeholder" aria-hidden="true"></div>
      <section class="position-column">
        <h2 class="natal-heading-2">Положения объектов</h2>
        <table class="natal-table" aria-label="Положения объектов"><tbody>
          {#each DISPLAY_PLANETS as planet (planet)}
            {@const position = chart.positions[planet]}
            <tr>
              <td class="house-cell">{@html houseIcons[position.house]}</td>
              <td class="symbol-cell">{@html planetIcons[planet]}</td>
              <th class="planet-name" scope="row">{planetNames[planet]}</th>
              <td class="degree-cell">{position.formattedLongitude}</td>
              <td class="symbol-cell">{@html signIcons[position.sign]}</td>
            </tr>
          {/each}
        </tbody></table>
      </section>
      <section class="cusp-column">
        <h2 class="natal-heading-2">Куспиды домов</h2>
        <table class="natal-table" aria-label="Куспиды домов"><tbody>
          {#each chart.cusps as cusp, index (index)}
            {@const placement = cuspPosition(cusp)}
            <tr>
              <th class="house-cell" scope="row">{@html houseIcons[index + 1]}</th>
              <td class="degree-cell">{placement.text}</td>
              <td class="symbol-cell">{@html signIcons[placement.sign]}</td>
            </tr>
          {/each}
        </tbody></table>
      </section>
    </div>
    <div class="natal-details">
      {#snippet coreColumn()}<PersonalityCore />{/snippet}
      {#snippet boundaryColumn()}{@html parts.boundaries}{/snippet}
      {#snippet receptionColumn()}{@html parts.receptions}{@html parts.boundaryReceptions}{/snippet}
      <ContentColumns layout="weighted" background="grid" columns={[
        { id: 'core', content: coreColumn, grow: 1.02 },
        { id: 'boundaries', content: boundaryColumn, grow: .96 },
        { id: 'receptions', content: receptionColumn, grow: 1.12 },
      ]} />
    </div>
  </div>
{/if}

<style>
  .natal-overview { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: clamp(16px, 3vw, 48px); align-items: start; }
  .position-column, .cusp-column { min-width: 0; }
  .natal-table { width: auto; white-space: nowrap; }
  .natal-table tr { height: var(--natal-table-row-height); }
  .natal-table td, .natal-table th { border: 0; padding: 4px 6px; vertical-align: middle; }
  .natal-table .planet-name { text-align: left; padding-left: 0; }
  .natal-table .house-cell { width: 40px; text-align: right; color: var(--text-muted); }
  .natal-table .symbol-cell { width: 32px; text-align: center; color: var(--text-muted); }
  .natal-table .degree-cell { text-align: right; padding-left: 20px; font-variant-numeric: tabular-nums; }
  .natal-table :is(td, th):last-child { padding-right: 0; }
  .natal-table :is(td, th):first-child { padding-left: 0; }
  .natal-details { width: 100%; margin-top: 16px; }
  @media (max-width: 720px) { .natal-details { margin-top: 14px; } }
  .approximation { color: var(--text-muted); }
  @media (max-width: 1000px) { .natal-overview { grid-template-columns: minmax(0, 1fr) auto; } .chart-placeholder { display: none; } }
  @media (max-width: 700px) { .natal-overview { grid-template-columns: minmax(0, 1fr); } .natal-table { max-width: 100%; } .position-column { overflow-x: auto; } }
</style>
