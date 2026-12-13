<script lang="ts">
  let { starsVisible = true }: { starsVisible?: boolean } = $props();

  function createStars() {
    let seed = 39149;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const glowIndexes = [new Set([2, 14, 28, 41]), new Set([4, 17, 26]), new Set([1, 6])];
    const stars = [];
    for (const [layer, count] of [120, 56, 14].entries()) {
      for (let index = 0; index < count; index++) {
        const glow = glowIndexes[layer].has(index);
        const size = .75 + layer * .42 + random() * (layer === 0 ? 1 : 1.4);
        stars.push({
          glow,
          mobileHidden: index % 3 === 2,
          size: (glow ? Math.max(size, 1.8) : size).toFixed(1),
          left: (random() * 100).toFixed(3),
          top: (random() * 100).toFixed(3),
          opacity: (glow ? .60 + random() * .25 : .21 + random() * .49).toFixed(2),
        });
      }
    }
    return stars;
  }

  const stars = createStars();
</script>

<div class="site-starfield" class:stars-hidden={!starsVisible} aria-hidden="true" inert>
  {#each stars as star}
    <i class="star" class:glow={star.glow} class:mobile-hidden={star.mobileHidden}
      style:left={`${star.left}%`} style:top={`${star.top}%`}
      style:width={`${star.size}px`} style:opacity={star.opacity}></i>
  {/each}
</div>

<style>
  .site-starfield {
    position: fixed; inset: 0; z-index: -1; overflow: hidden;
    pointer-events: none; background: var(--sky-background);
  }
  .star {
    position: absolute; display: block; aspect-ratio: 1;
    border-radius: 50%; background: var(--sky-star);
    transform: translate(-50%, -50%);
  }
  .glow { background: var(--sky-star-bright); }
  .stars-hidden .star { visibility: hidden; }
  .glow::after {
    content: ''; position: absolute; left: 50%; top: 50%;
    width: 12px; height: 12px; border-radius: 50%;
    transform: translate(-50%, -50%); background: var(--sky-star-glow);
  }
  @media (max-width: 600px) {
    .mobile-hidden { display: none; }
  }
</style>
