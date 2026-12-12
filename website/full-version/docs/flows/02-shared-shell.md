# Phase 2 · Shared website shell

The branch starts at the approved Phase 1 commit `af5fd6a`. The shell is available at `/fr` and `/en`. The linked routes show noindex navigation fixtures. They exercise the shared header, footer and language handling while the actual pages and booking flows await their own phases.

## Design sources

| Part | Approved Figma reference | Implementation |
|---|---|---|
| Header | [79:309 set](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=79-309), glass [desktop](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=79-138), [tablet](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=79-223), [phone](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=79-268) | `ShellHeader` composes the approved logo, icon, control styles and action primitives. Use glass at the entry fixture and solid chrome on destination previews. |
| Mobile menu | [182:9385](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-9385) | Brand, active editorial link, reservation actions, venue details, language and appearance. |
| Booking chooser | [Desktop 263:14181](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=263-14181) · [Mobile 263:14207](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=263-14207) | Retains three native destinations in an opaque dialog. The helper text describes selection while live reservations are gated. |
| Full and compact footer | [80:572 set](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=80-572) · [444:1331 compact](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=444-1331) | Shared `FooterFrame` used by the catalogue and the site. Booking and account fixtures request the compact variant on phones. Tablet and desktop retain the full layout. |
| Link destinations | [Development map](https://www.figma.com/board/1UR3RXNv1bS40jGgzihi9y/Le-Coin-Paradis?node-id=23-175) | Typed FR/EN pairs, active link and language equivalents in `shell-routes.ts`. English slugs for legal pages and booking steps fill gaps where FigJam lists French only. |
| Accessibility | [Pass 4 spec 450:1414](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=450-1414) | 44 px target minimum, 2 px focus ring and offset, native skip link, native modal inertness, focus on Close and focus return. |

All Figma access was read-only. The comparison viewer uses approved source-mode images alongside FR/EN and Light/Dark browser captures. English wrapping, additional My bookings navigation from Édition 08, the venue spelling and the omission of pending legal identity are deliberate differences. The 320 px header keeps the mark and uses a shortened chrome layout. The tablet-style header persists until the container can fit the full desktop navigation. The footer uses the approved compact composition on phone booking/account fixtures and its full counterpart on the general route previews.

## Behavior and review

- **Navigation.** Ordinary anchors move between the mapped fixtures. The review shell has a mobile navigation fallback and a native booking index when scripting is unavailable. Deep links and equivalent language links work without WebGL. When the enhancement is available, switching language keeps the equivalent path, query and fragment. State durability across locale changes in a real booking remains an integration check.
- **Appearance.** The browser follows System until a manual choice. An explicit Light or Dark choice lives in session storage in the current tab, without a preference cookie or personal data. The document applies it before the deferred shell handler loads. Appearance changes update only the document and pressed states. The location, focus and form values stay intact. System clears the override.
- **Progressive enhancement.** The header and footer render on the server. The approved local logo files use native image elements with intrinsic dimensions and the existing CSS lockups. The small standalone script opens native dialogs, sets appearance and brings Close into focus. This keeps the JavaScript budget without bundling a hydrated chrome component tree.
- **Review constraints.** The shell includes recovery views and noindex/hreflang metadata. The final public domain, canonical URLs, content, legal identity and consent policy need later approval. The [shell venue configuration](../../src/config/venue-shell.ts) holds the supplied map pin, phone number and posted venue hours. Bookable windows remain separate. Verify the physical entrance before release.

Run `pnpm build` and `pnpm start -p 3108` from the app. Use `pnpm verify` for generator drift, lint, types, unit tests, build, budget, Playwright and Lighthouse. The shell tests capture the header, chooser, full and compact footers, and the menu at widths where it is displayed. The private browser-to-Figma comparison is under `.evidence/p2/`.

## Performance budgets

The build guard includes the independently served shell script in the 180 KiB initial JavaScript cap. The 650 KiB first-view cap also uses measured response transfers in the Playwright 4G check. Lighthouse measures LCP and CLS on the two entry fixtures. The first-booking-action test uses 4 Mbps down, 1 Mbps up and 120 ms latency, with the cache disabled. It measures navigation start to opening the chooser or reaching the native booking index. A fixture guest input verifies appearance continuity without any real booking or payment service.

Field INP, one-frame response on target mobile hardware and full journey or 3D asset budgets remain unmeasured. The 500 boundary is wired with a localized retry control. Production fault injection is outside this review.
