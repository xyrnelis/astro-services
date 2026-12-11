<script lang="ts">
  import { tick } from 'svelte';
  let { id, name, options, value = $bindable(''), disabled = false, describedby }: {
    id: string; name: string; options: { value: string; label: string }[];
    value: string; disabled?: boolean; describedby?: string;
  } = $props();
  let open = $state(false);
  let active = $state(0);
  let wrapper: HTMLDivElement;
  const selected = $derived(options.find(option => option.value === value));
  $effect(() => {
    if (!open) return;
    const optionId = `${id}-option-${active}`;
    void tick().then(() => document.getElementById(optionId)?.scrollIntoView?.({ block: 'nearest' }));
  });
  function show() {
    if (disabled || !options.length) return;
    active = Math.max(0, options.findIndex(option => option.value === value));
    open = true;
  }
  function choose(index: number) {
    if (!options[index]) return;
    value = options[index].value;
    open = false;
  }
  function keys(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); open = false; return; }
    if (event.key === 'Tab') { open = false; return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) show();
      else active = Math.max(0, Math.min(options.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)));
    } else if (open && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault(); active = event.key === 'Home' ? 0 : options.length - 1;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); if (open) choose(active); else show();
    }
  }
</script>

<svelte:window onclick={(event) => { if (open && event.target instanceof Node && !wrapper.contains(event.target)) open = false; }} />
<div class="select-wrap" bind:this={wrapper}>
  <input type="hidden" {name} {value} {disabled} />
  <button type="button" {id} {disabled} role="combobox" aria-expanded={open} aria-controls={`${id}-options`}
    aria-haspopup="listbox" aria-activedescendant={open ? `${id}-option-${active}` : undefined} aria-describedby={describedby}
    onclick={() => { if (open) open = false; else show(); }} onkeydown={keys}>
    <span>{selected?.label ?? ''}</span>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
  </button>
  {#if open}
    <div class="options" id={`${id}-options`} role="listbox" aria-labelledby={id}>
      {#each options as option, index (option.value)}
        <div id={`${id}-option-${index}`} role="option" tabindex="-1" aria-selected={value === option.value} class:active={active === index}
          onpointermove={() => active = index} onmousedown={(event) => event.preventDefault()} onclick={() => choose(index)}
          onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(index); } }}>{option.label}</div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .select-wrap { position: relative; min-width: 0; }
  button { width: 100%; min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 10px; text-align: left; font: inherit; color: var(--text); background: var(--field); border: 1px solid var(--border); border-radius: var(--radius-base); }
  button span { min-width: 0; overflow-wrap: anywhere; }
  svg { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.5; }
  .options { position: absolute; top: calc(100% + 4px); inset-inline: 0; z-index: 10; max-height: 240px; overflow-y: auto; padding: 4px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-base); box-shadow: var(--popover-shadow); }
  [role='option'] { padding: 8px; overflow-wrap: anywhere; }
  [role='option'].active { background: var(--field); color: var(--text); }
  [role='option'][aria-selected='true'] { color: var(--accent-primary); }
</style>
