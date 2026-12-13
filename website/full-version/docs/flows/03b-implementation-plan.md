# Phase 3B implementation plan

Base is the fetched Claude branch at `119fed4`. Preserve the existing header, dropdowns, signature and reveal behavior. The shared script is minified before building and compared with its source. Confirmed reference IDs and private evidence stay in the handoff. The Figma connector hit its seat quota during read-only inspection. When a reference cannot be opened, use the confirmed hierarchy, available reference render and written brief, and mark parity unverified.

| Item | Main reference and variants | Code | Acceptance |
|---|---|---|---|
| A · Venue | 117:3 with 118:1788, 117:886, 118:1379, 118:1130, 118:2841 and sections 117:80–601 | `brand-pages/venue.tsx`, venue CSS, team and video config, progressive controls | Rail, five chapters, founder consent, flip cards, gallery and native fallback |
| B · Beauty catalogue | 182:1894, 182:10573, 115:2555, 115:841, 115:2105, 182:2569, 182:11537, 262:13795, 262:14143, 182:11025 | `scripts/catalogue`, catalogue JSON and server route components | Source sanitization, grouping, URL filters, sort, direct details and focus return |
| C · Wellness catalogue | 182:3677, 182:4041, 182:12406, 182:12700, 116:1447, 116:968, 343:150, 343:290–306 | Shared catalogue and wellness data | Same catalogue coverage, availability request destination only |
| E · Contact | 182:6342, 182:14778, form variants 182:31591–32101, 259:27883–28261 and 343:214–238 | Contact layout, server action and review adapter | Validation, pending, failure/retry, confirmation, zero writes and native POST |
| F · Upcoming | 182:5380, 343:242–262, 343:266–286 | Upcoming cards and alert routes using shared form adapter | Two consent forms, invalid, duplicate, failure and done, hover/focus signature |
| H · Existing pages | 182:611, 112:4, 86:3180, 182:1530, 86:2149, 85:1749 | Discovery and service compositions | URL filters/counts, 11 beauty families, four verified desserts, three steps, photo heroes |
| D · Stays and lessons | 114:983, 343:330, 343:358, 343:382 | Stay request calendar and lesson server pages | Two months, native date fallback, rates gated, single and package choices |
| G · Legal | 343:542, 343:546, 343:550, 343:554 | Shared legal layout | Localized contents, print, verified identity and storage statement |
| I · Navigation | Public route pairs and approved shell | Shared route map, sitemap, metadata and handoff | Reachability, route parity, noindex and only booking destinations show review fixtures |

Verify at the four requested widths, both languages and themes, plus adjacent breakpoint checks. Run keyboard, normal and reduced motion, JavaScript-off, WebGL-off, axe, cold 4G and the complete verification suite. Commit A, B, C, E, F, H, D, G and I in order before the draft against the Claude branch.
