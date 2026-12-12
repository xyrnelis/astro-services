<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import SiteNavigation from '#lib/components/SiteNavigation.svelte';
  import { publicAsset } from '#lib/presentation/asset-path.js';
  import BirthForm from './BirthForm.svelte';
  import PositionsView from './PositionsView.svelte';
  import ResultSettings from './ResultSettings.svelte';
  import ChannelResults from './ChannelResults.svelte';

  const session = getChartSession();
  type View = 'natal' | 'channels';
  let selected = $state<View>('natal');
  let settingsOpen = $state(false);
  const hasResults = $derived(Boolean(session.response));
  const active = $derived(hasResults ? selected : 'natal');
  $effect(() => { if (!hasResults && selected !== 'natal') selected = 'natal'; });

  function selectView(view: View) {
    if ((view === 'channels' && !hasResults) || active === view) return;
    selected = view;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
</script>

<SiteNavigation {active} {hasResults} onSelect={selectView} />
<div class="workspace">
<main class="page-shell">
  <div id="panel-natal" role="tabpanel" aria-labelledby="tab-natal" hidden={active !== 'natal'} tabindex="0">
    <div class="entry-hero card--stellar">
      <header class="entry-intro">
        <h3 class="type-heading-3">Натальная карта</h3>
      </header>
      <BirthForm />
    </div>
    <div id="status" class={`status ${session.statusKind}`} class:idle={!session.status && !session.loading} aria-live="polite" aria-busy={session.loading}>
      {#if session.loading}<span class="loader" aria-hidden="true"></span>{/if}
      {#if session.status}<span>{session.status}</span>{/if}
    </div>
    <PositionsView />
  </div>
  <div id="panel-channels" role="tabpanel" aria-labelledby="tab-channels" hidden={active !== 'channels'} tabindex="0">
    <header class="page-header channels-header">
      <button type="button" class="channels-settings-toggle" aria-expanded={settingsOpen} aria-controls="result-settings"
        onclick={() => settingsOpen = !settingsOpen}><span aria-hidden="true">{settingsOpen ? '▾' : '▸'}</span> Настройки расчёта</button>
    </header>
    <ResultSettings open={settingsOpen} />
    <ChannelResults />
  </div>
  <footer class="license-footer" aria-label="Информация о лицензиях">
    <a href="https://github.com/xyrnelis/astro-services" target="_blank" rel="noopener noreferrer">Исходный код (GNU AGPL v3)</a>
    <span aria-hidden="true"> · </span>
    <a href={publicAsset('NOTICE.html')}>Лицензии компонентов</a>
  </footer>
</main>
</div>

<style>
  .workspace { display: flex; flex: 1; }
  .page-shell { display: flex; flex: 1; flex-direction: column; min-width: 0; }
  [role='tabpanel'][hidden] { display: none; }
  .license-footer { margin-top: auto; }
  [role='tabpanel'] { padding-bottom: 24px; }
  .entry-hero {
    min-width: 0;
    display: grid; justify-items: center; align-content: start;
    width: min(100%, var(--entry-card-width)); margin-inline: auto;
    background: radial-gradient(ellipse at 50% 34%, color-mix(in srgb, var(--surface) 92%, transparent), color-mix(in srgb, var(--background) 32%, transparent));
  }
  .entry-intro { text-align: center; }
</style>
