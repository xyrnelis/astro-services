<script lang="ts">
  import { untrack } from 'svelte';
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import SiteNavigation from '#lib/components/SiteNavigation.svelte';
  import { publicAsset } from '#lib/presentation/asset-path.js';
  import BirthForm from './BirthForm.svelte';
  import PositionsView from './PositionsView.svelte';
  import ResultSettings from './ResultSettings.svelte';
  import ChannelResults from './ChannelResults.svelte';
  import { getEntryBackground } from '#lib/presentation/entry-background.svelte.ts';

  const session = getChartSession();
  const background = getEntryBackground();
  type View = 'natal' | 'channels';
  let selected = $state<View>('natal');
  let settingsOpen = $state(false);
  let settingsToggle = $state<HTMLButtonElement>();
  let editingBirth = $state(false);
  const birth = $derived(session.response?.birthDetails);
  const birthSummary = $derived(birth ? [birth.date.split('-').reverse().join('.'), birth.time || 'Время неизвестно', birth.cityLabel].filter(Boolean).join(' · ') : '');
  $effect(() => { settingsOpen = false; if (session.response) editingBirth = false; });
  const hasResults = $derived(Boolean(session.response));
  const active = $derived(hasResults ? selected : 'natal');
  const entryVisible = $derived(active === 'natal' && (!hasResults || editingBirth));
  $effect(() => { if (!hasResults && selected !== 'natal') selected = 'natal'; });
  $effect(() => {
    const channelsActive = Boolean(session.response) && active === 'channels';
    untrack(() => session.setChannelsActive(channelsActive));
  });
  $effect(() => () => session.setChannelsActive(false));
  $effect(() => {
    background.setVisible(entryVisible);
    return () => background.setVisible(false);
  });

  function selectView(view: View) {
    if ((view === 'channels' && !hasResults) || active === view) return;
    selected = view;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
</script>

<SiteNavigation {active} {hasResults} onSelect={selectView} />
<div class="workspace">
<main class="page-shell">
<div class="page-content">
  <div id="panel-natal" role="tabpanel" aria-labelledby="tab-natal" hidden={active !== 'natal'} tabindex="0">
    <div class="entry-hero card--stellar" hidden={!entryVisible}>
      <header class="entry-intro">
        <h2 class="heading-2 entry-heading">Натальная карта</h2>
      </header>
      <BirthForm />
    </div>
    <div id="status" class={`status ${session.statusKind}`} class:idle={session.loading || !session.status} aria-live="polite">
      {#if !session.loading && session.status}<span>{session.status}</span>{/if}
    </div>
    {#if hasResults && !editingBirth}
      <div class="birth-summary-row">
        <button class="birth-summary-button" type="button" onclick={() => editingBirth = true}>{birthSummary}</button>
      </div>
      <h1 class="heading-1" hidden>Натальная карта</h1>
      <PositionsView />
    {/if}
  </div>
  <div id="panel-channels" role="tabpanel" aria-labelledby="tab-channels" hidden={active !== 'channels'} tabindex="0">
    <header class="page-header channels-header">
      <button type="button" class="channels-settings-toggle" aria-expanded={settingsOpen} aria-controls="result-settings"
        bind:this={settingsToggle}
        onclick={() => settingsOpen = !settingsOpen}><span aria-hidden="true">{settingsOpen ? '▾' : '▸'}</span> Настройки расчёта</button>
    </header>
    <ResultSettings bind:open={settingsOpen} onClose={() => settingsToggle?.focus()} />
    <ChannelResults visible={active === 'channels'} />
  </div>
  <footer class="license-footer" aria-label="Информация о лицензиях">
    <a href="https://github.com/xyrnelis/astro-services" target="_blank" rel="noopener noreferrer">Исходный код (GNU AGPL v3)</a>
    <span aria-hidden="true"> · </span>
    <a href={publicAsset('NOTICE.html')}>Лицензии компонентов</a>
  </footer>
</div>
</main>
</div>

<style>
  .workspace { display: flex; flex: 1; }
  .page-shell { display: flex; flex: 1; flex-direction: column; min-width: 0; }
  [role='tabpanel'][hidden] { display: none; }
  .license-footer { margin-top: auto; }
  [role='tabpanel'] { padding-bottom: var(--tab-padding-bottom); }
  .entry-hero {
    min-width: 0;
    display: grid; justify-items: center; align-content: start;
    width: min(100%, var(--entry-card-width)); margin-inline: auto;
    background: radial-gradient(ellipse at 50% 34%, color-mix(in srgb, var(--surface) 92%, transparent), color-mix(in srgb, var(--background) 32%, transparent));
  }
  .entry-intro { text-align: center; }
  .entry-hero[hidden] { display: none; }
  .birth-summary-row { display: flex; margin-bottom: var(--section-gap); }
  .birth-summary-button { max-width: 100%; overflow-wrap: anywhere; border: 0; padding: 0; background: transparent; color: var(--text-muted); font: inherit; text-align: left; }
</style>
