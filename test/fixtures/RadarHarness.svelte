<script lang="ts">
  import ConstellationChart from '../../src/lib/components/charts/ConstellationChart.svelte';
  let items = $state<{ id: string; label: string; value: number; iconCount: number }[]>([]);
  let resultKey = $state.raw({});
  let visible = $state(false);
  export function setValues(values: number[], replace = false) {
    items = values.map((value, index) => ({ id: `${index}`, label: `Channel ${index}`, value, iconCount: index === 0 ? 2 : 1 }));
    if (replace) resultKey = {};
  }
  export function setVisible(value: boolean) { visible = value; }
</script>

{#snippet icon(id: string)}<span>{id}</span>{/snippet}
<ConstellationChart {items} {resultKey} {visible} {icon} label="Channel scores" />
