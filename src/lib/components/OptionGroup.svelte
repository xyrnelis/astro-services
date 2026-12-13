<script lang="ts">
  import Checkbox from './Checkbox.svelte';
  import HelpButton from './HelpButton.svelte';

  let { id, title, toggleLabel, checked, onChange, options, activeHelp = $bindable('') }: {
    id: string;
    title: string;
    toggleLabel: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    options: readonly {
      id: string; label: string; help: string; checked: boolean; disabled: boolean;
      onChange: (checked: boolean) => void;
    }[];
    activeHelp?: string;
  } = $props();
</script>

<fieldset class="option-group">
  <legend>{title}</legend>
  <label class="option-group-toggle">
    <Checkbox id={`${id}-toggle`} {checked}
      onchange={(event) => onChange(event.currentTarget.checked)} />{toggleLabel}
  </label>
  <div class="option-group-options">
    {#each options as option (option.id)}
      {@const helpId = `${id}-help-${option.id}`}
      <div class="option-group-row" role="group" aria-label={option.label}
        onmouseleave={(event) => { if (!event.currentTarget.contains(document.activeElement)) activeHelp = ''; }}>
        <label>
          <Checkbox id={`${id}-${option.id}-toggle`} checked={option.checked} disabled={option.disabled}
            onchange={(event) => option.onChange(event.currentTarget.checked)} />{option.label}
        </label>
        <HelpButton class="option-group-help" aria-label={`Справка: ${option.label}`}
          aria-controls={helpId} aria-expanded={activeHelp === helpId}
          onfocus={(event) => { if (event.currentTarget.matches(':focus-visible')) activeHelp = helpId; }}
          onmouseenter={() => activeHelp = helpId}
          onclick={() => activeHelp = activeHelp === helpId ? '' : helpId}
          onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activeHelp = helpId; } }} />
        {#if activeHelp === helpId}
          <p id={helpId} class="option-group-popover selection-surface" role="tooltip">{option.help}</p>
        {/if}
      </div>
    {/each}
  </div>
</fieldset>
