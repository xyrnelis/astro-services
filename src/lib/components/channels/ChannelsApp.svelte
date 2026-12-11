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
    <div class="entry-hero card--entry-frame">
      <header class="entry-intro">
        <h1>Построить натальную карту</h1>
        <p>Одна карта для всех расчётов</p>
      </header>
      <BirthForm />
    </div>
    <div id="status" class={`status ${session.statusKind}`} aria-live="polite" aria-busy={session.loading}>
      {#if session.loading}<span class="loader" aria-hidden="true"></span>{/if}
      <span>{session.status}</span>
    </div>
    <PositionsView />
  </div>
  <div id="panel-channels" role="tabpanel" aria-labelledby="tab-channels" hidden={active !== 'channels'} tabindex="0">
    <header class="page-header"><h1>Каналы</h1></header>
    <ResultSettings />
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
    display: grid; justify-items: center; align-content: center; gap: 14px;
    width: min(100%, var(--entry-card-width)); min-height: 580px; margin-inline: auto; padding: 28px 22px;
    background: radial-gradient(ellipse at 50% 34%, color-mix(in srgb, var(--surface) 92%, transparent), color-mix(in srgb, var(--background) 32%, transparent));
  }
  .entry-hero::before {
    content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    color: color-mix(in srgb, var(--accent-primary) 24%, transparent);
    background: linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px);
    background-size: 39px 39px; opacity: .4;
    mask-image: radial-gradient(ellipse at center, #000 36%, transparent 98%);
  }
  .entry-intro { text-align: center; }
  .entry-intro h1 { font-size: clamp(26px, 4vw, 39px); line-height: 1.15; }
  .entry-intro p { margin: 6px 0 0; color: var(--text-muted); font-family: var(--font-technical); }
  @media(max-width: 600px) {
    .entry-hero { min-height: auto; gap: 12px; padding: 22px 10px; }
  }
</style>
