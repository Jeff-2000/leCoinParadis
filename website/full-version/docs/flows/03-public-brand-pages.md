# Phase 3 · Public brand pages

> Updated by the [Phase 3 review](03b-shell-and-motion.md): sticky header, dropdowns, signature word, scroll motion, and photographic heroes at every width for wellness, stays and music. Where the two differ, the review wins.

Phase 2 approval `bd9559b`. Phase 3 is stacked on `flow/02-shared-shell` for review. The public implementation is indexed by explicit FR/EN route pairs. Read-only source ordering is defined in the development map. [FigJam development map](https://www.figma.com/board/1UR3RXNv1bS40jGgzihi9y?node-id=23-175)

## Routes and reference frames

Page 07 governs 1440 and 390 px. Édition 08 governs 768 and 320 px. Each URL renders from the same shared shell in both themes.

| Page | FR · EN | 1440 | 768 | 390 | 320 |
|---|---|---|---|---|---|
| home | `/fr` · `/en` | [182:3](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-3) | [343:127](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-127) | [182:8890](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-8890) | [343:129](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-129) |
| experiences | `/fr/univers` · `/en/experiences` | [182:611](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-611) | [343:131](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-131) | [182:9534](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-9534) | [343:133](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-133) |
| venue | `/fr/le-lieu` · `/en/the-venue` | [182:5629](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-5629) | [343:135](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-135) | [182:14151](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-14151) | [343:137](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-137) |
| restaurant | `/fr/restaurant` · `/en/restaurant` | [182:1149](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-1149) | [343:139](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-139) | [182:9895](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-9895) | [343:141](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-141) |
| beauty | `/fr/esthetique-coiffure` · `/en/beauty-hair` | [182:1530](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-1530) | [343:143](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-143) | [182:10236](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-10236) | [343:145](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-145) |
| wellness | `/fr/bien-etre` · `/en/wellness` | [182:3321](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-3321) | [343:147](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-147) | [182:12077](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-12077) | [343:149](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-149) |
| stays | `/fr/hebergement` · `/en/stays` | [182:4460](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-4460) | [343:155](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-155) | [182:13060](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-13060) | [343:157](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-157) |
| music | `/fr/piano-chant` · `/en/piano-singing` | [182:5048](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-5048) | [343:159](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-159) | [182:13621](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-13621) | [343:161](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-161) |
| upcoming | `/fr/a-venir` · `/en/coming-soon` | [182:5380](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-5380) | [343:163](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-163) | [182:13926](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-13926) | [343:165](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-165) |
| contact | `/fr/contact` · `/en/contact` | [182:6342](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-6342) | [343:167](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-167) | [182:14778](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=182-14778) | [343:169](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=343-169) |

## Component and content mapping

| Figma | Source | Behavior |
|---|---|---|
| Header 79:309, Footer 80:572, chooser 263:14181 / 263:14207 | `src/components/shell/` | Phase 2 landmarks, language and theme behavior, mobile menu and native booking controls |
| Button 72:98, Link 74:50, icons 71:7 and 433:1100 | `src/components/controls/actions.tsx`, `src/components/Icon.tsx` | Phase 1 targets and semantic token bindings |
| Media 77:133, Signature word 108:1025, Location card 82:531, Info row 77:140 | `src/components/brand-pages/editorial.tsx` | Responsive images, labeled concept visuals, decorative signature words, pin and public venue facts |
| Service card 81:500, Activity card 81:548 | `src/components/brand-pages/discovery.tsx` | Native service links and in-page index, editorial cards, upcoming alert entries and directions |
| Menu row 77:134, Prestation card 103:650, Accordion item 105:1228 | `src/components/brand-pages/service-pages.tsx`, `editorial.tsx` | Dessert selection, treatment families, disclosure FAQ and concept gallery |
| Story chapter 108:1000, Value flip card 103:849 | `src/components/brand-pages/venue.tsx` | Story chapters and keyboard-operable value disclosures |
| Roles, layout, type and motion tokens, Locale 182:19753 | `src/styles/generated/figma.css`, `src/i18n/generated/` | Read-only exports. Shared confirmed labels use the Locale keys. Adapted editorial copy is authored in FR/EN pairs in the templates. |

The whole site uses **Cocody, Riviera Bonoumin, Abidjan**, including the map card, venue facts and English. The hours and telephone are the approved general public venue facts. Operational service availability is separate. Four dessert prices come from the reviewed export and carry the localized **Tarif à valider** status.

The Home, restaurant and beauty derivatives reuse approved local presentation artwork. Seven additional image pairs in `public/editorial/` are derived from existing media in the Nos univers reference. Each has a 480 px and a wider candidate. Dining and salon detail feed the galleries, wellness, stays and music feed the service index, and studio and vehicles feed the previews. Each image has a visible **Visuel généré / Generated visual** caption. There are no documentary images of the venue in this phase.

## Deliberate differences from the reference

- Existing header and footer use the accepted implementation at the approved commit. The public pages share real responsive DOM. The two compact Home layouts use the chooser, while 390 and 1440 expose both direct booking actions.
- Desktop and phone designs differ in paragraph spacing, localized wrapping and some block placement. There is no independent Figma export of all FR/EN and theme combinations. The comparison viewer pairs each rendered configuration with the saved source mode at the corresponding width. Figma exports for certain Édition 08 frames show only the clipped viewport. The component design context includes the rest of the layout.
- Incorporates D5 compact public fact rows and D10 styled per-letter signature motion. Meaningful heading text is available as a complete accessible string. The background signature word is decorative and suppressed from assistive technology.
- Existing artwork is treated as concept art. The three enquiry-led heroes use the Page 07 icon panels at 1440 and 390 px and the captioned Édition 08 artwork at 768 and 320 px. Verified descriptions replace unsupported copy about live service availability or payment.
- Keep the alert, enquiry, quote, booking, account and payment flows at the review-fixture boundary. Links resolve to labeled review pages; open contact forms and email signup fields wait for their implementation phase. The About values use native disclosures and a brief perspective reveal so the readable content stays accessible with reduced motion and JavaScript disabled.
- The venue map is a static schematic, with a native link to the supplied pin. The client still needs to verify the entrance pin before release.

## 2D motion

[Motion spec v1](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=88-8036) · [Signature interactions](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=118-5083)

Transforms and opacity use the existing duration and easing tokens. The Home image settles at 1.04 → 1 while in-flow sizing stays stable. Decorative signature letters enter in small staggered groups. Story chapter marks move with native scroll timelines where the browser supports them. Service imagery responds to hover and keyboard focus. The gallery uses a native dialog, explicit close and focus return; the inline disclosure remains accessible through its link. Normal navigation stays native, with a brief crossfade in browsers supporting same-origin view transitions. Reduced motion disables these animations and preserves the same content and actions. Video playback waits for approved playable media and captions.

## Evidence and review gate

Open `website/full-version/.evidence/p3/index.html` for the local comparison viewer and `coverage.csv` for the source/render register. `verify.log` records the suite and cold 4G checks. The public matrix checks the ten pages across all sixteen width/locale/theme combinations. The booking test uses ordinary real browser navigation with JavaScript and WebGL disabled. The separate gallery test checks keyboard focus return, native reduced motion and current-route theme continuity. Cold instrumentation uses the existing 4 Mbps / 1 Mbps / 120 ms profile. LHCI repeats each localized Home three times.

Chrome lab results cover local site behavior. Client-device 60 fps, one-frame feedback, field INP, a screen reader session, Safari and Firefox, operational concurrency and full-journey payload remain open. Later phases retain B1/B2 scope gates and B3 operational configuration. Launch still depends on client photo and copy clearance, verified contact and legal text, merchant onboarding and the client-owned domain, hosting and email plan. Review Phase 3 before building the booking engine.

## Phase 3B · Public completion

See the [A–I implementation plan](03b-implementation-plan.md) for source and state IDs, implementation paths and acceptance checks. Phase 3B starts at Claude’s `119fed4`. The corrected header, dropdowns and global reveal behavior are the baseline. The [preview implementation evidence](../../.evidence/p3b/) stays local.

- **Venue.** The full layout follows 117:3 and the mobile design context at 117:886. The five editorial chapters use verified activity and concept facts. CSS supplies the pinned visual, letter reveals, Vision tracking effect and value cards. The review monograms come from server-only team configuration. Only consented people render in production, including the chapter rail. The poster and bilingual video preparation state remain until the approved film arrives.
- **Sticky anchors.** The venue rail and in-page targets account for the accepted header's outer padding, controls and borders. A browser regression checks that the rail clears the header and the heading clears the rail at all four widths.
- **Hero stability.** The hero copy grid keeps its column width independent of the signature font's intrinsic size. A delayed-font regression reproduces the earlier 56 px Wellness image jump and checks that the image stays in place after the correction.
- **Services.** The catalogue generator reads the ignored private CSV locally. It publishes 70 beauty and eight wellness records with terms and lengths normalized. Four desserts remain on the restaurant menu. The private transformation log records every grouped variant, extracted duration and omitted dessert row. Price labels remain conditional, technical EN labels await editorial approval, and ambiguous source tiers are shown as length to confirm.
- **Contact and alerts.** Native server-action forms return review outcomes with no adapter storage or sending. The preview limiter is an interface with a pass-through implementation. Failure and duplicate scenarios use reserved test addresses. Two upcoming cards submit independently, with diagnostic outcomes only in the review adapter.
- **Stay and lessons.** The two-month calendar shares date logic and styles with the Phase 1 date picker. Links and native date fields submit date preferences only. The single and package lesson options lead to review enquiries.
- **Legal and navigation.** The verified identity and actual tab appearance storage are the only filled legal sections. Every open clause carries the client marker. The generated sitemap uses the requested domain and paired routes while the preview stays noindex. Booking, payment and account fixtures remain gated.

The connector confirmed the venue, beauty, wellness and lesson frame hierarchies before reaching the Figma seat quota. A later read-only retry recovered 31 reference renders, including the primary E–H pages. Some state, theme and width equivalents remain unavailable. The local comparisons use available references, the documented layout tokens, approved media and the requested content states. The supplied photographs for gallery and photographic service heroes are labelled generated concepts. The video and legal omissions are deliberate pending states. The stylesheet approximates the Vision tracking change with per-letter translations, and reduced motion switches value cards immediately.

The Phase 3B cold run sizes the JavaScript files requested by Chromium over the network, including preloads. It logs the compressed size of all declared scripts separately because Chromium skips the `nomodule` polyfill. The existing build-time shell check still counts the polyfill. The 180 KiB and 650 KiB caps are unchanged.

### Phase 3B refinement and walkthroughs

The review branch continues from `7d90e5b` in [draft PR 5](https://github.com/Jeff-2000/leCoinParadis/pull/5). The [private comparison viewer](../../.evidence/p3b/finish/index.html) pairs the implementation and the captured design references. Each walkthrough starts from visible page controls. Contact validation uses fictional addresses and the no-send, no-storage adapter.

| Route and state | Figma | Gap addressed | Acceptance check |
|---|---|---|---|
| Le lieu, 320–1440, anchors and motion | `117:3`, `118:1788`, `117:886`, `118:1379`, `117:170`, `117:389` | Replace percentage-based letter groups with five chapter-linked stages. Keep the rail below the site header and transition Vision tracking. | Each chapter advances the story word. The correct rail link is current after clicking or scrolling. Heading clears both sticky bars. |
| Le lieu, values and gallery, open and closed | `117:400`, `117:576` | Align the front and reverse hierarchy and use the two approved gallery crops plus the pending venue photography tile. | Native disclosure responds to pointer and keyboard. Gallery buttons and arrows switch images, Escape and Close return focus, and ordinary image links remain available without JavaScript. |
| Beauty catalogue, list, filters, detail and empty state | `182:1894`, `182:10573`, `115:841`, `115:2105`, `115:2555`, `182:2569`, `182:11537`, `262:13795`, `182:11025` | Replace the generic grid and filter header with desktop sidebar, compact search, audience tabs, family counts, length choices, illustrated catalogue cards, and a drawer or bottom sheet. | Search and filters use the URL and persist through reload, Back and locale switch. Variant selections are usable and closing returns focus. Direct detail shows the same treatment and variants. Empty results can be cleared. |
| Wellness catalogue, desktop grid, mobile rows and detail | `182:3677`, `182:12406`, `182:4041`, `182:12700` | Distinguish massage and jacuzzi, use compact mobile rows and restore the stacked mobile detail hierarchy. | All eight treatment links carry the selected name to the correct review enquiry. Conditional rates remain visible. Desktop filters and the mobile enquiry action remain usable. |
| Stay dates and review enquiry | `114:983`, `343:330` | Restore the split photo and calendar composition and the selection summary. | Two native calendars work with JavaScript off. Controls retain the date range across months. Invalid ranges can be cleared. The valid arrival and departure reach the review enquiry. |
| Piano and Chant, both options | `343:358`, `343:382` | Restore the split lesson composition using separate approved concept images. | Each single and package option reaches the review enquiry with the correct discipline and format. |
| Contact failure and successful retry | `182:31794`, `182:32101`, `259:27995`, `259:28261` | Walk the existing recovery flow in both languages. | Entered values remain after a simulated failure. Retrying with a fictional address shows the preview success state. |

The layouts prioritize the verified content and existing inquiry behavior where the reference shows sample prices, dates, payments, or availability. The catalogue omits internal references and sample deposit calculations. Stay summaries use selected dates and computed nights. The approved Singing concept from `343:382` is stored as local responsive WebP with its generated-visual caption. The source and browser states remain separate evidence where the exact language, theme, or width of a Figma state is unavailable.

### Waiting for the client

- Confirm the founders’ names and functions, and supply cleared portraits, biographies of about 40 words and written publication consent. Review cards show the client-confirmation chip and CP monograms.
- Supply the approved concept film, captions in both languages and transcripts. The page shows a labelled concept poster and preparation message meanwhile.
- Supply verified photographs of the venue. Existing concept visuals retain the visible bilingual generated caption.
- Approve prices, technical English treatment labels and ambiguous length tiers. Existing rates carry the validation label. Unpriced services and lesson options use an enquiry.
- Supply the final booking terms, privacy wording and legal clauses. Only verified identity and actual preference storage are filled.
- Confirm the entrance map pin for Cocody, Riviera Bonoumin, Abidjan. The preview links to the supplied pin.

### Private launch refinements · first review group

Jeff authorized this group for private review against the synchronized `105c399` baseline in [draft PR #10](https://github.com/Jeff-2000/leCoinParadis/pull/10).

| Review area | Implementation and acceptance |
|---|---|
| Le lieu | The split hero and five chapter links reference [117:80](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=117-80). The full-width [Vision band](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=117-389), numbered [values](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=117-400) and two-image [gallery](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S?node-id=117-576) use existing tokens. The gallery omits the empty reference slot. An existing labelled still accompanies the story. Compare FR and EN in both themes at 1440, 768, 390 and 320 px. Verify anchor clearance, keyboard and touch access, reduced motion and the native gallery link. |
| Contact map | OpenStreetMap uses the supplied `5.355662, -3.972913` pin. The map has a labelled load control and fixed space. It contacts its provider only on request and only when WebGL2 is available. Call and directions stay available independently. The preview Privacy and Cookies pages describe this behavior. Public map provider and content review remain release prerequisites. [Map embed reference](https://wiki.openstreetmap.org/wiki/Export#Embeddable_HTML) |
| Stay enquiry | Valid selections seed editable localized message text. Reversed and invalid date ranges are ignored. The date-range language link also works with JavaScript disabled. Test the December 16 to January 19 handoff, localized dates, reload and validation, and failure followed by a simulated retry. Message and contact fields never become URL query parameters. |
| My bookings | The desktop popover and the mobile disclosure reuse the existing account, guest and lesson destinations. Test keyboard entry, focus return, outside click, fit and 44 px targets. The existing landing link is the fallback when scripting or the private feature is unavailable. |

`tests/browser/launch-refinements.spec.ts` exercises the group. Local captures are under `.evidence/private-refinements/`. All transactions remain simulated, and the release and P14 gates remain pending.
