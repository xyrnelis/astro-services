<script lang="ts">
  import ContentColumns from '../../src/lib/components/ContentColumns.svelte';
  let count = $state(3);
  export function setCount(next: number) { count = next; }
</script>

{#snippet content()}<p>Column content</p>{/snippet}
<ContentColumns columns={Array.from({ length: count }, (_, index) => ({ id: String(index), content, grow: index + 1 }))} />
