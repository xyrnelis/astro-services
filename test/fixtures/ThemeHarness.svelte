<script lang="ts">
  import ChannelsApp from '../../src/lib/components/channels/ChannelsApp.svelte';
  let { showApp = false } = $props();
  import Layout from '../../src/routes/+layout.svelte';
  import Probe from './ThemeProbe.svelte';
  import type { ThemeId } from '#lib/presentation/theme.svelte.ts';

  let probe: Probe;
  export function setTheme(id: ThemeId) { probe.setTheme(id); }
  export function setShowApp(value: boolean) { showApp = value; }
  export function snapshot() { return probe.snapshot(); }
</script>

<Layout><Probe bind:this={probe} />{#if showApp}<ChannelsApp />{/if}</Layout>
