# Phase 5 · Restaurant booking review

Jeff approved Phase 4 at `5efaac2`. This iteration uses the [Phase 4 engine](04-booking-engine.md) and [108-frame route registry](05-figma.md). No production inventory, provider, identity, outgoing messages or customer data.

## Local walkthrough

Use Node 24, the pinned pnpm and local PostgreSQL tools including initdb, createdb and pg_ctl, as an ordinary user. From website/full-version run

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm db:generate
pnpm build
pnpm review:booking
```

Open [Restaurant FR](http://127.0.0.1:3115/fr/restaurant) or [Restaurant EN](http://127.0.0.1:3115/en/restaurant). The review command starts a private Unix socket cluster, migrates and seeds it, starts a separate Fake worker and runs Next on loopback. Keep it open during review. Ctrl+C ends this disposable session. Re-running seeds a new blank visit. Use a separate terminal for tests. Never build over a running preview.

1. Choose a table, date and seating. The third fixture day is full. Change the party to three and back to two, reselect a time and continue. The summary should show 12,500 FCFA total, 3,750 FCFA deposit and 8,750 FCFA balance.
2. Continue as guest with the supplied fictional Alex and alex@example.com. Use only this fixture. Try another fictional email to check recovery. The simulated member option selects a preset persona without authentication.
3. Choose credit/debit card, submit, wait at least four seconds and check status. Record the CP-DEMO reference. The independent worker only updates fictional evidence after three seconds. The server must verify it on refresh. Reload to verify stable totals and reference.
4. Repeat with Wave and Orange Money on different seatings. Switch language and theme before paying and again while pending. Use a separate browser profile for a second guest. No card number, phone, PIN or OTP is needed.
5. Five guests open the existing quotation enquiry. No new hold or payment is created. The contact form is still a no-send preview.

## Ownership and transitions

| From | Event and server check | Destination |
|---|---|---|
| Restaurant or chooser | Start a private guest session, read review availability | Table with native month, date, party and time controls |
| Table | Sold out or stale inventory | Offer another day, leave any prior allocation intact |
| Table | Continue, validate variant and lock resource | Checkout with one hold. Same selection preserves deadline. A changed selection replaces the old allocation atomically |
| Checkout | Select guest or simulated member, edit and validate | Error summary or contact recap, then payment |
| Payment | Server identifies owned hold, checks prior attempt and method | Pending, same attempt on replay |
| Pending | Refresh and verify matching evidence before expiry, recheck covers | One confirmation with one booking reference |
| Pending | Verified refusal or provider expiry | Retry while eligible, recheck inventory on retry |
| Held | Deadline reached before payment | Unpaid expiry, reselect |
| Pending | Deadline reached or verification unavailable | Uncertain, retain tracking and support, no new payment |
| Any attempt | Late settlement, mismatch, capacity loss or duplicate settlement | Reconciliation with staff. No automatic restoration or refund |

The route handler uses same-origin POST and a session-only HttpOnly SameSite=Lax bearer, Secure under HTTPS. PostgreSQL stores its hash. The latest guest hold selects the current task. Every mutation checks ownership. The second cookie stores only the fixture choice for a hold. It grants no booking access. The browser never determines price, deadline, confirmation or settlement. The countdown is advisory. Re-reading the record checks expiry. Terms and privacy open separately to keep checkout intact.

The fixture uses Africa/Abidjan, 42 rolling days, four covers per window, an independent four-person online limit, 6,250 XOF per guest and a 30% half-up deposit. Holds last at most 15 minutes and end by seating start. Confirm actual service times, capacity, group threshold, pricing basis, terms, cancellation, refund handling, support contacts and provider before release.

## Verification and differences

Run `pnpm verify` with the project Playwright browser installed. For targeted tests run `pnpm test:booking` and, after building, `pnpm test:e2e restaurant.spec.ts`. Automated browser tests use a separate disposable cluster without the review settlement worker. CI uses separate schemas in its temporary PostgreSQL service. Only the private tests can arrange payment exception evidence.

The table uses a dedicated party view and a native numeric stepper. Selection is committed on Continue. Restaurant receipts replace the beauty examples. Late funds always go to reconciliation even where a reference depicts confirmation. No real sign-in, checkout redirect or real contact capture. Operational time, fictional prices and the Bonoumin location supersede sample artwork. The registry and local .evidence/p5/ comparison report distinguish visual references from measured checks. Figma is read-only. Screenshots, logs and databases remain private.

## Independent acceptance changes

The retry window can outlast the released seating after a verified terminal payment failure. If another guest claims the seats before retry, checkout keeps the original reference and offers another seating. It keeps the date and party size when returning to the calendar. The retry creates no payment or booking in that case. A retry deadline describes the time available for retry, since the seat is released.

On compact payment layouts the receipt comes before payment options. The selection-change link follows the payment controls in both reading and tab order. The booking skip link scrolls below the sticky header. The language menu displays the active language as a status label and links to the alternate language.

Confirmation opens the real receipt on the same page. This intentional change from the prototype keeps the success action useful while the account route is still a navigation sample.

The independent script trace attributed the declared-to-requested difference to a Next.js `nomodule` polyfill. Chrome skipped all 39,473 gzip bytes of that script on Home, the booking chooser and the calendar. The existing caps apply to measured initial JavaScript. See the private Phase 5 evidence for the browser and CI runs.

Phase 6 requires Jeff’s separate approval.
