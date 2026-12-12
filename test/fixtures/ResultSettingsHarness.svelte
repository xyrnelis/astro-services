<script lang="ts">
  import { setContext } from 'svelte';
  import { CHART_SESSION_KEY, ChartSession } from '../../src/lib/application/chart-session.svelte.ts';
  import type { CalculationResponse } from '../../src/lib/application/contracts.ts';
  import ResultSettings from '../../src/lib/components/channels/ResultSettings.svelte';

  const session = new ChartSession();
  session.response = {} as CalculationResponse;
  setContext(CHART_SESSION_KEY, session);
</script>

<ResultSettings open />
