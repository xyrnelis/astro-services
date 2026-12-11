<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { receptionOptions, boundaryOptions } from '#lib/presentation/option-settings.ts';

  const session = getChartSession();
  let activeHelp = $state('');

  function closeHelpOnOutsideClick(event: MouseEvent) {
    if (!(event.target as Element)?.closest?.('.reception-help, .reception-popover')) activeHelp = '';
  }
  function closeHelpOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') activeHelp = '';
  }
  function toggleHelp(id: string) {
    activeHelp = activeHelp === id ? '' : id;
  }
</script>

<svelte:window onclick={closeHelpOnOutsideClick} onkeydown={closeHelpOnEscape} />

{#if session.response}
  <section id="result-settings" class="result-settings" aria-labelledby="result-settings-title">
    <h2 id="result-settings-title">Настройки результатов</h2>
    <div class="settings-columns">
    <div class="settings-mode">
    <label class="reception-toggle">
      <input id="reception-toggle" type="checkbox" role="switch" bind:checked={session.receptionEnabled} />Учитывать рецепции
    </label>
    <p class="reception-description">Добавляет к исходным баллам начисления за обмен положениями планет во взаимной рецепции. Исходные баллы сохраняются.</p>
    <div class="reception-options">
      {#each receptionOptions as option (option.key)}
        {@const id = `reception-help-${option.key}`}
        <div class:reception-option-dependent={option.key === 'conjunctions'} class="reception-option" role="group" aria-label={option.label}
          onmouseleave={(event) => { if (!event.currentTarget.contains(document.activeElement)) activeHelp = ''; }}>
          <label>
            <input id={`reception-${option.key}-toggle`} type="checkbox"
              checked={session.receptionOptions[option.key]}
              disabled={!session.receptionEnabled || (option.key === 'conjunctions' && !session.receptionOptions.signs)}
              onchange={(event) => session.updateOption('reception', option.key, event.currentTarget.checked)} />
            {option.label}
          </label>
          <button type="button" class="reception-help" aria-label={`Справка: ${option.label}`}
            aria-controls={id} aria-expanded={activeHelp === id}
            onfocus={(event) => { if (event.currentTarget.matches(':focus-visible')) activeHelp = id; }}
            onmouseenter={() => activeHelp = id}
            onclick={() => toggleHelp(id)}
            onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activeHelp = id; } }}>i</button>
          {#if activeHelp === id}
            <p id={id} class="reception-popover" role="tooltip">{option.help}</p>
          {/if}
        </div>
      {/each}
    </div>
    </div>
    <div class="settings-mode">
    <label class="reception-toggle boundary-toggle">
      <input id="boundary-toggle" type="checkbox" role="switch" bind:checked={session.boundaryEnabled} />Учитывать пограничные планеты
    </label>
    <p class="reception-description">Добавляет к исходным баллам начисления за пограничные положения планет. Исходные баллы сохраняются.</p>
    <div class="reception-options">
      {#each boundaryOptions as option (option.key)}
        {@const id = `boundary-help-${option.key}`}
        <div class:reception-option-dependent={option.key === 'conjunctions'} class="reception-option" role="group" aria-label={option.label}
          onmouseleave={(event) => { if (!event.currentTarget.contains(document.activeElement)) activeHelp = ''; }}>
          <label>
            <input id={`boundary-${option.key}-toggle`} type="checkbox"
              checked={session.boundaryOptions[option.key]}
              disabled={!session.boundaryEnabled || (option.key === 'conjunctions' && !session.boundaryOptions.signs)}
              onchange={(event) => session.updateOption('boundary', option.key, event.currentTarget.checked)} />
            {option.label}
          </label>
          <button type="button" class="reception-help" aria-label={`Справка: ${option.label}`}
            aria-controls={id} aria-expanded={activeHelp === id}
            onfocus={(event) => { if (event.currentTarget.matches(':focus-visible')) activeHelp = id; }}
            onmouseenter={() => activeHelp = id}
            onclick={() => toggleHelp(id)}
            onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activeHelp = id; } }}>i</button>
          {#if activeHelp === id}
            <p id={id} class="reception-popover" role="tooltip">{option.help}</p>
          {/if}
        </div>
      {/each}
    </div>
    </div>
    </div>
  </section>
{/if}
