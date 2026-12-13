# Phase 6 · Beauty and Hair booking

Jeff approved Phase 5 at d22afa4 in [draft PR #7](https://github.com/Jeff-2000/leCoinParadis/pull/7), with [passing CI](https://github.com/Jeff-2000/leCoinParadis/actions/runs/49119626422). Phase 6 starts from that commit.

## Approved frame register

Read-only [FigJam development map](https://www.figma.com/board/1UR3RXNv1bS40jGgzihi9y/?node-id=23-175), section 03, and [Édition 08](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=342-7). Frame columns follow 1440, 768, 390, 320. FR Light is the authored reference. The code must support both languages and themes.

| State | FR and EN paths | Frames in width order |
|---|---|---|
| Beauty overview | /fr/esthetique-coiffure · /en/beauty-hair | 343:142–145, public reference 182:1530 / 182:10236 |
| Catalog / no results | /fr/esthetique-coiffure/prestations · /en/beauty-hair/treatments | 343:170–173 / 343:186–189, public reference 182:1894 / 182:10573 |
| Balayage + soin + coiffage details | Existing catalog detail slug balayage-soin-coiffage | 343:190–193 |
| C / M / L variants | Catalog detail selection and salon time query | 343:194–197 / 343:198–201 / 343:202–205 |
| Short / medium / long salon appointment | /fr/esthetique-coiffure/creneau · /en/beauty-hair/choose-a-time | 343:66–69 / 343:70–73 / 343:74–77 |
| Manicure details and appointment | Existing manucure-simple detail, then same appointment pair | 343:206–209 / 343:78–81 |
| Bridal / custom | Existing catalog and /fr/devis/demande · /en/quote/request | 343:210–213 |
| Checkout, guest, edit, payment, pending, confirmed and exceptions | Phase 5 shared route pairs with service=beauty | See [shared checkout registry](05-figma.md) |

The appointment screen uses the approved editorial heading and calendar/slot layout. Availability, time and XOF amounts come from explicitly labeled server fixtures. The summary tracks the actual chosen variant and the applicable duration.

## Review environment

From website/full-version run `pnpm db:generate`, `pnpm build`, then `CP_REVIEW_PORT=3116 pnpm review:booking`. The launcher creates a disposable PostgreSQL cluster, seeds both flows and starts the private simulated settlement worker. Keep the command running during the walkthrough. Ctrl+C stops the preview. Use the [French appointment selector](http://127.0.0.1:3116/fr/esthetique-coiffure/creneau) or [English selector](http://127.0.0.1:3116/en/beauty-hair/choose-a-time). Begin in the catalogue to try the variant handoff, or open the selector directly.

- Balayage + treatment and styling has three demo variants, short, medium and long. Classic manicure provides a fixed-rate example. Other treatments still retain their catalog entries. Customized treatment requests, including bridal makeup, go to quotation and create no booking allocation.
- One fictional station represents the constraining salon resource. Both treatments use it. The 42-day demonstration has a 10:00–18:00 shift in Abidjan and a closed third day. Seven candidate start times are filtered against duration plus buffer and current availability. The time-zone and amounts are fixtures.
- Use Alex and alex@example.com or the simulated member option. Card, Wave and Orange Money all use the Fake provider. In the review preview, wait four seconds and check payment status. The worker changes only local evidence. The server verifies it before creating a receipt.

## Acceptance cases

| Action | Expected behavior |
|---|---|
| Direct route, catalog detail and FR/EN handoff | Treatment and variant survive. Theme and browser history preserve the chosen date and start. |
| Closed date or another guest takes overlapping time | Show another date or time with the treatment and variant retained. No second allocation on the same station. Adjacent intervals can start at the previous buffer end. |
| Continue with the same appointment | Keep the existing server deadline. |
| Edit appointment time or length | Atomically replace the old hold. If the new time is unavailable, retain the old hold. |
| Verified settlement | Recheck capacity and create one receipt for the salon service. The 12,505 XOF manicure fixture calculates 3,752 XOF using half-up rounding. |
| Expiry with unresolved evidence | Keep the original attempt reference and block a fresh deposit. |
| Late or mismatched evidence | Route to staff review. Preserve the transaction reference and avoid another attempt, transaction or booking. |
| Switch between Restaurant and Beauty | Recover the most recent hold for that service independently. |

Confirm service variants and prices, appointment duration and cleanup buffers, staff and station eligibility, capacity and working hours, closures, quote criteria, cancellation terms, and contact handling with the client. Real payments still require a separately approved provider and operational review.
