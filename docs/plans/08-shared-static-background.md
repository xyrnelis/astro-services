# Shared Static Background Implementation Plan

Status: implemented; automated checks pass; manual visual verification pending.

## Scope and owners

Implement the first feature in [the backlog](../../BACKLOG.md#features), following
its priority order. The user approved this task and its reconciliation on 2026-12-13.
The [design system](../specs/04-design-system.md) owns presentation requirements;
[part 3](../specs/04-design-system-part-3.md) owns graphics and motion.

The intended result is one persistent, full-viewport static background behind
every screen, outside the form card. Preserve the existing UI, layout, theme
controls, calculation behavior and application state.

## Verified baseline before replacement

- `src/routes/+layout.svelte` mounts `SiteStarfield` once inside an isolated
  app frame. It already provides a shared background boundary across screens.
- `src/lib/components/SiteStarfield.svelte` creates its scene through `onMount`.
  The initial server output therefore contains a host without stars.
- `zodiac-sky.js` generates four planes containing 190 stars and 40 zodiac
  glyphs. It loads the local SVG sprite, tracks pointers and media preferences,
  schedules animation frames, and removes its listeners during disposal.
- `zodiac-sky.css` supplies drift and twinkle animations. Reduced motion stops
  movement but retains glyphs. The shared page color comes from `src/styles.css`;
  the requested background gradient is absent.
- `ChannelsApp.svelte` replaces Entry with results without changing the route.
  Its local editing state controls whether the birth form is visible.

## Approved specification reconciliation

The backlog explicitly requires reconciliation with the motion specification.
The following changes were approved with this implementation task:

- Part 3 UC-05, AS-16, FR-18 and GT-02 previously required pointer parallax and
  layered star/planet graphics. Define the shared backdrop as static stars
  without glyphs, lines, twinkle or pointer effects. Entry motion will require
  the separately approved backlog features 2 and 3.
- Part 3 FR-20 and MT-01 retain the general reduced-motion policy. Explicitly
  identify this shared scene as Entry's static reduced-motion fallback.
  Existing control, navigation and brand motion remain outside this task.
- Part 1 FR-01/FR-25 and part 3's purpose require semantic graphic colors and
  theme updates. Add a dedicated shared backdrop role for the backlog's exact
  gradient, common to both current themes. Preserve all existing theme roles
  and controls; do not override the general page color to achieve this effect.
- Update the affected acceptance wording in its existing specification owner.
  Avoid copying the future Canvas parameters into this plan or implementing
  them during reconciliation.

The requirements now belong to the existing design specification sections above;
this plan records the approved scope and implementation approach.

## Implementation

1. Apply the approved specification reconciliation in its owning sections.
2. Keep `SiteStarfield` at the root layout boundary. Render deterministic static
   star markup during SSR and hydration, using a small local seeded generator.
   Keep the existing star density and responsive treatment as the starting
   point; the reference counts for the future Entry renderer are out of scope.
3. Give this fixed decorative layer the exact gradient from backlog feature 1,
   through the shared palette owner in `src/styles.css`. Keep it behind content,
   clipped to the viewport, inaccessible to assistive technology and unable to
   intercept pointer events. Render the gradient before JavaScript executes.
4. Remove the component's mount-time renderer and sprite dependency. Remove
   `zodiac-sky.js` and `zodiac-sky.css` after confirming they have no remaining
   consumers; put the small static scene styles with `SiteStarfield`.
5. Keep scene geometry and element identity stable through theme changes,
   calculation, tab switches and editing. No frame loop, pointer listeners or
   media-query subscription is needed for an always-static scene.
6. Update the existing background ownership statements in
   [architecture](../../ARCHITECTURE.md) and the
   [design implementation plan](07-design-system-implementation.md).
   Preserve unrelated backlog edits; record completion only after verification.

## Verification

- Extend `test/app-svelte.test.js`, which already compiles and hydrates the root
  layout. Verify identical deterministic SSR output and hydration without
  warnings, with a populated decorative scene before mounting.
- Verify that the same backdrop survives Entry, calculated results, Channels,
  Settings and Edit, and that theme switching preserves form/result state.
  Assert no background glyphs or background sprite request. Adjust the existing
  sprite-request assertion only where it depended on the removed renderer.
- Run `node --test --test-reporter=dot test/app-svelte.test.js`,
  `npm run check`, `npm run build:static`, and `git diff --check`.
  Run the existing static-output verifier using its documented subpath setup
  if asset paths change. The full domain test suite is unnecessary here.
- Manual browser review: inspect desktop and mobile, both theme choices,
  reduced motion and initial load with delayed JavaScript. Follow Entry →
  calculate → Channels → Settings → Edit; confirm full coverage, fixed stars,
  usable controls and no gradient flash. Automated DOM checks cannot establish
  painted continuity or visual contrast.

## Exclusions, risks and approval gate

Canvas, connection links, pointer attraction, Entry visibility wiring, animation
counts and lifecycle tests belong to backlog features 2 and 3. No new dependency,
settings panel, calculation change or broad styling refactor is proposed.

This initial task left Entry static. Subsequent animation and lifecycle work
belong to the linked follow-up plans below. Check stacking and contrast against
opaque panels and both theme accents.

`BACKLOG.md` already has uncommitted changes; preserve them. Browser automation
is not authorized for this task, so visual checks remain manual unless the user
explicitly approves a specific browser resource and purpose.

Approved follow-ups: [renderer](09-entry-zodiac-animation.md) and
[lifecycle integration](10-entry-animation-lifecycle.md).

## Executed verification

- Compiled Svelte integration: all tests pass, including deterministic SSR,
  hydration, pointer inactivity and scene identity across themes and screens.
- `npm run check`: zero errors and warnings.
- `npm run build:static`: passes for the root deployment.
- `node scripts/verify-static-build.mjs`: 23 static assets and license verified;
  the prerendered page also contains the backdrop and 190 stars.
- Real-browser appearance and painted continuity have not been verified.
