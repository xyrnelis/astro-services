<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { renderPersonalityCoreSummary } from '#lib/presentation/render.js';

  const session = getChartSession();
  const summary = $derived(session.response
    ? renderPersonalityCoreSummary(session.response.calculation.core.variants[session.coreKey] as any)
    : '');
</script>

{#if session.response}
  <section class="personality-core">
    <h3 class="heading-3">Ядро личности</h3>
    <div class="core-settings">
      <label><input type="checkbox" bind:checked={session.coreOptions.dual} />Двойное управление</label>
      <label><input type="checkbox" bind:checked={session.coreOptions.boundaries} />Учитывать пограничности</label>
      <label><input type="checkbox" bind:checked={session.coreOptions.receptions} />Учитывать рецепции</label>
    </div>
    <div data-core-summary aria-live="polite">{@html summary}</div>
  </section>
{/if}
