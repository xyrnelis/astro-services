<script lang="ts">
  import Checkbox from './Checkbox.svelte';
  import HelpButton from './HelpButton.svelte';

  type Option = {
    id: string; label: string; help?: string; startsBlock?: boolean; indent?: number; kind: 'boolean' | 'orb';
    value: boolean | number; disabled: boolean; invalid?: boolean;
    onChange: (value: boolean | number) => void;
  };
  let { id, title, toggle, options, activeHelp = $bindable('') }: {
    id: string; title: string; toggle?: Option; options: Option[]; activeHelp?: string;
  } = $props();
  let pointerFocus = false;
</script>

<!-- Touch focus follows pointerup; retain the guard until compatibility mouseup. -->
<svelte:window onmouseup={() => pointerFocus = false} onpointercancel={() => pointerFocus = false} />

<fieldset class="option-group">
  <legend>{title}</legend>
  {#if toggle}
    <label class="option-group-toggle">
      <Checkbox id={`${id}-toggle`} checked={Boolean(toggle.value)}
        onchange={(event) => toggle?.onChange(event.currentTarget.checked)} />{toggle.label}
    </label>
  {/if}
  <div class="option-group-options">
    {#each options as option (option.id)}
      {@const helpId = `${id}-help-${option.id}`}
      <div class="option-group-row" class:starts-block={option.startsBlock} style:--option-indent={option.indent ?? 0} role="group" aria-label={option.label}
        onpointerleave={(event) => { if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) activeHelp = ''; }}>
        {#if option.kind === 'orb'}
          <label for={`${id}-${option.id}-input`}>{option.label}</label>
          <div class="orb-control">
            <span aria-hidden="true">±</span>
            <button type="button" class="secondary-button orb-step" aria-label={`Уменьшить: ${option.label}`}
              disabled={option.disabled || option.invalid || Number(option.value) < 1}
              onclick={() => option.onChange(Math.round((Number(option.value) - 1) * 10) / 10)}>−</button>
            <input id={`${id}-${option.id}-input`} type="text" inputmode="decimal" disabled={option.disabled}
              value={Number.isFinite(option.value) ? String(option.value) : ''} aria-invalid={option.invalid}
              oninput={(event) => { const raw = event.currentTarget.value.trim().replace(',', '.'); option.onChange(raw ? Number(raw) : NaN); }} />
            <button type="button" class="secondary-button orb-step" aria-label={`Увеличить: ${option.label}`}
              disabled={option.disabled || option.invalid || Number(option.value) > 14}
              onclick={() => option.onChange(Math.round((Number(option.value) + 1) * 10) / 10)}>+</button>
            <span aria-hidden="true">°</span>
          </div>
        {:else}
          <label>
            <Checkbox id={`${id}-${option.id}-toggle`} checked={Boolean(option.value)} disabled={option.disabled}
              onchange={(event) => option.onChange(event.currentTarget.checked)} />{option.label}
          </label>
        {/if}
        {#if option.help}
          <HelpButton class="option-group-help" aria-label={`Справка: ${option.label}`}
            aria-controls={helpId} aria-expanded={activeHelp === helpId}
            onpointerdown={() => pointerFocus = true}
            onfocus={() => { if (!pointerFocus) activeHelp = helpId; }}
            onpointerenter={(event) => { if (event.pointerType === 'mouse') activeHelp = helpId; }}
            onclick={() => { activeHelp = activeHelp === helpId ? '' : helpId; pointerFocus = false; }}
            onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activeHelp = helpId; } }} />
          {#if activeHelp === helpId}
            <p id={helpId} class="option-group-popover selection-surface" role="tooltip">{option.help}</p>
          {/if}
        {/if}
      </div>
    {/each}
  </div>
</fieldset>

<style>
  .orb-control { display: flex; align-items: center; gap: 6px; }
  .orb-control input { width: 5.5ch; min-width: 0; text-align: center; padding-inline: 3px; }
  .orb-step { min-width: 28px; min-height: 28px; padding: 2px 6px; }
</style>
