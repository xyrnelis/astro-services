<script lang="ts">
  import { onMount } from 'svelte';
  import BrandWheel from './BrandWheel.svelte';
  import WorkspaceTabs from './navigation/WorkspaceTabs.svelte';
  import HeaderActions from './navigation/HeaderActions.svelte';

  type View = 'natal' | 'channels';
  let { active, hasResults, onSelect }: {
    active: View; hasResults: boolean; onSelect: (view: View) => void;
  } = $props();
  let header: HTMLElement;

  onMount(() => {
    const measure = () => document.documentElement.style.setProperty('--nav-height', `${header.offsetHeight}px`);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(header);
    return () => { observer?.disconnect(); document.documentElement.style.removeProperty('--nav-height'); };
  });
</script>

<header class="bp-nav-site-header" bind:this={header}>
  <button class="bp-nav-site-brand" type="button" aria-label="Astro Services: натальная карта" onclick={() => onSelect('natal')}>
    <BrandWheel />
    <span class="brand-wordmark">ASTRO<span>SERVICES</span></span>
  </button>
  <div class="bp-nav-nav-row">
    <div class="bp-nav-main-tabs"><WorkspaceTabs {active} {hasResults} {onSelect} /></div>
    <div class="bp-nav-tools"><HeaderActions /></div>
  </div>
</header>
