<script lang="ts">
  import { onMount } from 'svelte';
  import { publicAsset } from '#lib/presentation/asset-path.js';
  import { mountZodiacSky } from './zodiac-sky.js';
  import './zodiac-sky.css';

  let host: HTMLDivElement;
  onMount(() => mountZodiacSky(host, publicAsset('astro-icons/astro-icons.svg')));
</script>

<div class="field" aria-hidden="true" inert bind:this={host}></div>

<style>
  .field { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
</style>
