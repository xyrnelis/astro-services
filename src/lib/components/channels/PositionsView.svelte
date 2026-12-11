<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { renderPositionParts } from '#lib/presentation/render.js';
  import PersonalityCore from './PersonalityCore.svelte';

  const session = getChartSession();
  const parts = $derived(session.response ? renderPositionParts(
    session.response.chart,
    session.response.birthDetails,
    session.response.calculation.pairs as any,
    {
      memberships: session.response.calculation.memberships,
      boundaryReceptions: session.response.calculation.boundaryReceptions,
    } as any,
  ) : null);
</script>

{#if parts}
  <div id="positions" class="positions-results" aria-live="polite">
    <section class="result-section positions-section">
      {@html parts.header}
      <PersonalityCore />
      {@html parts.rest}
    </section>
  </div>
{/if}
