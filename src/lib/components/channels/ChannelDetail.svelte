<script lang="ts">
  import { renderChannelBody, selectResultView } from '#lib/presentation/render.js';

  let { channel, view, includeReceptions, includeBoundaries }: {
    channel: { id: string; label: string };
    view: ReturnType<typeof selectResultView>;
    includeReceptions: boolean;
    includeBoundaries: boolean;
  } = $props();
  let open = $state(false);
  const html = $derived(open ? renderChannelBody(
    channel, view.selected, view.positions, view.pairs, includeReceptions, includeBoundaries,
  ) : '');
</script>

<details class="channel-row" data-channel={channel.id} bind:open>
  <summary>{channel.label}</summary>
  <div class="channel-body">{@html html}</div>
</details>
