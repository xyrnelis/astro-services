<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { renderResults } from '#lib/presentation/render.js';

  const session = getChartSession();
  // Result variants are precomputed in the core. UI toggles select cached data.
  const html = $derived(session.response ? renderResults(
    session.response.calculation as any,
    session.receptionEnabled,
    session.receptionKey,
    { includeBoundaries: session.boundaryEnabled, boundaryOptionKey: session.boundaryKey },
  ) : '');
</script>

{#if session.response}
  <section id="results" class="results" aria-live="polite">
    {@html html}
  </section>
{/if}
