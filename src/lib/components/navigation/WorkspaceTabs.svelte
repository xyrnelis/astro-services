<script lang="ts">
  type View = 'natal' | 'channels';
  let { active, hasResults, onSelect }: {
    active: View; hasResults: boolean; onSelect: (view: View) => void;
  } = $props();

  let track: HTMLDivElement;
  const tabs: { id: View; label: string }[] = [
    { id: 'natal', label: 'Натальная карта' },
    { id: 'channels', label: 'Каналы' },
  ];

  function handleKeys(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next: View = 'natal';
    if (hasResults) {
      if (event.key === 'End') next = 'channels';
      else if (event.key !== 'Home') next = active === 'natal' ? 'channels' : 'natal';
    }
    onSelect(next);
    track.querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus({ preventScroll: true });
  }
</script>

<div class="bp-nav-track" bind:this={track} role="tablist" aria-label="Разделы Astro Services">
  {#each tabs as tab (tab.id)}
    {@const disabled = tab.id === 'channels' && !hasResults}
    <button
      type="button" class="bp-nav-tab" id={`tab-${tab.id}`} role="tab"
      aria-selected={active === tab.id} aria-controls={`panel-${tab.id}`}
      tabindex={active === tab.id ? 0 : -1} {disabled}
      title={disabled ? 'Сначала рассчитайте натальную карту' : undefined}
      onclick={() => onSelect(tab.id)} onkeydown={handleKeys}
    ><span>{tab.label}</span></button>
  {/each}
</div>
