<script lang="ts">
  let { id, error = '', hint = '', reserve }: { id: string; error?: string; hint?: string; reserve: string } = $props();
</script>

<div class="field-feedback">
  <span class="reserve" aria-hidden="true">{reserve}</span>
  {#if error}
    <span class="message error" {id}>{error}</span>
  {:else if hint}
    <span class="message" {id}>{hint}</span>
  {/if}
</div>

<style>
  .field-feedback { display: grid; margin-top: 4px; font: 400 13px/1.38 var(--font-technical); color: var(--text-muted); }
  .field-feedback > span { grid-area: 1 / 1; overflow-wrap: anywhere; }
  .reserve { visibility: hidden; }
  .error { color: var(--status-error); }
</style>
