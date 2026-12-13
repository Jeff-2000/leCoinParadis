# Phase 7 · Private Wellness pilot

Jeff approved Phase 6 at [`f3728c5` in draft PR #8](https://github.com/Jeff-2000/leCoinParadis/pull/8) after [passing CI](https://github.com/Jeff-2000/leCoinParadis/actions/runs/49124763348). The scope change authorizes three simulated massages in a local review environment. Public Wellness offers continue to use enquiry. Four-hand massage and Jacuzzi are outside the pilot.

## Start the private preview

From `website/full-version`, with PostgreSQL CLI tools and the approved app dependencies installed:

```sh
pnpm db:generate
pnpm build
CP_WELLNESS_REVIEW=1 CP_REVIEW_PORT=3117 pnpm review:booking
```

This binds to loopback and starts an isolated, disposable PostgreSQL cluster and the existing Fake settlement worker. Keep it running during the walkthrough. Stop it with Ctrl+C. Keep the server flag out of deployment environments. Without the flag, the Wellness preview and Wellness checkout actions return 404, even when the existing Restaurant and Beauty review is running.

- [French pilot](http://127.0.0.1:3117/fr/bien-etre/apercu-prive) · [English pilot](http://127.0.0.1:3117/en/wellness/private-preview)
- [Public enquiry control](http://127.0.0.1:3117/en/wellness/treatments/anti-stress-massage)
- The pilot maps the [massage selector](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-2) and [practitioner availability](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-322) to the established calendar and shared checkout. Reference links carry forward from the decision brief.

Choose a massage, date and time. Use the simulated member path or the guest form with Alex and alex@example.com. Choose simulated Card, Wave or Orange Money. After payment shows as pending, wait four seconds and check status. The server rechecks held capacity and Fake transaction evidence before issuing a verified fictional receipt. Refreshing does not create a new attempt or extend the hold.

## Fictional configuration

| Massage | Service time | Turnover | Total | 30% deposit |
|---|---:|---:|---:|---:|
| Relaxing | 30 min | 15 min | 18,000 XOF | 5,400 XOF |
| Toning (Invigorating massage in the catalogue) | 40 min | 20 min | 26,000 XOF | 7,800 XOF |
| Anti-stress | 60 min | 15 min | 32,000 XOF | 9,600 XOF |

The existing salon fixture represents one shared fictional practitioner from 10:00 to 18:00 Abidjan time with a closed third day. Wellness and Beauty use one capacity timeline and lock. They retain separate visit records and contact choices. Appointments claim the service interval plus buffer. The next appointment can start at the exact end of that buffer. Existing whole-XOF rounding, hold deadlines, verification and exception rules apply.

| State | Expected guest outcome |
|---|---|
| Overlap or closed date | Another date or time is offered with the massage retained. |
| Payment pending or uncertain | Show the original reference and status check. Block a second deposit. |
| Late or conflicting payment evidence | Keep the original reference for reconciliation. Produce no new transaction or receipt. |
| Verified settlement with valid capacity | Issue one fictional receipt. |

The client still needs to confirm treatment eligibility, trained practitioners and room capacity, shift calendars and closures, actual durations and turnover, slot granularity, prices and policies. Four-hand and Jacuzzi also need their own staffing and facility rules. Unaccepted quotations create no hold or payment. Public activation and a real payment provider have separate approval gates.
