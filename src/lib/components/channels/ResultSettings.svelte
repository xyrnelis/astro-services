<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { receptionOptions, boundaryOptions } from '#lib/presentation/option-settings.ts';
  import OptionGroup from '../OptionGroup.svelte';

  const session = getChartSession();
  let { open = false }: { open?: boolean } = $props();
  let activeHelp = $state('');
  const receptionItems = $derived(receptionOptions.map(option => ({
    id: option.key, label: option.label, help: option.help,
    checked: session.receptionOptions[option.key],
    disabled: !session.receptionEnabled || (option.key === 'conjunctions' && !session.receptionOptions.signs),
    onChange: (checked: boolean) => session.updateOption('reception', option.key, checked),
  })));
  const boundaryItems = $derived(boundaryOptions.map(option => ({
    id: option.key, label: option.label, help: option.help,
    checked: session.boundaryOptions[option.key],
    disabled: !session.boundaryEnabled || (option.key === 'conjunctions' && !session.boundaryOptions.signs),
    onChange: (checked: boolean) => session.updateOption('boundary', option.key, checked),
  })));

  function closeHelpOnOutsideClick(event: MouseEvent) {
    if (!(event.target as Element)?.closest?.('.option-group-help, .option-group-popover')) activeHelp = '';
  }
  function closeHelpOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') activeHelp = '';
  }
</script>

<svelte:window onclick={closeHelpOnOutsideClick} onkeydown={closeHelpOnEscape} />

{#if session.response}
  <section id="result-settings" class="result-settings card--stellar" aria-label="Настройки расчёта" hidden={!open}>
    <div class="settings-columns">
      <OptionGroup id="reception" title="Взаимные рецепции" toggleLabel="Учитывать при расчёте"
        checked={session.receptionEnabled} onChange={(checked) => session.receptionEnabled = checked}
        options={receptionItems} bind:activeHelp />
      <OptionGroup id="boundary" title="Пограничные планеты" toggleLabel="Учитывать при расчёте"
        checked={session.boundaryEnabled} onChange={(checked) => session.boundaryEnabled = checked}
        options={boundaryItems} bind:activeHelp />
    </div>
  </section>
{/if}

<style>
  .result-settings { overflow: visible; }
  .result-settings::before { border-radius: inherit; }
</style>
