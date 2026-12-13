# Phase 4 · Booking engine foundation

Jeff approved Phase 3B at `530708b`. Its [Site checks run](https://github.com/Jeff-2000/leCoinParadis/actions/runs/49090839963) passed. Phase 4 adds a server-owned foundation for Le Coin Paradis in Cocody, Riviera Bonoumin, Abidjan. The approved FR/EN pages, theme behavior, review forms, Figma, and public booking fixtures are preserved.

## Repeat the checks

Use Node 24, pnpm 10.34.10 and local PostgreSQL tools. The checks ran against PostgreSQL 18. The default runner makes a new private cluster with a Unix socket and removes that cluster on exit.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm db:generate
pnpm test:booking
pnpm verify
```

`test:booking` applies `20261213_booking_foundation`, seeds fictional restaurant and beauty inventory, and starts the integration suite. GitHub Actions uses its own disposable service. To supply an existing **disposable** cluster, set `CP_BOOKING_TEST_DATABASE_URL` to a local PostgreSQL URL with role `cp_phase4` and database `coinparadis_phase4`. The command applies migrations to that database, so reserve it for this test. The application has no production database wiring in this phase.

The cold 4G browser checks collect an initial LCP candidate before exercising the primary action. This avoids losing the paint observation when the action probe scrolls. The measured time from navigation to the actionable control still includes that wait and uses the existing 4-second limit. Transfer, LCP and CLS limits are unchanged.

## Data and inventory

| Model | Responsibility |
| --- | --- |
| BookingGuest | SHA-256 hash of a random 256-bit bearer credential. A booking code alone grants no access. |
| BookingService, BookingVariant | Fictional service, price basis, whole XOF rate, duration and optional buffer. |
| BookingResource, AvailabilityWindow | Resource capacity and bookable time windows. |
| BookingHold | Guest-owned inventory claim with expiry and an immutable price, currency and policy snapshot. |
| Booking, PaymentAttempt | At most one booking per hold. The confirming attempt must belong to that hold. An unresolved attempt blocks a new one. |
| SimulatedPayment, PaymentEvent | Fake provider store and first observed event of each kind per attempt. |

`src/server/booking/engine.ts` owns mutations. Its transactions lock the affected resource row before counting allocations or changing capacity state. Restaurant fixtures consume covers for a seating window. Beauty fixtures consume a staff resource for the appointment and buffer. PostgreSQL sums usage across overlapping windows, using half-open intervals. Held rows at or beyond their deadline, released rows and retryable rows do not consume capacity. Confirmed rows continue to occupy their interval. Access expires stale holds lazily and availability independently excludes stale holds. Any future inventory writer must use the same lock and transaction protocol.

The fixture policy is `sample-v1`, with a configurable 30% deposit, whole XOF, half-up rounding and a 15-minute hold capped at service start. A synthetic 12,500 XOF total yields a 3,750 XOF deposit and an 8,750 XOF balance. The input parser rejects client-supplied prices. A database trigger keeps the hold's amounts and policy immutable after creation. Database constraints enforce one pending attempt and one booking per hold. The pricing and hold policy represent testing assumptions.

## Payments and state transitions

| Verified observation | Effect |
| --- | --- |
| Attempt created or provider reports pending | Attempt stays pending. There is no booking reference. |
| Decline or provider expiry | Attempt is terminal for retry purposes. The hold releases capacity. The same obligation may retry before the original deadline only after a fresh capacity check. The retry has its own provider reference. |
| Hold expires while payment is unresolved | Capacity becomes available. A guest who reselects the same service, resource and time cannot open a second payment before the original is resolved. |
| Matching settlement and valid hold | After verification, resample the clock and check capacity. Confirm once with the booking reference and attempt update in the same transaction. |
| Missing verification | Preserve state and register the verification failure. |
| Conflicting identity, amount, currency or method | Quarantine the attempt. Later matching settlement still requires reconciliation when a conflict was previously observed. |
| Late payment, capacity loss or second settlement | Persist the observed settlement and a reconciliation event. Do not create a new booking. Confirmed state cannot be downgraded by reordered evidence. |

The three supported fixture methods use the same server adapter.

| Customer choice | Fixture key | Tested outcomes |
| --- | --- | --- |
| Credit/debit card | `card` | Pending, decline, verified confirmation, provider expiry |
| Wave | `wave` | Pending, decline, verified confirmation, provider expiry |
| Orange Money | `orange_money` | Pending, decline, verified confirmation, provider expiry |

To reproduce an outcome, run `pnpm test:booking`. In `tests/integration/booking.test.ts`, the test harness changes the fake record and asks the server to refresh it. The engine looks up evidence by the attempt's stored provider reference. Notification payloads or browser return parameters carry no settlement authority. There is no public refresh, webhook or simulation endpoint in this phase. Test controls are absent from application routes. The adapter has no external calls and does not collect payment credentials.

## Staff reconciliation

Before creating an attempt, the engine checks earlier holds under the same resource lock. A pending attempt or a recorded late settlement, evidence mismatch, capacity conflict or duplicate settlement blocks another payment for the same guest, variant, resource and start time. Changing the method, quantity or hold ID cannot bypass the check. A blocked request returns `payment_unresolved` before creating either record. A normal confirmed booking permits a separate booking if capacity remains. A verified terminal failure without conflicting evidence permits a fresh attempt after the capacity check.

Phase 4 has no staff resolution workflow. Exception records keep the matching slot blocked for that guest. Preserve the history when introducing a future explicit resolution. The matching key relies on continuity of guest identity. The future checkout must retain that identity across retries.

The original six new PostgreSQL regressions failed on `53189b7`. The corrected suite passes 28 cases, including a seventh regression for settlement before reselection. The tests compare both attempt counts and Fake provider transaction counts across blocked requests.

Check the hold and attempt IDs, simulated provider reference and method, the immutable XOF snapshot, recorded observations and timestamps, the current allocation, and whether a booking exists. Compare independent provider evidence before advising a customer. Investigate late settlements and capacity conflicts without reviving an expired claim. For two settlements, keep the existing confirmation and investigate the extra transaction. A mismatch or unclear outcome stays in review. Record the reason, verified evidence, and any simulated staff disposition. This phase has no refund execution, outgoing notifications or manual “mark paid” action.

## Decisions and later work

The expanded design decisions allow all eligible services, with fixed-price booking and customized quotes followed by payment. Sending a quote holds nothing. Acceptance must recheck capacity and acquire every required allocation atomically. The next schema work can use the same resource protocol for multiple wellness resources and nightly stay allocations. Piano and Chant will need individual capacity as well as recurring or flexible package scheduling and an atomic credit ledger. Guest account association will need verified ownership and one-time access, separate from the booking reference. These rules describe the next flows. This phase implements restaurant covers and beauty staff time as synthetic proofs.

Jeff reviews the foundation before Phase 5 connects Restaurant. Client decisions are still needed for rates, inventory and operating rules, usable durations and buffers, deposits and payment deadlines, cancellation and refund policies, and release content. Jeff still needs to approve any real provider and verify support for all three requested methods before a separate integration or release.
