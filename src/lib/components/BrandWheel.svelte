<script lang="ts">
  // Geometry from the approved Zodiac Mechanics reference; decorative only.
  const point = (radius: number, degrees: number) => {
    const angle = degrees * Math.PI / 180;
    return `${60 + Math.cos(angle) * radius} ${60 + Math.sin(angle) * radius}`;
  };
</script>

<svg class="brand-wheel" viewBox="0 0 120 120" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width=".7">
    <circle cx="60" cy="60" r="55" /><circle cx="60" cy="60" r="41" /><circle cx="60" cy="60" r="30.25" />
    {#each Array(72) as _, i}
      <path d={`M${point(i % 6 === 0 ? 47 : 51, i * 5)}L${point(55, i * 5)}`} />
    {/each}
    {#each Array(12) as _, i}
      <path d={`M${point(41, i * 30)}L${point(30.25, i * 30)}`} />
    {/each}
  </g>
  <g class="brand-motif" fill="none" stroke="currentColor">
    <circle cx="60" cy="60" r="24" />
    <path d="M60 28L69 51L92 60L69 69L60 92L51 69L28 60L51 51Z" />
    <circle cx="60" cy="28" r="4" fill="currentColor" />
  </g>
</svg>
