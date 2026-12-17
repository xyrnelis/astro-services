# Feature-09: Reception Acceptance Fixtures (part 8)

Status: Domain acceptance fixtures; Stage 2 verification is recorded in Plan 11. Verification follow-up is closed under [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff), including its manual-review waiver. See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-2-delivery).

## Use Case & Testing

These cases verify UC-04 in [reception scoring](09-channel-receptions.md). Use the explicit test-only compatibility profile defined in [acceptance tests](09-channel-tests.md); enable reception mode and disable both boundary dimensions. All step 1–6 reception gates are enabled, steps 7 and 8 both follow option 1, same-channel house/sign/conjunction gates follow options 2/3/4. The old four-bit notation in fixtures is local test input, not a runtime key. Assign stable noninterfering positions to the other objects. Assert full pair-scoped event multisets and totals; fixtures B that specify only a subset assert that subset.

#### TC-01: Signs change, houses stay the same

**Covers:** BR-19/20/22; AS-16.


**Given:** Mars in Libra, house 7 ↔ Chiron in Scorpio, house 7; option key `1000`.
**When:** Evaluate the independent exchange: Mars in Scorpio, house 7; Chiron in Libra, house 7.
**Then:** The complete reception event multiset is:

Mars channel:

```text
Step 1 (P1 in sign): Mars +1 [Mars]
Step 8 (planets in channel signs): Mars +1 [Mars]
```

Venus channel:

```text
Step 3 (P2 in sign): Venus +1 [Chiron]
Step 8 (planets in channel signs): Venus +1 [Chiron]
```

**Expected:** +4 overall; no extra house or conjunction events.

#### TC-02: Signs and houses both change

**Covers:** BR-19/20/22; AS-16.


**Given:** Mars in Libra, house 6 ↔ Chiron in Scorpio, house 7; option key `1000`.
**When:** Evaluate the exchange: Mars in Scorpio, house 7; Chiron in Libra, house 6.
**Then:** The complete reception event multiset is:

Mars channel:

```text
Step 1 (P1 in sign): Mars +1 [Mars]
Step 2 (P1 in house): Venus +1 [Mars]
Step 8 (planets in channel signs): Mars +1 [Mars]
```

Venus channel:

```text
Step 3 (P2 in sign): Venus +1 [Chiron]
Step 4 (P2 in house): Mercury +1 [Chiron]
Step 7 (planets in channel houses): Mars +1 [Mars]
Step 8 (planets in channel signs): Venus +1 [Chiron]
```

Mercury channel:

```text
Step 7 (planets in channel houses): Venus +1 [Chiron]
```

**Expected:** +8 overall; four sign and four house events.

#### TC-03: One new conjunction

**Covers:** BR-19/21/22; AS-14/16.


**Given:** Mars in Libra, house 7 ↔ Chiron in Scorpio, house 7; Jupiter in Scorpio, house 7; option key `1000`. Initially Chiron/Jupiter share a sign.
**When:** Exchange Mars and Chiron; Jupiter stays fixed; Mars/Jupiter now share a sign.
**Then:** The complete reception event multiset is:

Mars channel:

```text
Step 1 (P1 in sign): Mars +1 [Mars]
Step 5 (conjunction with P1): Jupiter +1 [Mars; Jupiter]
Step 8 (planets in channel signs): Mars +1 [Mars]
```

Venus channel:

```text
Step 3 (P2 in sign): Venus +1 [Chiron]
Step 8 (planets in channel signs): Venus +1 [Chiron]
```

Jupiter channel:

```text
Step 5 (conjunction with P1): Mars +1 [Jupiter; Mars]
```

**Expected:** +6 overall; exactly two new conjunction events; Jupiter's unchanged house adds no step-7 event.

#### TC-04: Two new conjunctions

**Covers:** BR-19/21/22; AS-14/16.


**Given:** Mars in Libra, house 7 ↔ Chiron in Scorpio, house 7; Jupiter in Scorpio, house 7; Saturn in Libra, house 7; option key `1000`. Existing same-sign pairs: Mars/Saturn and Chiron/Jupiter.
**When:** Exchange Mars and Chiron; Jupiter and Saturn remain fixed; new pairs are Mars/Jupiter and Chiron/Saturn.
**Then:** The complete reception event multiset is:

Mars channel:

```text
Step 1 (P1 in sign): Mars +1 [Mars]
Step 5 (conjunction with P1): Jupiter +1 [Mars; Jupiter]
Step 8 (planets in channel signs): Mars +1 [Mars]
```

Venus channel:

```text
Step 3 (P2 in sign): Venus +1 [Chiron]
Step 6 (conjunction with P2): Saturn +1 [Chiron; Saturn]
Step 8 (planets in channel signs): Venus +1 [Chiron]
```

Jupiter channel:

```text
Step 5 (conjunction with P1): Mars +1 [Jupiter; Mars]
```

Saturn channel:

```text
Step 5 (conjunction with P1): Venus +1 [Saturn; Chiron]
```

**Expected:** +8 overall; exactly four new conjunction events; original conjunction awards remain in `base`.
