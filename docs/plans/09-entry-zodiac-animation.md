# Entry Zodiac Renderer Implementation

Status: adapted to the supplied v7 reference; automated checks pass.

## Reference and scope

[GT-04](../specs/04-design-system-part-3.md#gt-04-entry-zodiac-reference)
owns the reference, preset and counts. The user approved using the supplied
implementation and its 188-star desktop total, superseding the initially
invented preset and the earlier 216-star interpretation.

The original [script](../specs/references/particles-v7/sky.js) and
[preview](../specs/references/particles-v7/index.html) are retained for comparison.
Only particles mode is activated in the application. Laboratory controls and
alternate modes are not exposed.

## Implementation

- `entry-zodiac-reference.js` adapts the reference geometry, drawing, glyph atlas,
  travelling waves, mesh, bridges and pointer rendering without replacing their
  arithmetic with a new model.
- `entry-zodiac-canvas.ts` supplies initialization, the frame loop, resize,
  fine-pointer gating, document visibility and disposal.
- `EntryZodiacAnimation.svelte` retains first-paint readiness and unmount cleanup.
- The original reference palette is fixed across application themes. The
  existing palette API remains compatible but does not recolor the reference.
- [Lifecycle integration](10-entry-animation-lifecycle.md) continues to own
  Entry visibility, reduced motion and the static-star handoff.

## Verification

- Compare adapted and original Canvas operations at 1440 × 900 and 390 × 844
  over multiple frames, including glyph geometry, stars, mesh and paint alpha.
- Check reference counts, initialization failure, disposal and obsolete startup.
- Check compiled application Entry/results/edit transitions and motion changes.
- Run focused tests, type checking, static build/assets and documentation checks.
- Actual browser appearance and performance remain for manual review.
