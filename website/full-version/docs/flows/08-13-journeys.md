# Phases 8–13 · Stays, lessons, quotations, guest access, alerts and legal

This work branches from the verified Phase 7 head `3bee1b3` (draft PR #9). It adds the remaining service and customer journeys behind one private review flag. Public pages for stays, lessons, four-hand massage and Jacuzzi still offer enquiry only. Every amount, payment, message and person here is fictional.

## Start, reset and stop

From `website/full-version`, with PostgreSQL 18 CLI tools and the installed dependencies:

```sh
pnpm db:generate
pnpm build
CP_EXPANDED_REVIEW=1 CP_WELLNESS_REVIEW=1 CP_REVIEW_PORT=3118 pnpm review:booking
```

The command creates a disposable PostgreSQL cluster in `/tmp`, runs every migration and seed (Restaurant, Beauty, stays, lessons, quotes), starts the Fake settlement worker and serves the build on `127.0.0.1:3118`. It generates a fresh `CP_ACCESS_KEY` for the run. That key signs email fingerprints and access tokens and is never stored. Stop with Ctrl+C. Stopping removes the cluster, so starting again gives a clean database. Use `CP_REVIEW_DEV=1` for a development server instead of the build.

Without `CP_EXPANDED_REVIEW=1`, every route below returns 404 and `/fr/mon-espace` shows the earlier navigation preview. Keep the flag out of deployment environments. All `[locale]` routes are already `noindex`.

## Walkthrough index

| # | Journey | French | English |
|---|---|---|---|
| 1 | Stay: dates, room, guests, itemized nights, alternatives, deposit | [/fr/reservation-action?service=stay](http://127.0.0.1:3118/fr/reservation-action?service=stay) | [/en/reservation-action?service=stay](http://127.0.0.1:3118/en/reservation-action?service=stay) |
| 2 | Lessons: single, package, recurring or flexible, conflict replacement | [/fr/reservation-action?service=lesson](http://127.0.0.1:3118/fr/reservation-action?service=lesson) | [/en/reservation-action?service=lesson](http://127.0.0.1:3118/en/reservation-action?service=lesson) |
| 3 | Lesson credits after payment | [/fr/mon-espace/cours](http://127.0.0.1:3118/fr/mon-espace/cours) | [/en/my-bookings/lessons](http://127.0.0.1:3118/en/my-bookings/lessons) |
| 4 | Quote request (no hold) | [/fr/devis/demande](http://127.0.0.1:3118/fr/devis/demande) | [/en/quote/request](http://127.0.0.1:3118/en/quote/request) |
| 5 | Team desk: issue and revise quotes (loopback only) | [/fr/mon-espace/apercu-prive/devis](http://127.0.0.1:3118/fr/mon-espace/apercu-prive/devis) | [/en/my-bookings/private-preview/quotes](http://127.0.0.1:3118/en/my-bookings/private-preview/quotes) |
| 6 | Quote view, accept, decline, alternative, then shared checkout | `/fr/devis/consulter?quote=…` | `/en/quote/view?quote=…` |
| 7 | Local outbox: sign-in, guest, quote and alert messages (loopback only) | [/fr/mon-espace/apercu-prive/boite](http://127.0.0.1:3118/fr/mon-espace/apercu-prive/boite) | [/en/my-bookings/private-preview/outbox](http://127.0.0.1:3118/en/my-bookings/private-preview/outbox) |
| 8 | Account: sign in by link, dashboard, payments, history | [/fr/mon-espace](http://127.0.0.1:3118/fr/mon-espace) | [/en/my-bookings](http://127.0.0.1:3118/en/my-bookings) |
| 9 | Guest access: reference plus email, one-time link | [/fr/mon-espace/sans-compte](http://127.0.0.1:3118/fr/mon-espace/sans-compte) | [/en/my-bookings/guest-access](http://127.0.0.1:3118/en/my-bookings/guest-access) |
| 10 | Manage a booking: change, cancellation, refund-review requests | `/fr/mon-espace/reservation?id=…` | `/en/my-bookings/booking?id=…` |
| 11 | Contact, Studio alert, Vehicles alert | [/fr/contact](http://127.0.0.1:3118/fr/contact), [/fr/a-venir](http://127.0.0.1:3118/fr/a-venir) | [/en/contact](http://127.0.0.1:3118/en/contact), [/en/coming-soon](http://127.0.0.1:3118/en/coming-soon) |
| 12 | Terms, privacy, legal notice, cookies, with return to the step | [/fr/cookies](http://127.0.0.1:3118/fr/cookies) | [/en/cookies](http://127.0.0.1:3118/en/cookies) |

Suggested order: book a stay as a guest with `awa@example.com` and Wave. Request a quote, issue it from the desk in a second window, accept it and pay with Orange Money. Revise a quote while the first window is open, then accept the stale version to see the refusal. Buy a flexible piano package by card and book one lesson with a credit. Open "Retrouver une réservation", enter the receipt reference and the same email, open the link from the outbox, then sign in with the same email and link the booking. Only reserved fictional domains are accepted (`example.com`, `example.org`, `example.net`, `*.test`, `*.invalid`, `*.example`).

Sentinels kept from earlier phases: `failed@example.invalid` fails a contact, alert or quote request with fields retained. `duplicate@example.invalid` reports an existing alert.

## Route registry

| Route key | French | English | Notes |
|---|---|---|---|
| stay | `/fr/hebergement/apercu-prive` | `/en/stays/private-preview` | GET links and a date form. Works without JavaScript. |
| lesson | `/fr/piano-chant/apercu-prive` | `/en/piano-singing/private-preview` | Steps keep `discipline`, `format`, `mode`, `first`, `swap` in the URL. |
| quoteView | `/fr/devis/consulter` | `/en/quote/view` | Visible only to the requesting browser, the linked account or a quote grant. |
| quote request | `/fr/devis/demande` | `/en/quote/request` | Stateless no-send form when the flag is off. |
| checkout stages | `/fr/reservation/…` | `/en/booking/…` | Shared with Restaurant, Beauty and Wellness (`service=stay|lesson|quote`). |
| account views | `/fr/mon-espace/{'',connexion,sans-compte,lien,reservation,cours}` | `/en/my-bookings/{'',sign-in,guest-access,link,booking,lessons}` | Language switch keeps `id`, `entitlement` and the date choice. |
| harness | `/fr/mon-espace/apercu-prive/{boite,devis}` | `/en/my-bookings/private-preview/{outbox,quotes}` | 404 unless the Host header is loopback. |
| actions | `POST /{locale}/reservation-action`, `POST /{locale}/journey-action` | same | Same-origin check, then a 303 redirect. |

## Figma registry (Édition 08, read-only)

1440 frames below; the 768, 390 and 320 frames are the next three node ids. File `XDsvOkKO5p01VnQn01GS1S`.

| Screen | Node | Implementation |
|---|---|---|
| nights, stay18n1, arrive18, stay21n1, stay21n3, arrive21 | 343:330–350 | `StayBooking` calendar, range and itemized nights |
| nightConflict | 343:354 | Struck nights, "Indisponible", other room and nearby dates |
| piano / singing (+ single, pack, week, resolve, flex) | 343:358–402 | `LessonBooking` steps and conflict choices |
| credits, creditClash, creditConfirm, creditUsed | 343:406–418 | `/mon-espace/cours` with `CreditMeter` |
| quote, quoteSent, quoteView, quoteRevision | 343:422–434 | `QuoteRequest`, `QuoteView` |
| quoteConflict, quoteAlternative, quoteCheck…, quoteExpired, quoteDeclined | 343:438–466 | `QuoteView` issue notices and actions |
| quotePaid | 355:7854 | `QuoteView` paid state |
| account, guestAccess, guestLink, guestExpired, guestBooking | 343:470–486 | `AccountFlow` landing, guest, link views |
| linkAccount, accountLinked, memberAccess, dashboard | 343:490–502 | `AccountFlow` home |
| myQuotes, quoteTracked, myPayments, myHistory | 343:506–518 | Dashboard panels |
| manageBooking, changeBooking, cancelBooking, refundReview, requestLogged | 343:522–538 | `AccountFlow` booking view |
| terms, privacy, legal, cookies, sampleRecord | 343:542–558 | `LegalPage` |
| enquiry…sent, studio states, vehicle states | 343:214–286 | Existing review forms with stored alerts |

Screens follow the Édition 08 layout: editorial intro and generated visual on the left, choice cards on the right, "Retour" and "Données fictives / Sample data" at the top. Differences from the frames: the desk and outbox are review tools with no frame; the stay calendar shows two months side by side above 600 px; payment, status and receipt reuse the Phase 5 checkout frames.

## Transaction-state map

| Object | States | Moves |
|---|---|---|
| Stay or package hold (`BookingHold.multi=true`) | held → retryable → confirmed / expired | One transaction locks every room or teacher in id order, inserts all claims, then rechecks each night or lesson. Any full night rolls back the whole hold: zero partial holds. |
| Payment attempt | pending → settled / failed / expired | One pending attempt per hold. Settlement rechecks every claim and the Fake evidence before a receipt. Late money after expiry becomes a staff exception; nothing is restored automatically. |
| Lesson entitlement | created at verified settlement only | Credits = package sessions. Each `CreditUse` is unique per `(entitlement, requestKey)`, and the entitlement row is locked, so retries and races consume one credit once. Ends at `validUntil`. |
| Quote | requested → sent → accepted / declined / expired; alternative → requested | Requests and revisions hold nothing. Acceptance locks quote → guest → resources, only for the current revision, before its validity ends, and is idempotent. An old revision gets `quote_superseded`. Inventory loss gets `unavailable` and no hold. Reopening never starts a second payment while one is unresolved. |
| Quote validity vs hold expiry | separate | Validity governs acceptance. Once accepted, the hold deadline governs payment, even if validity passes during checkout. |
| Access token | issued → used / expired | Sign-in 15 min, guest 30 min, single use via a conditional update. Opening requires a button press so mail scanners cannot use it. |
| Guest grant / account session | 30 min / 7 days | A grant covers one hold or one quote. Linking to an account requires the same email fingerprint and happens once. |
| Customer request | received (stored) / refused (shown only) | Change and cancel need a confirmed booking more than 48 h ahead. Refund review needs a payment exception or a received cancellation. Staff act; nothing is refunded or moved automatically. |
| Alert subscription | stored once per list and fingerprint | Studio and Vehicles are separate lists. A repeat on the same list reports "already subscribed". |

## Independent review corrections

- The shared draft includes the public-page motion and visual work from Claude’s `f5337ff` alongside the private journeys and checkout fixes verified at `79ea440`. The shell keeps the locale-aware checkout links and the delayed-font fallback alongside the scroll reveals. The star cursor is limited to public brand pages with an eligible pointer and motion preference.
- Each quote has one payment obligation across revisions, guest grants and accounts. Payment and settlement take the quote lock before resource locks. An unresolved or previously settled deposit blocks another attempt on the same quote. The quote page links back to the original payment status for reconciliation.
- Quote checkout and its form actions carry both the quote and hold IDs. The server verifies the browser visit, matching account or scoped guest grant before loading that exact hold. Separate accepted quotes keep separate checkout state.
- Individual lessons record discipline and duration when held. Existing single lessons read the variant and held duration. Verified guest access to a package grants access to its credits only.
- Sign-in language switches localize the validated checkout destination. Terms and Privacy use ordinary form submissions and show an explicit return to the same hold, step and selected method. The return does not start payment or extend the hold.
- Delayed-font verification uses Chromium at 390 px on the existing 4G profile with an added 350 ms font delay. The layout keeps the translated labels and hold timer stable while fonts load.

## Data and privacy

- Contact emails are stored only as an HMAC fingerprint keyed by `CP_ACCESS_KEY`. Names live in a browser cookie mask, never in the database.
- The outbox masks every recipient (`a***@example.com`) and never sends.
- Cookies: `cp-visit`, `cp-contact`/`cp-…-contact`, `cp-…-contact-mask`, `cp-account` (7 days), `cp-guest` (30 min), `cp-quote-draft` (10 min). All `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS. Appearance stays in tab storage. No analytics or advertising trackers.

## Migrations and rollback

- `20261214_expanded_enums` adds enum values on their own (PostgreSQL refuses new enum values inside the transaction that uses them).
- `20261214_expanded_journeys` adds claims, accounts, sessions, tokens, grants, quotes, revisions, entitlements, credit uses, requests, outbox and alert tables, widens `variant_valid_configuration` and `hold_valid_snapshot`, and replaces `enforce_hold_snapshot` so `state`, `accountId` and `contactHash` are the only mutable hold fields (account link permanent, contact fixed once a payment attempt exists).
- Rollback in review: stop the server; the disposable cluster disappears. For a persistent database, restore the pre-migration backup. A down script would have to drop the new tables, restore the Phase 7 constraint and trigger bodies, and recreate the enums without the new values. Enum values cannot be dropped in place.
- Seeds: `prisma/expanded.ts` runs only when the flag is set.

## Evidence (laboratory, this machine)

- PostgreSQL integration: 52 tests in 5 files, including 14 expanded races and policies (`tests/integration/expanded.test.ts`).
- Playwright: full suite 158 tests on the production build with WebGL off and reduced motion; new `expanded-journeys.spec.ts` covers stay (card), lesson package (Wave) and credit, quote-to-payment (Orange Money) with a superseded revision, guest retrieval with a used link, account linking and policy-gated requests, JavaScript off at 320 px dark, and seven private pages at 1440, 768, 390 and 320 px in FR light and EN dark with axe (zero serious or critical), 44 px targets and no horizontal overflow.
- `pnpm verify` and CI results are recorded in the pull request. No field or hardware evidence was collected.

## Client-decision register

| Topic | Needed from the client | Placeholder in preview |
|---|---|---|
| Rooms | Room types, units, occupancy, nightly and weekend rates, check-in/out times, minimum and maximum stay, closures | Chambre Jardin ×2 (2 guests, 45,000/55,000), Suite Paradis ×1 (4 guests, 85,000/95,000), 14:00/11:00, 1–7 nights |
| Lessons | Teachers, weekly hours, lesson length, buffer, prices, package size, validity, replacement policy | 45 min + 15 min, 14:00–19:00; piano 15,000 or 4 for 54,000; singing 12,000 or 4 for 44,000; 60 days |
| Quotes | Which services are quoted, default validity, who issues them, revision limits | Beauty, wellness, stay, restaurant, lesson, other; 5 days; team desk |
| Changes and cancellations | Cutoffs, fees, refund rules, who handles refunds | 48 h, staff review only |
| Accounts | Whether accounts are offered at launch, session length, retention | Email link, 7-day session |
| Messaging | Sender, templates, provider | Local outbox only |
| Legal | Identity, host, terms, privacy purposes and retention | Marked "À compléter par le client" |
| Contract scope | Stays and lessons as bookable activities exceed the two-activity, ten-option limit unless swapped or added by change request | Private preview only |

Public activation, a real or sandbox payment provider, real messaging, deployment and any commercial commitment remain separate approvals.
