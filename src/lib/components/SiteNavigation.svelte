<script lang="ts">
  import BrandWheel from './BrandWheel.svelte';
  import WorkspaceTabs from './navigation/WorkspaceTabs.svelte';
  import HeaderActions from './navigation/HeaderActions.svelte';

  type View = 'natal' | 'channels';
  let { active, hasResults, onSelect }: {
    active: View; hasResults: boolean; onSelect: (view: View) => void;
  } = $props();
</script>

<header class="bp-nav-site-header">
  <button class="bp-nav-site-brand" type="button" aria-label="Astro Services: натальная карта" onclick={() => onSelect('natal')}>
    <BrandWheel />
    <span class="brand-wordmark">ASTRO<span>SERVICES</span></span>
  </button>
  <div class="bp-nav-nav-row">
    <div class="bp-nav-main-tabs"><WorkspaceTabs {active} {hasResults} {onSelect} /></div>
    <div class="bp-nav-tools"><HeaderActions /></div>
  </div>
</header>
