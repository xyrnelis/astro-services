<script lang="ts">
  import { setContext, tick, onDestroy } from 'svelte';
  import { CHART_SESSION_KEY, ChartSession } from '#lib/application/chart-session.svelte.ts';
  import { scoreChannels } from '#lib/calculation/domain/score-channels.js';
  import { channelSettingGroups, channelSettingValue } from '#lib/presentation/option-settings.ts';
  import ChannelResults from '#lib/components/channels/ChannelResults.svelte';
  import ResultSettings from '#lib/components/channels/ResultSettings.svelte';
  import { BENCHMARK_PROTOCOL, benchmarkProfiles, benchmarkResponse, collectSamples, afterPaintOpportunity } from './protocol.js';

  let { dataset, bundleUrl = null }: { dataset: { version: number; sourceRevision: string; cases: any[] }; bundleUrl?: string | null } = $props();
  type Timing = { scoringMs: number; scoreEnd: number; calls: number };
  let measurement: Timing | null = null;
  const session = new ChartSession({ scoreChannels: (facts, profile) => {
    const start = performance.now();
    const result = scoreChannels(facts, profile);
    const end = performance.now();
    if (measurement) { measurement.calls += 1; measurement.scoringMs = end - start; measurement.scoreEnd = end; }
    return result;
  } });
  setContext(CHART_SESSION_KEY, session);
  const profiles = benchmarkProfiles();
  let surface: HTMLDivElement;
  let open = $state(false);
  let running = $state(false);
  let status = $state('Ready. Run once normally, then repeat with 4× CPU throttling.');
  let hardware = $state('');
  let browserVersion = $state('');
  let environment = $state('normal');
  let throttleConfirmed = $state(false);
  let report = $state.raw<any>(null);
  let cancelled = false;
  let interrupted = false;
  let resized = false;
  onDestroy(() => { cancelled = true; session.setChannelsActive(false); });

  function button(text: string) {
    const node = [...surface.querySelectorAll<HTMLButtonElement>('#result-settings button')].find((node) => node.textContent === text);
    if (!node) throw new Error(`Missing settings button: ${text}`);
    return node;
  }

  function checkRun(viewport: string) {
    if (cancelled) throw new Error('Cancelled; no complete report produced.');
    if (interrupted || document.visibilityState !== 'visible') throw new Error('The tab was hidden; discard this run.');
    if (resized || viewport !== `${innerWidth}:${innerHeight}:${devicePixelRatio}`) throw new Error('Viewport or zoom changed; discard this run.');
  }

  async function sample(target: typeof profiles[number], viewport: string) {
    checkRun(viewport);
    // Prepare a different saved profile outside the timed interval, then use
    // real editor controls to save the exact target. No no-op saves are timed.
    const before = profiles.find(({ id }) => id === (target.id === 'supplements-off' ? 'school' : 'supplements-off'))!;
    session.saveChannelProfile(before.profile);
    await tick();
    open = true;
    await tick();
    button('Восстановить школьные настройки').click();
    await tick();
    for (const group of channelSettingGroups) {
      for (const field of group.fields) {
        const key = field.path.split('.').at(-1);
        const id = key === 'enabled' ? `${group.id}-toggle` : `${group.id}-${key}-${field.kind === 'orb' ? 'input' : 'toggle'}`;
        const node = surface.querySelector<HTMLInputElement>(`#${id}`);
        if (!node) throw new Error(`Missing editor field: ${field.path}`);
        const value = channelSettingValue(target.profile, field.path);
        if (field.kind === 'orb' ? Number(node.value) === value : node.checked === value) continue;
        if (node.disabled) throw new Error(`Cannot prepare disabled field: ${field.path}`);
        if (field.kind === 'orb') { node.value = String(value); node.dispatchEvent(new Event('input', { bubbles: true })); }
        else node.click();
        await tick();
      }
    }
    await document.fonts.ready;
    await afterPaintOpportunity();
    checkRun(viewport);
    const timing: Timing = { scoringMs: 0, scoreEnd: 0, calls: 0 };
    const save = button('Сохранить');
    measurement = timing;
    const start = performance.now();
    try {
      save.click();
      await tick();
      // Include synchronous layout for the real selected panel. This interval
      // also includes settings closure; it is not isolated paint/raster time.
      surface.querySelector('#results')?.getBoundingClientRect();
      const committed = performance.now();
      measurement = null;
      await afterPaintOpportunity();
      const visible = performance.now();
      checkRun(viewport);
      if (timing.calls !== 1 || open || !session.selectedChannelResult) throw new Error('Save did not publish exactly one selected result.');
      if (JSON.stringify(session.savedChannelProfile) !== JSON.stringify(target.profile)) throw new Error('Saved profile differs from the benchmark target.');
      const values = [...surface.querySelectorAll('.channel-composition .row-label .chart-value')].map((node) => Number(node.textContent?.replace(/\D/g, '')));
      if (JSON.stringify(values) !== JSON.stringify(session.selectedChannelResult.rowTotals.map(({ total }) => total))) {
        throw new Error('Chart DOM does not match the selected result.');
      }
      return { scoringMs: timing.scoringMs, renderCommitMs: committed - timing.scoreEnd, saveToVisibleMs: visible - start };
    } finally { measurement = null; }
  }

  // Counts may be reduced by the compiled smoke test; the visible Run control
  // always uses the accepted protocol. Reduced runs are explicitly labelled.
  export async function run(counts = BENCHMARK_PROTOCOL) {
    if (running) throw new Error('A benchmark is already running.');
    if (!hardware.trim() || !browserVersion.trim()) throw new Error('Record hardware and exact Chrome version first.');
    if (environment === 'cpu-4x' && !throttleConfirmed) throw new Error('Apply 4× CPU throttling in Chrome DevTools and confirm it first.');
    report = null; running = true; cancelled = false; interrupted = false; resized = false;
    const started = new Date().toISOString();
    const viewport = `${innerWidth}:${innerHeight}:${devicePixelRatio}`;
    const hidden = () => { if (document.visibilityState !== 'visible') interrupted = true; };
    document.addEventListener('visibilitychange', hidden);
    const results = [];
    try {
      checkRun(viewport);
      await document.fonts.ready;
      window.scrollTo(0, 0);
      for (const fixture of dataset.cases) {
        session.setChannelsActive(false);
        session.complete(benchmarkResponse(fixture));
        session.setChannelsActive(true);
        await tick();
        for (const target of profiles) {
          status = `${fixture.id} / ${target.id}`;
          await tick();
          const result = await collectSamples(() => sample(target, viewport), counts);
          results.push({ fixture: fixture.id, profile: target.id, settings: target.profile, ...result,
            targetsMet: { scoring: result.timings.scoringMs.p95 <= 10, visible: result.timings.saveToVisibleMs.p95 <= 100 } });
        }
      }
      report = {
        status: 'unreviewed', started, completed: new Date().toISOString(), bundleUrl,
        protocol: { ...BENCHMARK_PROTOCOL, warmup: counts.warmup, samples: counts.samples },
        acceptedSampleCounts: counts.warmup === BENCHMARK_PROTOCOL.warmup && counts.samples === BENCHMARK_PROTOCOL.samples,
        dataset: { version: dataset.version, sourceRevision: dataset.sourceRevision },
        environment: { hardware: hardware.trim(), browserVersion: browserVersion.trim(), userAgent: navigator.userAgent,
          declaredCpuThrottlingRate: environment === 'cpu-4x' ? 4 : 1, throttlingVerified: false,
          viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
          reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches },
        scope: 'Real editor and both charts; no expanded detail. Synthetic chart inputs; no astronomy or gateway calls.',
        timingDefinitions: {
          scoringMs: 'Synchronous scoreChannels call only.',
          renderCommitMs: 'Scorer return to Svelte DOM commit and synchronous layout; includes editor closure, excludes paint.',
          saveToVisibleMs: 'Save click to two requestAnimationFrame callbacks after commit; paint opportunity estimate, not pixel instrumentation.',
        },
        percentile: 'Nearest rank: sorted[ceil(0.95 * N) - 1]. Warm-up samples excluded.',
        limitations: 'CPU throttling is manually declared simulation, not physical weaker-device evidence. CSS decoration is disabled. Browser/environment and results require review.',
        results,
      };
      status = 'Complete. Download and review this report; repeat in the other environment.';
      return report;
    } catch (error) {
      status = error instanceof Error ? error.message : 'Benchmark failed.';
      throw error;
    } finally { document.removeEventListener('visibilitychange', hidden); running = false; open = false; }
  }

  function download() {
    if (!report) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = `channel-benchmark-${environment}-${report.started.replace(/[:.]/g, '-')}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
</script>

<svelte:window onresize={() => { if (running) resized = true; }} />
<main class="benchmark-page">
  <section class="benchmark-controls card--stellar" hidden={running}>
    <h1>Local channel benchmark</h1>
    <p>Three synthetic charts × three profiles. Each case uses 10 warm-up and 100 measured saves. Keep this tab visible and keep viewport/zoom fixed.</p>
    <p>Record exact hardware and Chrome version. Close DevTools after selecting throttling; use the same viewport for both runs. No report is sent or saved automatically.</p>
    <label>MacBook Air model, chip and memory <input id="benchmark-hardware" bind:value={hardware} disabled={running} /></label>
    <label>Exact Chrome version <input id="benchmark-browser" bind:value={browserVersion} disabled={running} /></label>
    <label>Environment <select bind:value={environment} disabled={running} onchange={() => { throttleConfirmed = false; report = null; }}>
      <option value="normal">Normal — no CPU throttling</option><option value="cpu-4x">Simulated slower device — 4× CPU throttling</option>
    </select></label>
    {#if environment === 'cpu-4x'}<label><input type="checkbox" bind:checked={throttleConfirmed} disabled={running} /> I applied 4× CPU throttling in Chrome DevTools.</label>{/if}
    <div class="benchmark-actions">
      <button type="button" class="primary-button" disabled={running || !hardware.trim() || !browserVersion.trim() || environment === 'cpu-4x' && !throttleConfirmed}
        onclick={() => { void run().catch(() => {}); }}>Run accepted protocol</button>
      <button type="button" class="secondary-button" disabled={!report || running} onclick={download}>Download JSON</button>
    </div>
    <p role="status">{status}</p>
    {#if report}
      <p>Unreviewed results. Times in ms; p95 scoring / DOM-layout update / Save-to-paint-opportunity estimate:</p>
      <ul>{#each report.results as result}<li>{result.fixture} / {result.profile}: {result.timings.scoringMs.p95.toFixed(2)} / {result.timings.renderCommitMs.p95.toFixed(2)} / {result.timings.saveToVisibleMs.p95.toFixed(2)}</li>{/each}</ul>
    {/if}
  </section>
  {#if running}<div class="benchmark-progress" role="status">{status} <button type="button" class="secondary-button" onclick={() => { cancelled = true; }}>Cancel</button></div>{/if}
  <div class="benchmark-surface" bind:this={surface}>
    <ResultSettings bind:open />
    <ChannelResults />
  </div>
</main>

<style>
  .benchmark-page { width: min(1400px, 100%); margin-inline: auto; padding: 20px; }
  .benchmark-controls { padding: 16px; margin-bottom: 16px; }
  .benchmark-controls[hidden] { display: none; }
  .benchmark-progress { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .benchmark-controls label { display: block; margin-block: 10px; }
  .benchmark-controls input:not([type='checkbox']), .benchmark-controls select { display: block; width: min(100%, 500px); }
  .benchmark-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .benchmark-surface :global(*) { animation: none !important; transition: none !important; }
</style>
