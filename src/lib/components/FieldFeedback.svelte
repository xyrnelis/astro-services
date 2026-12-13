<script lang="ts">
  let { id, error = '', hint = '' }: { id: string; error?: string; hint?: string } = $props();
</script>

{#if error || hint}
  <div class="field-feedback">
    {#if error}
      <span class="message error" {id}>{error}</span>
    {:else}
      <span class="message" {id}>{hint}</span>
    {/if}
  </div>
{/if}

<style>
  .field-feedback { margin-top: 4px; font: 14px/1.38 var(--font-technical); color: var(--text-muted); overflow-wrap: anywhere; }
  .error { color: var(--status-error); }
</style>
