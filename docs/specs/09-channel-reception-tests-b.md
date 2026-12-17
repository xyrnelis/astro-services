# Feature-09: Reception Acceptance Fixtures (part 9)

Status: Domain acceptance fixtures; Stage 2 verification is recorded in Plan 11. Verification follow-up is closed under [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff), including its manual-review waiver. See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-2-delivery).

## Use Case & Testing

These cases verify UC-04 in [reception scoring](09-channel-receptions.md). Use the explicit test-only compatibility profile defined in [acceptance tests](09-channel-tests.md); enable reception mode and disable both boundary dimensions. All step 1–6 reception gates are enabled, steps 7 and 8 both follow option 1, same-channel house/sign/conjunction gates follow options 2/3/4. The old four-bit notation in fixtures is local test input, not a runtime key. Assign stable noninterfering positions to the other objects. Assert full pair-scoped event multisets and totals; fixtures B that specify only a subset assert that subset.

#### TC-05: Identical house after same-channel reception

**Covers:** BR-20/22/23/26; AS-16.


**Given:** Mars in Aries, house 7 ↔ Pluto in Scorpio, house 7; option 1 on, option 2 on, options 3–4 off.
**When:** Exchange Mars and Pluto, producing Mars in Scorpio, house 7 and Pluto in Aries, house 7.
**Then:** The complete house-related reception event multiset is:

Mars channel:

```text
Step 2 (P1 in house): Venus +1 [Mars]
Step 4 (P2 in house): Venus +1 [Pluto]
```

Venus channel:

```text
Step 7 (planets in channel houses): Mars +1 [Mars]
Step 7 (planets in channel houses): Mars +1 [Pluto]
```

**Expected:** +4 house events; turning option 1 off gives +2, and turning option 2 off gives +0 (house events only).

#### TC-06: Different houses in one channel

**Covers:** BR-20/22/23/26; AS-16.


**Given:** Mars in Aries, house 4 ↔ Pluto in Scorpio, house 5; option 1 on, option 2 on, options 3–4 off.
**When:** Exchange Mars and Pluto, producing Mars in Scorpio, house 5 and Pluto in Aries, house 4.
**Then:** The complete house-related reception event multiset is:

Mars channel:

```text
Step 2 (P1 in house): Luminaries +1 [Mars]
Step 4 (P2 in house): Luminaries +1 [Pluto]
```

Luminaries channel:

```text
Step 7 (planets in channel houses): Mars +1 [Mars]
Step 7 (planets in channel houses): Mars +1 [Pluto]
```

**Expected:** +4 house events; turning option 1 off gives +2, and turning option 2 off gives +0 (house events only).

#### TC-07: Different signs in one channel

**Covers:** BR-20/22/23/26; AS-16.


**Given:** Mars in Aries, house 7 ↔ Pluto in Scorpio, house 7; options 1 and 3 on, options 2 and 4 off.
**When:** Exchange Mars and Pluto, producing Mars in Scorpio, house 7 and Pluto in Aries, house 7.
**Then:** The complete sign-related reception event multiset is:

Mars channel:

```text
Step 1 (P1 in sign): Mars +1 [Mars]
Step 3 (P2 in sign): Mars +1 [Pluto]
Step 8 (planets in channel signs): Mars +1 [Mars]
Step 8 (planets in channel signs): Mars +1 [Pluto]
```

**Expected:** +4 sign events; option 1 off gives +2, and option 3 off gives +0 (sign events only).

#### TC-08: New conjunctions after same-channel sign exchange

**Covers:** BR-20/21/23; AS-16; settings BR-09.


**Given:** Pluto in Aries, house 7 with Jupiter in Aries, house 7 ↔ Mars in Scorpio, house 7 with Venus in Scorpio, house 7; options 1, 3, and 4 on, option 2 off.
**When:** Exchange Pluto and Mars: Pluto joins Venus in Scorpio, Mars joins Jupiter in Aries, and houses remain unchanged.
**Then:** The complete reception event multiset is:

Mars channel:

```text
Step 1 (P1 in sign): Mars +1 [Mars]
Step 3 (P2 in sign): Mars +1 [Pluto]
Step 5 (conjunction with P1): Jupiter +1 [Mars; Jupiter]
Step 6 (conjunction with P2): Venus +1 [Pluto; Venus]
Step 8 (planets in channel signs): Mars +1 [Mars]
Step 8 (planets in channel signs): Mars +1 [Pluto]
```

Venus channel:

```text
Step 5 (conjunction with P1): Mars +1 [Venus; Pluto]
```

Jupiter channel:

```text
Step 5 (conjunction with P1): Mars +1 [Jupiter; Mars]
```

**Expected:** +8 total (+4 sign events, +4 conjunction events). Switching option 4 off yields +4. Switching option 3 off must also reset option 4 to off (dependent reset rule in settings).
