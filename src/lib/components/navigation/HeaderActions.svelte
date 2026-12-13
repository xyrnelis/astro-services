<script lang="ts">
  import { getThemeController } from '#lib/presentation/theme.svelte.ts';
  import { publicAsset } from '#lib/presentation/asset-path.js';
  const theme = getThemeController();
  const target = $derived(theme.selected === 'dark' ? 'light' : 'dark');
  const label = $derived(`Переключить на тему «${target === 'light' ? 'Редди' : 'Фиола'}»`);
  let open = $state(false);
  let availableWidth = $state(260);
  let news: HTMLDivElement;
  let trigger: HTMLButtonElement;
  const updates = [
    { date: '13.12.26', iso: '2026-12-13', entries: [
      { planet: 'venus', title: 'Дизайн', text: 'Новый дизайн с двумя темами — «Фиола» и «Редди».' },
      { planet: 'saturn', title: 'Архитектура', text: 'Обновлена архитектура приложения.' },
      { planet: 'uranus', title: 'Каналы', text: 'Данные каналов представлены на двух графиках: радаре и столбчатой диаграмме.' },
    ] },
  ];
  function updatePanelWidth() {
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    availableWidth = Math.max(0, viewportWidth - trigger.getBoundingClientRect().left - 14);
  }
  function toggle() {
    if (!open) updatePanelWidth();
    open = !open;
  }
  function close(restore = false) {
    open = false;
    if (restore) trigger?.focus();
  }
  function outside(event: MouseEvent) {
    if (open && event.target instanceof Node && !news?.contains(event.target)) close();
  }
</script>

<svelte:window onclick={outside} onresize={() => { if (open) updatePanelWidth(); }} onkeydown={(event) => {
  if (open && event.key === 'Escape') { event.preventDefault(); close(true); }
}} />

<div class="bp-nav-actions">
  <div class="bp-nav-news" bind:this={news}>
    <button class="bp-nav-cut bp-compact-cut bp-compact-control bp-pad-label bp-surface-soft bp-caption-button bp-nav-news-button" type="button" bind:this={trigger}
      aria-expanded={open} aria-controls="header-news" onclick={toggle}>
      <span class="cut-selection-outline" aria-hidden="true"></span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" /></svg>
      Что нового
    </button>
    <section class="bp-nav-digest bp-compact-cut selection-surface" id="header-news" aria-label="Что нового" hidden={!open} style:max-width={`${availableWidth}px`}>
      <span class="cut-selection-outline" aria-hidden="true"></span>
      {#each updates as group (group.iso)}
        <div class="bp-nav-update-group">
          <time datetime={group.iso}>{group.date}</time>
          {#each group.entries as entry (entry.planet)}
            <div class="bp-nav-update">
              <svg aria-hidden="true" viewBox="0 0 512 512"><use href={`${publicAsset('astro-icons/astro-icons.svg')}#planet-${entry.planet}`} /></svg>
              <p><span class="bp-nav-update-label">{entry.title}</span> {entry.text}</p>
            </div>
          {/each}
        </div>
      {/each}
    </section>
  </div>
  <button class="bp-nav-cut bp-compact-cut bp-compact-control bp-pad-icon-md bp-surface-target bp-nav-theme" type="button" aria-label={label} title={label} onclick={() => theme.setTheme(target)}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {#if target === 'light'}
        <path d="M12 2.5c1.2 4.7 3.8 7.3 8.5 8.5-4.7 1.2-7.3 3.8-8.5 8.5C10.8 14.8 8.2 12.2 3.5 11 8.2 9.8 10.8 7.2 12 2.5Z"/><circle cx="19" cy="19" r="1.5"/>
      {:else}
        <path d="M12 2 20 8v8l-8 6-8-6V8Z M12 2 9 8l3 14 3-14-3-6 M4 8h16"/>
      {/if}
    </svg>
  </button>
</div>
