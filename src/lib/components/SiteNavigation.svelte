<script lang="ts">
  import { onMount } from 'svelte';
  import { getThemeController } from '#lib/presentation/theme.svelte.ts';
  import BrandWheel from './BrandWheel.svelte';

  let { hasResults = false }: { hasResults?: boolean } = $props();
  const theme = getThemeController();
  let active = $state('channels');
  let header: HTMLElement;
  const links = [
    ['channels', 'Каналы'], ['positions', 'Положения'], ['result-settings', 'Настройки'],
    ['matrix', 'Матрица'], ['calculation', 'Расчёт'],
  ];
  $effect(() => { if (!hasResults && active !== 'channels') active = 'channels'; });
  onMount(() => {
    const measure = () => {
      const height = header.getBoundingClientRect().height;
      if (height) document.documentElement.style.setProperty('--nav-height', `${height}px`);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => { observer.disconnect(); document.documentElement.style.removeProperty('--nav-height'); };
  });
</script>

<header class="site-header" bind:this={header}>
  <div class="navigation-ornament" aria-hidden="true"><BrandWheel /></div>
  <a class="site-brand" href="#channels" aria-label="Astro Services" onclick={() => active = 'channels'}>
    <BrandWheel />
    <span class="brand-wordmark">ASTRO<span>SERVICES</span></span>
  </a>
  <nav aria-label="Разделы калькулятора">
    {#each links as [id, label]}
      {@const unavailable = id !== 'channels' && !hasResults}
      <a href={unavailable ? undefined : `#${id}`} aria-disabled={unavailable || undefined}
        tabindex={unavailable ? -1 : undefined} aria-current={active === id ? 'location' : undefined}
        onclick={(event) => { if (unavailable) event.preventDefault(); else active = id; }}>{label}</a>
    {/each}
  </nav>
  <button class="theme-switch" type="button" role="switch" aria-label="Тема: Фиола или Редди"
    aria-checked={theme.selected === 'light'}
    onclick={() => theme.setTheme(theme.selected === 'dark' ? 'light' : 'dark')}>
    <svg class="theme-icon" viewBox="0 0 24 24" aria-hidden="true">
      {#if theme.selected === 'dark'}
        <path d="M12 2.5c1.2 4.7 3.8 7.3 8.5 8.5-4.7 1.2-7.3 3.8-8.5 8.5C10.8 14.8 8.2 12.2 3.5 11 8.2 9.8 10.8 7.2 12 2.5Z" />
        <circle cx="19" cy="19" r="1.5" />
      {:else}
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M19.07 4.93l-2.12 2.12M7.05 16.95l-2.12 2.12" />
      {/if}
    </svg>
    <span>{theme.selected === 'dark' ? 'Фиола' : 'Редди'}</span>
  </button>
</header>
