<script lang="ts">
  import { setContext, untrack } from 'svelte';
  import { CHART_SESSION_KEY, ChartSession } from '../../src/lib/application/chart-session.svelte.ts';
  import type { CalculationResponse } from '../../src/lib/application/contracts.ts';
  import ResultSettings from '../../src/lib/components/channels/ResultSettings.svelte';
  import { scoreChannels } from '../../src/lib/calculation/domain/score-channels.js';

  let { response }: { response: CalculationResponse } = $props();
  let scoreCalls = 0;
  const session = new ChartSession({ scoreChannels: (facts, profile) => { scoreCalls += 1; return scoreChannels(facts, profile); } });
  untrack(() => { session.complete(response); session.setChannelsActive(true); });
  setContext(CHART_SESSION_KEY, session);
  let open = $state(true);
  export function setOpen(value: boolean) { open = value; }
  export function snapshot() { return { session, scoreCalls, open }; }
</script>

<ResultSettings bind:open />
