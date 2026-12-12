# 00 · Setup review

**Scope** · No client screen in this phase. Root redirects to /fr. The two temporary fixtures /fr and /en test server-rendered language, theme, focus and budgets. They share no acceptance claim with the two approved Home pages. No catalogue, booking flow, customer records or real payments.

| Reference | Application |
|---|---|
| Sitemap 23:175 | Preserve routes, states and dialog distinctions from the first flow onward. |
| System 71:2 | Reviewed variable and text-style snapshot. Control target minimum raised from desktop 40 to 44 px per build spec. |
| Pass 4 450:1414 | Current source for focus, localization and reflow. The historical 265:1100 did not resolve. |
| Brand 182:2 and transactions 342:7 | Read-only. Future brand desktop and phone use 07, tablet and narrow use 08. All transaction widths use 08. |

## Reproduced locally · 12 December 2026

Node 24.1.0, pnpm 10.34.10, Next.js 16.5.1, macOS Chrome 158. Local production build on loopback. The source archive, business documents, raw responses, user assets and local reports are excluded from Git.

| Check | Evidence |
|---|---|
| Snapshot | 1,200 variables including 1,040 FR/EN message pairs and four non-string Locale controls. Twelve CP type styles. Reassembled the read-only batches and compared with the reviewed snapshot byte for byte. |
| Static quality | Frozen install, generation drift check, lint, strict type check and optimized build passed. No known production vulnerabilities reported by pnpm audit. ESLint 9 emitted an end-of-support warning and five indirect deprecation warnings occurred during installation. |
| Unit | 19 passed including price validation, fixture half-up, declined and expired payments, repeat attempts, drift and forced budget failure. |
| Browser | 19 passed. Sixteen combinations of 320, 390, 768, 1440 × FR and EN × Light and Dark, with reduced motion and WebGL disabled. Verified focus, keyboard, minimum hit area, no horizontal overflow and zero serious or critical axe violations. One no-JS language check and two cold transfer checks. |
| Gzip build guard | 175,981 bytes of JS per entry against 184,320. Static HTML, CSS and JS at most 180,688 bytes against 665,600. This conservative estimate counts referenced chunks. |
| Browser transfer | JS 138,008 bytes. Total 143,882 FR and 143,870 EN. Emulated cold 4,000/1,000 kbps and 120 ms latency. |
| Lighthouse CI | Three runs per locale at the test profile. FR LCP 661, 349, 380 ms. EN LCP 367, 333, 335 ms. CLS 0 and 100 performance and accessibility scores on all six runs. Worst script transfer 138,572 bytes, worst total 144,727 bytes. Reports stored locally. |

The first axe run flagged the missing document title. The localized title fixed it before the complete browser suite. Source location wording was corrected in ten pairs. Sensitive business contact and legal fields use interpolation parameters. Per-language labels are distinct. Rates in message fixtures never establish live pricing.

## Still open

No actual hero, booking action, journey, WebGL performance, hardware frame pacing, field INP, persisted preferences or final font comparison has been measured. Test those on the first applicable implementation. Commission no external services during setup. Expanded scope requires change control. Wellness remains enquiry-only. Hold duration, pricing, resource policy and half-up rounding remain proposals for live use. The fake adapter simulates settlement without authorizing confirmation. No provider onboarding or hosting decision is implied.

Keep Phase 1 on hold for Jeff. Future audit tests include non-overlapping calendar targets, unavailable reasons, payment radio selection, localized sample labels, 12 px panel gaps, all Choice card states, a reduced-motion pending halo, authoritative booking outcomes, legal accordions and accessible signature words.
