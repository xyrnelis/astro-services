<script lang="ts">
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import SiteNavigation from '#lib/components/SiteNavigation.svelte';
  import WorkspaceGraphics from '#lib/components/WorkspaceGraphics.svelte';
  import { PLANET_LABELS } from '#lib/presentation/icons.js';
  import { publicAsset } from '#lib/presentation/asset-path.js';
  import BirthForm from './BirthForm.svelte';
  import PositionsView from './PositionsView.svelte';
  import ResultSettings from './ResultSettings.svelte';
  import ChannelResults from './ChannelResults.svelte';

  const session = getChartSession();
</script>

<SiteNavigation hasResults={Boolean(session.response)} />
<div class="workspace">
<WorkspaceGraphics />
<main id="channels" class="page-shell">
  <header class="page-header">
    <div class="heading-graphics" aria-hidden="true">
      <svg class="trajectory" viewBox="0 0 500 180"><path d="M10 150Q170 -30 470 80" fill="none" stroke="currentColor" /><circle cx="10" cy="150" r="4" fill="currentColor" /><circle cx="470" cy="80" r="4" fill="currentColor" /></svg>
      <span class="floating-symbol">{@html PLANET_LABELS.Mars}</span>
      <span class="floating-symbol">{@html PLANET_LABELS.Venus}</span>
      <span class="floating-symbol">{@html PLANET_LABELS.Saturn}</span>
    </div>
    <p class="eyebrow">Натальная карта</p>
    <h1>Каналы</h1>
  </header>
  <div class="top-layout">
    <BirthForm />
    <PositionsView />
  </div>
  <div id="status" class={`status ${session.statusKind}`} aria-live="polite" aria-busy={session.loading}>
    {#if session.loading}<span class="loader" aria-hidden="true"></span>{/if}
    <span>{session.status}</span>
  </div>
  <ResultSettings />
  <ChannelResults />
  <footer class="license-footer" aria-label="Информация о лицензиях">
    <a href="https://github.com/xyrnelis/astro-services" target="_blank" rel="noopener noreferrer">Исходный код (GNU AGPL v3)</a>
    <span aria-hidden="true"> · </span>
    <a href={publicAsset('NOTICE.html')}>Лицензии компонентов</a>
  </footer>
</main>
</div>
