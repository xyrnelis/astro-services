<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let { children, class: className = '', ...attributes }: HTMLButtonAttributes & { children?: Snippet } = $props();
</script>

<button type="button" {...attributes} class={`small-help-button ${className}`}>
  {#if children}{@render children()}{:else}i{/if}
</button>
