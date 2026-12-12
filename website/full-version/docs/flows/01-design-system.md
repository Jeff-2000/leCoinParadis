# 01 · Production design system

**Review surface** · [Local catalogue](http://127.0.0.1:3102/design) · [Controls](http://127.0.0.1:3102/design?section=controls) · [Content](http://127.0.0.1:3102/design?section=content) · [Booking](http://127.0.0.1:3102/design?section=booking) · [Motion](http://127.0.0.1:3102/design?section=motion)

12 December 2026 · Branch `flow/01-design-system` from the approved Phase 0 commit `6d3f995`. Jeff’s approval is required before Phase 2. The standalone specimens have no customer routes, persistence, production payment logic or 3D dependencies.

## Review locally

1. Run `pnpm build`, then `CP_DESIGN=1 pnpm start -p 3102`. The production route requires both a local host header and explicit opt-in. Bind to loopback only. Never set the flag on shared servers. The preview has no account authentication.
2. Start in French. Change the appearance between System, Light and Dark. Switch to English while editing a field or after changing a payment choice. Switch back. These controls operate in memory. The fixed-width iframe has its own example. FR/EN, appearance and fixed-width changes keep that example active. Returning to fluid restores its previous example.
3. Use Tab and Enter to open the treatment sheet and Escape to return. Select a date with arrow keys and change month with Page Up or Page Down. Try the guest count, range, payment method, status and remaining lesson controls. No funds move. Check reduced motion and replay under the other two tiers.
4. Run `pnpm verify`. For the private full matrix run `node scripts/compare.mjs` with the preview on port 3102. Set `PW_CHANNEL=chrome` for locally installed Chrome. Keep Figma renders in `.evidence/p1/refs/<id-id>.png` outside Git. The viewer opens at `.evidence/p1/index.html`. Select a viewport, language, theme and group, then a master. Use the full screenshot for context. The drawer comparison uses its open state.

## Source and implementation

[Page 01](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-2) includes [base icons](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-7), [additional icons](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1100) and [advanced components](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=434-1100). The [build specification](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=450-1414), [motion](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=88-8036) and [signature interactions](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=118-5083) govern behavior. All access was read-only.

- [Generated styles](../../src/styles/generated/figma.css) come from the existing 1,200-variable reviewed snapshot and [five local effect styles](../../scripts/figma/effects.json). Regenerate with `pnpm figma:generate`. Full, Lite and Reduced use the original durations and curves. Explicit reduction and OS reduction override animation. The signature uses a 900 ms reveal with 60 ms stagger, a 400 ms opacity-only Lite treatment and static Reduced text. Card flips use 500 ms. Glass is limited to chrome. Payment, prices and forms have opaque surfaces.
- [Font faces](../../src/styles/fonts.css) use local Latin variable files from Fontsource. [Cormorant Garamond](../../src/styles/fonts/Cormorant-Garamond-OFL.txt) uses 400/500/600 and italic 400. [DM Sans](../../src/styles/fonts/DM-Sans-OFL.txt) uses 400/500/600. Both are OFL 1.1. The 12 CP styles bind to Mobile, Tablet at 768 and Desktop at 1024. Browser comparisons use the generator's five-decimal precision for tracking.
- [Brand](../../src/components/controls/Brand.tsx) uses approved lockups. Editorial stills come from the existing generated glass, dining and beauty studies. Captions identify generated imagery. No new generation, room photographs or staff identities. Sample catalogue copy and operating details have no publication authority. The location is Cocody, Riviera Bonoumin, Abidjan.
- Customer-facing specimens use Locale slices and localized example labels. Section names, specimen controls and illustrative labels are private catalogue copy. Production page copy, the final catalogue of services, availability, tariffs, policies and release details retain their later approval gates.

## Acceptance and deliberate adaptations

| Audit | Implementation and how to check |
|---|---|
| D1 | Seven 44 px targets per week. At 320 the gallery uses the full width and removes column gaps. Check scroll width, focus, arrow movement and month rollover. |
| D2 | Three native radio options. ArrowRight changes the single selected sample. An account or live channel is unnecessary. |
| D3 | Unavailable dates and slots show a line through text, an accessible reason and disabled semantics. Date keys can reach a blocked day without selecting it. |
| D4 | CP/Small sample labels switch languages. Fixtures use unambiguous references and whole FCFA. |
| D5 | Info panels use the 12 px space role. |
| D6 | Choice card exposes image, icon, hover, focus, pressed, unavailable and selected modes. Test selection with Space. |
| D7 | Only pending status has the rotating dashed halo. Reduced motion removes animation. |
| D8 | Outcome views accept state. The Phase 4 server state machine must supply verified results. No real confirmation is implied. |
| D9 | The accordion button exposes expanded state and controls a named panel. Final legal content and account pages are deferred. |
| D10 | The signature groups individual letter spans into one accessible word. A decorative rendering can be hidden. |

## Evidence and limits

The catalogue covers 57 master families and 82 icon masters. The registry includes 200 child variant IDs. Structural coverage is per family. CSS states, optional slots and properties are exercised selectively. One source-mode Figma render per master is compared with the responsive browser specimens. A multi-variant master board and an individual rendered specimen have different bounds. Exact pixel parity for every property combination, separate Figma exports in all 16 modes, assistive technology, physical devices and cross-browser behavior remain unverified.

Local unit checks cover SVG geometry, bilingual message slices and 44 opaque semantic role pairs. Minimum text contrast measured 5.64:1 Light and 6.74:1 Dark. Minimum control contrast measured 4.81:1 Light and 4.04:1 Dark. Arbitrary photographic glass backdrops still need contextual review. Browser tests cover focus width and offset, disabled dates, modal focus return, language continuity, radios, theme, 44 px target candidates, reduced motion, panel widths and axe with WebGL off. Visual review corrected narrow navigation, clipped weekdays, desktop header wrapping, ticket perforation and credit indicators.

Local checks on 12 December 2026 passed 23 unit tests and 25 browser tests. The expanded comparison run captured 96 section views and 16 open drawer screenshots. Across those 96 views the checker found no serious or critical axe violations, horizontal page overflow, small target candidates or browser errors. All 192 rendered type samples matched the exported family, weight, style, size, line height and tracking. The production preview returned HTTP 404 with the opt-in off and for a foreign host, and 200 on the enabled loopback host. Initial fixture JS was 176,117 bytes gzipped against a 184,320 byte limit.

Phase 0 budget gates cover the two entry fixtures only. The production booking action, real images, cold-device frame rate, INP and future route budgets require their own flows. Production fees, services and the gated B1–B7 decisions remain unchanged.

See the [independent acceptance review](01-design-system-review.md) for corrected components and follow-up evidence.

## Figma-to-code registry

Each source link points to a master or set. Child IDs identify the original variants. Implementation links resolve to the defining module. The design route loads the three specimen groups on demand.

### Controls

| Source | Component and implementation | Variants and states |
|---|---|---|
| [79:309](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=79-309) Header | [Header](../../src/components/controls/navigation.tsx) | Width=Desktop, Surface=Glass (79:138) · Width=Desktop, Surface=Solid (79:180) · Width=Tablet, Surface=Glass (79:223) · Width=Tablet, Surface=Solid (79:245) · Width=Mobile, Surface=Glass (79:268) · Width=Mobile, Surface=Solid (79:288) |
| [80:572](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=80-572) Footer | [Footer](../../src/components/controls/navigation.tsx) | Width=Desktop (80:236) · Width=Tablet (80:348) · Width=Mobile (80:460) · Width=Mobile compact (444:1331) |
| [81:578](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=81-578) Mobile menu | [MobileMenu](../../src/components/controls/navigation.tsx) | Mobile menu (81:578) |
| [182:21051](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=182-21051) Footer hours | [FooterHours](../../src/components/controls/navigation.tsx) | Footer hours (182:21051) |
| [72:98](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=72-98) Button | [Button](../../src/components/controls/primitives.tsx) | Kind=Primary, State=Default (72:2) · Kind=Primary, State=Hover (72:6) · Kind=Primary, State=Focus (72:10) · Kind=Primary, State=Pressed (72:14) · Kind=Primary, State=Disabled (72:18) · Kind=Primary, State=Loading (72:22) · Kind=Secondary, State=Default (72:26) · Kind=Secondary, State=Hover (72:30) · Kind=Secondary, State=Focus (72:34) · Kind=Secondary, State=Pressed (72:38) · Kind=Secondary, State=Disabled (72:42) · Kind=Secondary, State=Loading (72:46) · Kind=Outline, State=Default (72:50) · Kind=Outline, State=Hover (72:54) · Kind=Outline, State=Focus (72:58) · Kind=Outline, State=Pressed (72:62) · Kind=Outline, State=Disabled (72:66) · Kind=Outline, State=Loading (72:70) · Kind=Glass, State=Default (72:74) · Kind=Glass, State=Hover (72:78) · Kind=Glass, State=Focus (72:82) · Kind=Glass, State=Pressed (72:86) · Kind=Glass, State=Disabled (72:90) · Kind=Glass, State=Loading (72:94) |
| [74:50](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=74-50) Link | [Link](../../src/components/controls/primitives.tsx) | Tone=Page, State=Default (74:26) · Tone=Page, State=Hover (74:30) · Tone=Page, State=Focus (74:34) · Tone=Footer, State=Default (74:38) · Tone=Footer, State=Hover (74:42) · Tone=Footer, State=Focus (74:46) |
| [74:63](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=74-63) Nav link | [NavLink](../../src/components/controls/primitives.tsx) | State=Default (74:51) · State=Hover (74:54) · State=Active (74:57) · State=Focus (74:60) |
| [74:112](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=74-112) Icon button | [IconButton](../../src/components/controls/primitives.tsx) | Surface=Glass, State=Default (74:94) · Surface=Glass, State=Focus (74:97) · Surface=Plain, State=Default (74:100) · Surface=Plain, State=Focus (74:103) · Surface=Inverse, State=Default (74:106) · Surface=Inverse, State=Focus (74:109) |
| [74:141](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=74-141) Language switch | [LanguageSwitch](../../src/components/controls/navigation.tsx) | Active=FR, State=Default (74:113) · Active=FR, State=Focus (74:120) · Active=EN, State=Default (74:127) · Active=EN, State=Focus (74:134) |
| [74:232](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=74-232) Appearance switch | [AppearanceSwitch](../../src/components/controls/navigation.tsx) | Value=Auto, State=Default (74:142) · Value=Auto, State=Focus (74:157) · Value=Clair, State=Default (74:172) · Value=Clair, State=Focus (74:187) · Value=Sombre, State=Default (74:202) · Value=Sombre, State=Focus (74:217) |
| [79:131](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=79-131) Appearance trigger | [AppearanceTrigger](../../src/components/controls/navigation.tsx) | Appearance trigger (79:131) |
| [77:114](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=77-114) Brand | [Brand](../../src/components/controls/Brand.tsx) | Size=Full (77:103) · Size=Mark (77:108) |
| [74:93](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=74-93) Chip | [Chip](../../src/components/controls/primitives.tsx) | Tone=Open (74:64) · Tone=Info (74:69) · Tone=Sample (74:74) · Tone=Generated (74:79) · Tone=Soon (74:84) · Tone=Selected (74:88) |
| [105:1201](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=105-1201) Filter chip | [FilterChip](../../src/components/controls/primitives.tsx) | State=Default (105:1127) · State=Selected (105:1165) · State=Focus (105:1198) |
| [105:1211](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=105-1211) Tab | [Tab](../../src/components/controls/primitives.tsx) | State=Default (105:1202) · State=Selected (105:1205) · State=Focus (105:1208) |
| [105:1126](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=105-1126) Search field | [SearchField](../../src/components/controls/primitives.tsx) | State=Default (105:1054) · State=Focus (105:1077) · State=Filled (105:1100) |
| [75:120](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-120) Field | [Field](../../src/components/controls/primitives.tsx) | State=Filled (75:99) · State=Error (75:105) · State=Disabled (75:114) |
| [75:87](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-87) Field/Default | [Field](../../src/components/controls/primitives.tsx) | Field/Default (75:87) |
| [75:93](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-93) Field/Focus | [Field](../../src/components/controls/primitives.tsx) | Field/Focus (75:93) |
| [108:1110](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=108-1110) Designer credit | [DesignerCredit](../../src/components/controls/navigation.tsx) | Width=Desktop (108:1026) · Width=Mobile (108:1068) |
| [103:760](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=103-760) Social link | [SocialLink](../../src/components/controls/navigation.tsx) | Style=Icon, Status=Linked (103:724) · Style=Icon, Status=Missing (103:729) · Style=Labeled, Status=Linked (103:734) · Style=Labeled, Status=Missing (103:740) · Style=On footer, Status=Linked (103:747) · Style=On footer, Status=Missing (103:753) · Style=Footer icon, Status=Linked (108:9323) · Style=Footer icon, Status=Missing (108:9328) |

### Content

| Source | Component and implementation | Variants and states |
|---|---|---|
| [77:133](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=77-133) Media | [Media](../../src/components/content/index.tsx) | Image=Accueil (77:115) · Image=Restaurant (77:121) · Image=Beaute (77:127) |
| [81:500](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=81-500) Service card | [ServiceCard](../../src/components/content/index.tsx) | Service=Restaurant, State=Default (81:386) · Service=Restaurant, State=Hover (81:404) · Service=Restaurant, State=Focus (81:422) · Service=Beauté, State=Default (81:440) · Service=Beauté, State=Hover (81:460) · Service=Beauté, State=Focus (81:480) |
| [81:548](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=81-548) Activity card | [ActivityCard](../../src/components/content/index.tsx) | Status=Open (81:501) · Status=Open music (81:519) · Status=Preparing (81:538) |
| [81:577](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=81-577) Service family row | [ServiceFamilyRow](../../src/components/content/index.tsx) | State=Default (81:549) · State=Revealed (81:557) · State=Focus (81:567) |
| [103:650](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=103-650) Prestation card | [PrestationCard](../../src/components/content/index.tsx) | Media=Image, State=Default (103:533) · Media=Image, State=Hover (103:552) · Media=Image, State=Focus (103:571) · Media=None, State=Default (103:590) · Media=None, State=Hover (103:610) · Media=None, State=Focus (103:630) |
| [103:723](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=103-723) Prestation row | [PrestationRow](../../src/components/content/index.tsx) | Thumb=Yes, State=Default, Size=Regular (103:651) · Thumb=Yes, State=Hover, Size=Regular (103:661) · Thumb=Yes, State=Focus, Size=Regular (103:671) · Thumb=No, State=Default, Size=Regular (103:681) · Thumb=No, State=Hover, Size=Regular (103:695) · Thumb=No, State=Focus, Size=Regular (103:709) · Thumb=Yes, State=Default, Size=Compact (115:3229) · Thumb=Yes, State=Hover, Size=Compact (115:3238) · Thumb=Yes, State=Focus, Size=Compact (115:3247) · Thumb=No, State=Default, Size=Compact (115:3256) · Thumb=No, State=Hover, Size=Compact (115:3269) · Thumb=No, State=Focus, Size=Compact (115:3282) |
| [108:977](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=108-977) Prestation drawer | [PrestationDrawer](../../src/components/content/index.tsx) | Size=Desktop (108:854) · Size=Mobile (108:915) |
| [108:1000](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=108-1000) Story chapter | [StoryChapter](../../src/components/content/index.tsx) | State=Past (108:978) · State=Current (108:985) · State=Next (108:993) |
| [103:790](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=103-790) Team card | [TeamCard](../../src/components/content/index.tsx) | Photo=No (103:761) · Photo=Yes (103:774) |
| [103:849](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=103-849) Value flip card | [ValueFlipCard](../../src/components/content/index.tsx) | Side=Front, State=Default (103:791) · Side=Front, State=Focus (103:805) · Side=Back, State=Default (103:819) · Side=Back, State=Focus (103:834) |
| [105:1228](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=105-1228) Accordion item | [AccordionItem](../../src/components/content/index.tsx) | State=Collapsed (105:1212) · State=Expanded (105:1217) · State=Focus (105:1223) |
| [108:853](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=108-853) Video block | [VideoBlock](../../src/components/content/index.tsx) | State=Placeholder (108:795) · State=Poster (108:810) · State=Playing (108:825) |
| [82:531](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=82-531) Location card | [LocationCard](../../src/components/content/index.tsx) | 82:532 Streets (schematic) • 82:540 Warm light • 82:541 Pin • 82:545 Label |
| [77:140](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=77-140) Info row | [InfoRow](../../src/components/content/index.tsx) | 77:141 Icon well • 77:145 Text |
| [77:134](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=77-134) Menu row | [MenuRow](../../src/components/content/index.tsx) | 77:135 Line • 77:139 Note |
| [108:1025](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=108-1025) Signature word | [SignatureWord](../../src/components/content/index.tsx) | Stage=Hidden (108:1001) · Stage=Revealing (108:1009) · Stage=Revealed (108:1017) |

### Booking

| Source | Component and implementation | Variants and states |
|---|---|---|
| [75:131](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-131) Date cell | [DateCell](../../src/components/booking/Calendar.tsx) | State=Default (75:121) · State=Today (75:123) · State=Selected (75:125) · State=Unavailable (75:127) · State=Focus (75:129) · State=RangeStart (105:620) · State=RangeEnd (105:622) · State=InRange (105:624) |
| [75:142](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-142) Time slot | [TimeSlot](../../src/components/booking/Calendar.tsx) | State=Default (75:132) · State=Selected (75:134) · State=Unavailable (75:138) · State=Focus (75:140) |
| [75:143](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-143) Party size stepper | [PartySizeStepper](../../src/components/booking/Calendar.tsx) | Controlled value and limits with localized guest count and disabled bounds. |
| [75:243](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=75-243) Booking steps | [BookingSteps](../../src/components/booking/Patterns.tsx) | Step=1 (75:157) · Step=2 (75:177) · Step=3 (75:198) · Step=4 (75:220) |
| [77:148](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=77-148) Booking summary | [BookingSummary](../../src/components/booking/Patterns.tsx) | D4 + D5. Localized sample marker, supplied amounts and dynamic information rows. |
| [77:233](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=77-233) Payment status | [PaymentStatus](../../src/components/booking/Patterns.tsx) | Status=Pending (77:189) · Status=Failed (77:197) · Status=Expired (77:206) · Status=Review (77:215) · Status=Confirmed (77:224) |
| [105:1053](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=105-1053) Date picker | [DatePicker](../../src/components/booking/Calendar.tsx) | Type=Single (105:626) · Type=Date and time (105:719) · Type=Range (105:828) · Type=Month view (105:1018) · Type=Range mobile (114:2718) |
| [181:1122](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=181-1122) Logo/Visa | [PaymentLogo](../../src/components/booking/Patterns.tsx) | Visa 2021 project SVG. Payment marks are illustrative only. |
| [181:1127](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=181-1127) Logo/Mastercard | [PaymentLogo](../../src/components/booking/Patterns.tsx) | Mastercard 2019 project SVG with intrinsic viewBox added for scaling. |
| [181:1134](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=181-1134) Logo/Orange Money | [PaymentLogo](../../src/components/booking/Patterns.tsx) | SVG from Figma master. |
| [181:1136](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=181-1136) Logo/Wave | [PaymentLogo](../../src/components/booking/Patterns.tsx) | Source PNG from Figma master. |
| [181:1207](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=181-1207) Payment option | [PaymentOption](../../src/components/booking/Patterns.tsx) | Method=Carte bancaire, State=Default (181:1137) · Method=Carte bancaire, State=Selected (181:1151) · Method=Wave, State=Default (181:1165) · Method=Wave, State=Selected (181:1173) · Method=Orange Money, State=Default (181:1181) · Method=Orange Money, State=Selected (181:1194) |
| [434:1199](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=434-1199) CP / Choice card | [ChoiceCard](../../src/components/booking/Patterns.tsx) | Media=Image, State=Default (434:1101) · Media=Image, State=Hover (434:1111) · Media=Image, State=Selected (434:1121) · Media=Image, State=Unavailable (434:1132) · Media=Icon, State=Default (434:1142) · Media=Icon, State=Hover (434:1156) · Media=Icon, State=Selected (434:1170) · Media=Icon, State=Unavailable (434:1185) |
| [434:1265](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=434-1265) CP / Status hero | [StatusHero](../../src/components/booking/Patterns.tsx) | Tone=Success (434:1202) · Tone=Pending (434:1214) · Tone=Warning (434:1225) · Tone=Error (434:1237) · Tone=Info (434:1253) |
| [434:1311](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=434-1311) CP / Credit meter | [CreditMeter](../../src/components/booking/Patterns.tsx) | Restants=4 (434:1266) · Restants=3 (434:1275) · Restants=2 (434:1284) · Restants=1 (434:1293) · Restants=0 (434:1302) |
| [435:1167](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=435-1167) CP / Timeline step | [TimelineStep](../../src/components/booking/Patterns.tsx) | State=Done (435:1135) · State=Current (435:1144) · State=Upcoming (435:1152) · State=Issue (435:1159) |
| [435:1168](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=435-1168) CP / Timeline | [Timeline](../../src/components/booking/Patterns.tsx) | Ordered chronology. Quote example with four steps. |
| [435:1353](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=435-1353) CP / Ticket | [Ticket](../../src/components/booking/Patterns.tsx) | Status=Confirmed (435:1204) · Status=Pending (435:1251) · Status=Closed (435:1302) |
| [388:23066](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=388-23066) CP / Next visit | [NextVisit](../../src/components/booking/Patterns.tsx) | Configurable service, details and contextual actions. |
| [388:23115](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=388-23115) CP / Account tile | [AccountTile](../../src/components/booking/Patterns.tsx) | Icon, title, detail and keyboard-accessible destination. |

### Icons

[Icon](../../src/components/Icon.tsx) uses each unmodified vector as an alpha mask. The parent supplies the role colour. Use a label when the icon conveys meaning on its own. Buttons have their own accessible names.

| Master | Vector |
|---|---|
| [71:10](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-10) | [arrow-right](../../public/icons/arrow-right.svg) |
| [71:13](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-13) | [arrow-left](../../public/icons/arrow-left.svg) |
| [71:16](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-16) | [arrow-up-right](../../public/icons/arrow-up-right.svg) |
| [71:19](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-19) | [chevron-down](../../public/icons/chevron-down.svg) |
| [71:22](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-22) | [chevron-right](../../public/icons/chevron-right.svg) |
| [71:25](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-25) | [chevron-left](../../public/icons/chevron-left.svg) |
| [71:28](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-28) | [menu](../../public/icons/menu.svg) |
| [71:31](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-31) | [close](../../public/icons/close.svg) |
| [71:35](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-35) | [calendar](../../public/icons/calendar.svg) |
| [71:39](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-39) | [clock](../../public/icons/clock.svg) |
| [71:44](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-44) | [users](../../public/icons/users.svg) |
| [71:48](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-48) | [map-pin](../../public/icons/map-pin.svg) |
| [71:52](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-52) | [directions](../../public/icons/directions.svg) |
| [71:55](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-55) | [phone](../../public/icons/phone.svg) |
| [71:59](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-59) | [message](../../public/icons/message.svg) |
| [71:63](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-63) | [mail](../../public/icons/mail.svg) |
| [71:67](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-67) | [globe](../../public/icons/globe.svg) |
| [71:71](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-71) | [sun](../../public/icons/sun.svg) |
| [71:74](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-74) | [moon](../../public/icons/moon.svg) |
| [71:78](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-78) | [monitor](../../public/icons/monitor.svg) |
| [71:81](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-81) | [check](../../public/icons/check.svg) |
| [71:85](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-85) | [check-circle](../../public/icons/check-circle.svg) |
| [71:89](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-89) | [alert](../../public/icons/alert.svg) |
| [71:93](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-93) | [info](../../public/icons/info.svg) |
| [71:96](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-96) | [hourglass](../../public/icons/hourglass.svg) |
| [71:100](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-100) | [card](../../public/icons/card.svg) |
| [71:104](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-104) | [lock](../../public/icons/lock.svg) |
| [71:107](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-107) | [utensils](../../public/icons/utensils.svg) |
| [71:112](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-112) | [scissors](../../public/icons/scissors.svg) |
| [71:116](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-116) | [sparkle](../../public/icons/sparkle.svg) |
| [71:120](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-120) | [leaf](../../public/icons/leaf.svg) |
| [71:124](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-124) | [bed](../../public/icons/bed.svg) |
| [71:129](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-129) | [music](../../public/icons/music.svg) |
| [71:132](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-132) | [external](../../public/icons/external.svg) |
| [71:135](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-135) | [plus](../../public/icons/plus.svg) |
| [71:138](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-138) | [minus](../../public/icons/minus.svg) |
| [71:142](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-142) | [door](../../public/icons/door.svg) |
| [71:145](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=71-145) | [shirt](../../public/icons/shirt.svg) |
| [102:535](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-535) | [facebook](../../public/icons/facebook.svg) |
| [102:540](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-540) | [instagram](../../public/icons/instagram.svg) |
| [102:545](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-545) | [linkedin](../../public/icons/linkedin.svg) |
| [102:549](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-549) | [youtube](../../public/icons/youtube.svg) |
| [102:552](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-552) | [tiktok](../../public/icons/tiktok.svg) |
| [102:556](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-556) | [whatsapp](../../public/icons/whatsapp.svg) |
| [102:560](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-560) | [github](../../public/icons/github.svg) |
| [102:565](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-565) | [x](../../public/icons/x.svg) |
| [102:573](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-573) | [play](../../public/icons/play.svg) |
| [102:577](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-577) | [search](../../public/icons/search.svg) |
| [102:580](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-580) | [sliders](../../public/icons/sliders.svg) |
| [102:587](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-587) | [flip](../../public/icons/flip.svg) |
| [102:597](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-597) | [captions](../../public/icons/captions.svg) |
| [102:601](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-601) | [volume](../../public/icons/volume.svg) |
| [102:605](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-605) | [cube](../../public/icons/cube.svg) |
| [102:608](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-608) | [heart](../../public/icons/heart.svg) |
| [102:612](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-612) | [gem](../../public/icons/gem.svg) |
| [102:616](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-616) | [compass](../../public/icons/compass.svg) |
| [102:620](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-620) | [mic](../../public/icons/mic.svg) |
| [102:625](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-625) | [car](../../public/icons/car.svg) |
| [102:633](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-633) | [image](../../public/icons/image.svg) |
| [102:636](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=102-636) | [quote](../../public/icons/quote.svg) |
| [433:1105](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1105) | [lotus](../../public/icons/lotus.svg) |
| [433:1110](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1110) | [waves](../../public/icons/waves.svg) |
| [433:1117](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1117) | [piano](../../public/icons/piano.svg) |
| [433:1122](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1122) | [polish](../../public/icons/polish.svg) |
| [433:1130](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1130) | [comb](../../public/icons/comb.svg) |
| [433:1136](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1136) | [receipt](../../public/icons/receipt.svg) |
| [433:1140](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1140) | [wallet](../../public/icons/wallet.svg) |
| [433:1146](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1146) | [key](../../public/icons/key.svg) |
| [433:1152](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1152) | [refresh](../../public/icons/refresh.svg) |
| [433:1156](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1156) | [shield-check](../../public/icons/shield-check.svg) |
| [433:1162](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1162) | [ticket](../../public/icons/ticket.svg) |
| [433:1165](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1165) | [star](../../public/icons/star.svg) |
| [433:1172](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1172) | [gift](../../public/icons/gift.svg) |
| [433:1178](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1178) | [document](../../public/icons/document.svg) |
| [433:1182](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1182) | [link](../../public/icons/link.svg) |
| [433:1187](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1187) | [log-out](../../public/icons/log-out.svg) |
| [433:1191](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1191) | [bell](../../public/icons/bell.svg) |
| [433:1195](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1195) | [user](../../public/icons/user.svg) |
| [433:1202](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1202) | [calendar-check](../../public/icons/calendar-check.svg) |
| [433:1210](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1210) | [calendar-x](../../public/icons/calendar-x.svg) |
| [433:1216](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1216) | [cocktail](../../public/icons/cocktail.svg) |
| [433:1221](https://www.figma.com/design/XDsvOkKO5p01VnQn01GS1S/?node-id=433-1221) | [history](../../public/icons/history.svg) |
