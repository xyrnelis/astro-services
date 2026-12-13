<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  let { checked = $bindable(false), class: className = '', ...attributes }: HTMLInputAttributes = $props();
</script>

<input {...attributes} type="checkbox" class={`small-checkbox ${className}`} bind:checked />
