# PRD: Zero Booking Failure — Recovery Prototype

**Status:** Prototype complete · **Owner:** Priceline Hotels · **Last updated:** 2026-08-24

---

## Problem Statement

A customer can select a hotel room and rate — and in a real system, even begin paying for it — only
to have the booking fail at confirm time, because the inventory position they saw was already stale
relative to the supplier's live state (the room sold out, the price changed, or the supplier
timed out). This happens at the single worst moment for a dead end: after the customer has already
committed. It costs the sale, damages trust exactly when purchase intent was highest, generates a
support ticket, and wastes the acquisition spend that got the customer there. See
[`booking-failure-playbook.html`](booking-failure-playbook.html) for the full problem framing and
the comparison of mitigation strategies this prototype sits within.

This prototype demonstrates one specific mitigation — **pre-computed alternative fallback**: rank
comparable rooms ahead of time, and the instant a booking fails, present them so the customer can
recover without restarting their search — built end-to-end against one real hotel-details API
response, with a simulated (not live) checkout so the recovery UX can be demoed without any backend.

---

## Goals

1. **Zero dead ends**: every simulated booking failure results in at least one alternative being
   offered — never a plain error with no path forward.
2. **No bait-and-switch**: an offered alternative is never a lower room-type tier, and matches the
   original rate's refundable/breakfast policy whenever possible (only relaxing the refundable
   policy — never breakfast, never room type — if no exact match exists).
3. **No stale recommendation**: an alternative's price/availability is re-checked immediately
   before it's shown, not trusted from the pre-computed basket that may be minutes old.
4. **Stay in the funnel**: recovering from a failure never sends the customer back to search — the
   accepted alternative retries checkout in place.
5. **Supplier-agnostic by construction**: the recommendation engine only reads normalized rate data
   (bucket, room type, bed count, price) — it has no dependency on which GDS/supplier a candidate
   rate came from, so the pattern generalizes beyond this one fixture.

---

## Non-Goals

- **Real backend/supplier integration.** All data comes from a static, hand-normalized fixture
  (`src/lib/fixtures/conrad-ny-520702.json`); checkout is a deterministic mock
  (`src/lib/booking/mockBooking.ts`), not a live call. Wiring this to a real inventory/booking
  system is a separate initiative.
- **Preventing the original failure.** This prototype only recovers from a failure after it
  happens; it does not implement inventory holds or just-in-time re-quoting against the
  *original* pick — those are separate, complementary strategies documented as options 1–2 in the
  playbook doc, not built here.
- **A standalone basket/cart page.** An earlier iteration of this feature had a dedicated `/basket`
  page for browsing alternatives before checkout; it was removed in favor of going straight from
  Details to Checkout, with alternatives only surfaced at the failure moment. Reintroducing a
  persistent basket UI is out of scope unless there's a distinct reason for it.
- **Payment-decline failures.** Only inventory/price-availability failure is simulated
  (`INVENTORY_UNAVAILABLE`). Fraud/card-decline is a related but distinct failure class, called
  out separately in the problem statement, not modeled here.
- **Mobile layout.** Explicitly out of scope for this pass; web view only.
- **Multi-room / multi-night stays.** Stay parameters (`src/lib/data/stay.ts`) are hardcoded to one
  room, one night.

---

## User Stories

**Customer, booking a room**
- As a customer, I want to see room rates with real pricing, policy, and photo detail on the Details
  page, so I can make an informed choice before booking.
- As a customer, I want clicking a rate's "Book" button to take me straight to Checkout, so I don't
  have to pass through an unnecessary intermediate step.
- As a customer whose booking fails, I want to immediately see a comparable alternative rather than
  a dead-end error, so I don't have to restart my search from scratch.
- As a customer being offered an alternative, I want to see exactly what's different (bedding,
  occupancy, cancellation policy, benefits, when I pay) from what I originally picked, so I can
  decide with full information rather than guessing what changed.
- As a customer, I want an alternative that costs meaningfully more for the *same room* to be
  offered separately from a similarly-priced *different* room, so I can choose based on what I care
  about (price parity vs. keeping that exact room).
- As a customer who accepts an alternative, I want checkout to proceed with it immediately, so
  accepting doesn't cost me another full booking attempt from scratch.

**QA / engineering, validating the recovery logic**
- As a QA engineer, I want to see, for every rate on the Details page, which alternatives the
  recommendation engine would surface on failure — before ever triggering an actual failure — so I
  can audit the ranking without manually walking every path.
- As an engineer, I want a step-by-step log of the recovery funnel (rate selected → recommendations
  built → checkout attempted → recommendations revalidated → alternative shown/accepted/rejected),
  so I can debug or demo the flow without instrumenting it myself.
- As an engineer, I want the price/availability re-check to record which candidates it actually
  evaluated and their result, so a fallback-to-next-candidate event is provable, not just asserted.

---

## Requirements

### Must-Have (P0)

| # | Requirement | Acceptance criteria |
|---|---|---|
| 1 | Details page renders all rooms/rates from the fixture with Priceline-style visuals (hero image, VIP strikethrough pricing, breakfast banner, bed summary, supplier badge). | Given the fixture has 12 rooms, when `/hotel/520702` loads, then all rooms with ≥1 rate render, and the one zero-rate room shows "Currently unavailable" rather than crashing or being omitted silently. |
| 2 | Selecting a rate's "Book" button navigates directly to `/checkout` with that rate active. | Given any rate's Book button is clicked, when the page transitions, then Checkout shows that exact room/rate's price and policy, with no intermediate basket page. |
| 3 | Checkout simulates a deterministic failure on the first attempt and success thereafter. | Given the customer clicks "Book & Pay" for the first time on a given room/rate, then the attempt fails with `INVENTORY_UNAVAILABLE`; given a second attempt (original or accepted alternative), then it succeeds. |
| 4 | On failure, two alternative slots are computed: **Slot 1** (closest price, same refundable+breakfast bucket, falling back to flipped-refundable only if that bucket is empty, preferring a room with no fewer beds than the original, then minimum price delta) and **Slot 2** (same room, cheapest rate priced above the original). | Given a failure, when recommendations are built, then Slot 1 never recommends a lower room-type tier *or* fewer beds than the original — a room with the same or more beds is treated as a match, exactly like the room-type-tier rule (same-or-better, never a downgrade) — and Slot 2 is `null` if no higher-priced rate exists on the same room. |
| 5 | Every alternative is re-checked for price/availability immediately before being shown, not trusted from the pre-computed basket. | Given a slot's top-ranked candidate fails its check, when the comparison modal renders, then the next-ranked candidate is shown instead; given every candidate in a slot fails, then that slot is omitted. The check only evaluates as many candidates as needed to find a passing one — it does not eagerly check the full ranked list. |
| 6 | The comparison modal shows the original (sold-out) pick alongside up to two confirmed alternatives, diffed on bedding, occupancy (`maxOccupancy` vs `pricedOccupancy`), cancellation policy text, benefits, and pay-timing (`payWhenYouStayFlag`) — only where the alternative actually differs from the original. | Given an alternative has identical bedding to the original, then no bedding diff row renders for it; given it differs, then both the original's and the alternative's values render side by side. |
| 7 | Accepting an alternative retries checkout with it in place, without returning to Details or Checkout entry. | Given the customer clicks "Book this instead," when the retry attempt runs, then it succeeds (attempt ≥ 2) and the confirmation card shows the alternative's room/rate/price. |
| 8 | Supplier/GDS name is derived only from `gid` + `supplierId` (never `customerServiceProvider`), with an "AGENCY" suffix from `targetProgramCode` when present. | Given a rate with `gid` prefix `2` and `targetProgramCode: "AGENCY"`, then its derived supplier reads "Booking AGENCY". |
| 9 | Every step of the recovery funnel is logged as a typed event, retained for the session. | Given a full recovery flow (select → fail → revalidate → accept → succeed), then the funnel event log contains one entry per step in order, each with a timestamp. |

### Nice-to-Have (P1)

| # | Requirement | Acceptance criteria |
|---|---|---|
| 10 | An internal "Basket view" debug panel maps every rate on the Details page to its pre-attempt Slot 1/Slot 2 picks, computed independently of any actual checkout attempt. | Given the panel is opened, then it lists grandTotal, average nightly rate, occupancy, GDS name, and room-type tier for every rate and its two candidate slots. Not shown to customers. |
| 11 | An internal "Recovery funnel" debug panel renders the funnel event log live. | Given any funnel event fires, then it appears in the panel within the same render pass, most recent last. |
| 12 | Room-type tiering (`SUITE` < `EXECUTIVE`/`CORNER` < `LUXURY`) is derived from real `roomRateFeatures.roomType` when present, falling back to keyword-inferred tiers from the room's display name otherwise. | Given a rate lacks `roomType` in the fixture, then its room's tier is inferred from its display name (e.g. "Luxury Corner King Suite" → tier 3). |

### Future Considerations (P2)

- Replace the static fixture and mock checkout with real supplier/GDS integration, including a real
  price/availability confirmation call in place of the simulated one.
- Layer in the prevention-side strategies from the playbook doc (real-time inventory holds,
  just-in-time re-quote) ahead of this recovery layer, per its recommended layered-defense model.
- Mobile-responsive layout.
- Multi-room and multi-night stay support.
- Human-assisted escalation when both recommendation slots are empty (per the playbook's "Escalate"
  tier), rather than the current true-empty-state message.

---

## Success Metrics

This is a demo prototype with no live traffic, so there are no user-facing metrics to report today.
For a production version of this feature, the metrics that would matter:

- **Leading**: % of simulated/real booking failures that result in an alternative being shown
  (target: 100%, since Slot 1 only omits when literally no comparable room-type-or-better candidate
  exists); % of shown alternatives accepted vs. rejected/abandoned.
- **Lagging**: reduction in abandoned-session rate following a booking failure, compared to the
  current no-recovery baseline; reduction in support contacts referencing "booking didn't go
  through."

Specific targets are an open question (see below) pending a production rollout plan.

---

## Open Questions

- **(Stakeholder)** What are the target success metrics and thresholds for a production version of
  this feature, and what's the baseline failure-abandonment rate to improve against?
- **(Engineering)** Which real suppliers/GDS integrations actually expose a live price/availability
  check that the revalidation step could call in production, and what's its expected latency?
- **(Product)** Should Slot 2 (same room, higher rate) be shown in production, or does upselling at
  the failure moment risk feeling exploitative even with full transparency? This prototype's
  ranking logic deliberately keeps Slot 1 close to the original price for this reason, but Slot 2's
  framing is worth validating with real customers.
- **(Engineering)** For production, does the price/availability revalidation step become a real
  supplier call per candidate, and if so, what's the acceptable added latency at the failure moment
  before the comparison modal can render?
- **(Product)** Is two alternative slots the right number long-term, or should this scale with how
  many good candidates exist?

---

## Timeline Considerations

No hard deadline exists for this prototype — it is complete as of this document. Any production
follow-through (real backend integration, mobile support, prevention-layer strategies) is
unscheduled and would need its own phased plan; this PRD does not commit to one.

---

## Traceability — where each requirement lives

| Requirement | Key files |
|---|---|
| Details page & rate cards | `src/app/hotel/[hotelId]/*`, `src/components/room/*` |
| Checkout flow & simulated failure | `src/app/checkout/page.tsx`, `src/lib/booking/mockBooking.ts` |
| Recommendation engine (Slot 1/2, room-type guard) | `src/lib/basket/{recommend,bucket,family}.ts`, `src/lib/data/roomType.ts` |
| Price/availability revalidation | `src/lib/basket/recommend.ts` (`confirmRecommendations`, `checkCandidateAvailability`), `src/lib/booking/revalidateRate.ts` |
| Comparison modal & diff logic | `src/components/checkout/ComparisonModal.tsx`, `src/lib/basket/explain.ts` |
| Data normalization & GDS derivation | `src/lib/data/normalize.ts`, `src/lib/data/types.ts` |
| Global state & funnel logging | `src/context/booking-context.tsx`, `src/lib/funnel/events.ts` |
| QA debug panels | `src/components/debug/{BasketDebugPanel,FunnelDebugPanel}.tsx` |
| Fixture & raw payload archive | `src/lib/fixtures/conrad-ny-520702.json`, `src/lib/fixtures/raw/*.json` |
| Problem statement & options analysis | `docs/booking-failure-playbook.html` |
| System architecture diagrams | `docs/architecture.html` |
