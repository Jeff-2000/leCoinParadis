# Le Coin Paradis · Application

Run in this directory with Node 24 and pnpm 10.34.10. Phase 3B public pages are approved at `530708b`. The server-side booking foundation is a Phase 4 review unit.

## Local checks

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium
pnpm dev
```

For a production-build check, stop the development server and run `pnpm verify`. This runs drift detection, Prisma client generation, ESLint, strict TypeScript, Vitest, PostgreSQL integration tests, the production build, gzip checks, Playwright with axe and Lighthouse CI. Local browser servers bind to loopback on ports 3100 and 3101. On machines with a system Chrome, use `PW_CHANNEL=chrome` and set `CHROME_PATH` to the Chrome executable. CI uses Chromium for Playwright and Chrome for Lighthouse.

Run `pnpm db:generate && pnpm test:booking` for the booking tests alone. The test runner starts a disposable local PostgreSQL cluster and needs the local `initdb`, `pg_ctl` and `createdb` binaries. GitHub Actions uses an ephemeral PostgreSQL 18 service. See [the Phase 4 booking-engine handoff](docs/flows/04-booking-engine.md) for setup, the method matrix, and staff reconciliation.

- Open the [Phase 1 component registry](docs/flows/01-design-system.md). After a build, use `CP_DESIGN=1 pnpm start -p 3102` and visit [the local catalogue](http://127.0.0.1:3102/design). Keep the flag out of deployment environments.
- See [Phase 0 checks](docs/flows/00-setup.md) for evidence and scope.
- Review CI and the PR before beginning the next phase. The repository root is shared with private business documents. Stage individual application and workflow files only.
- The location is Cocody, Riviera Bonoumin, Abidjan. Treat all extracted rates, hours, methods, receipts and availability as display examples. Use only approved settings for future operational paths. Never show an unverified rate without its localized validation label.

## Read-only Figma refresh

The source is a reviewed, sanitized subset of the seven approved Figma collections and CP text styles. Exclude legacy and prototype state collections. Do not pass private documents or client data to the repository.

1. Start with an empty ignored `raw-export/` directory. Run `node scripts/figma/pull.mjs`. Through the authorized read-only Figma MCP session, run the generated collections and type-ID queries. Save only the returned JSON values under the same basenames with a .json extension in that directory.
2. Run the script again. Read the numbered variable batches and styles in the same manner. Rerun to assemble the candidate. Every variable ID and its order must match. No writes to Figma occur.
3. Review the ignored candidate for personal information, source completeness, corrected address, legal and phone parameters, aliases, type styles and translations. Never auto-promote a remote response. Only replace `scripts/figma/reviewed.json` after reviewing the diff. The candidate and raw responses stay outside Git.
4. Run `pnpm figma:generate`, inspect CSS and FR/EN diffs, then `pnpm figma:check`. CI checks deterministic output against the approved snapshot. Live source changes require a fresh pull. UI flags stay separate from string keys. The four variable modes for theme and language are independent.
5. Generated names use the cp prefix. Numeric spacing and focus width use Space & Radius. Legacy-named stroke and space roles within Roles use the role prefix to avoid collisions. Use the shared target property for the 44 px minimum. System color applies before first paint. The html data-theme attribute accepts light and dark. Theme controls and consent-aware persistence belong to the shell phase.

## Boundaries

The Fake provider supports simulated credit/debit card, Wave and Orange Money. The booking test engine stores synthetic transactions in PostgreSQL and uses them as server-side evidence. Phase 4 exercises ownership, inventory, and the booking state machine in tests. Public booking and payment destinations remain review fixtures. Merchant integration, callback authentication against a future provider, real notifications, and refund execution require later approval.

Treat compressed build estimates and browser transfers separately. The budget check reads emitted script and stylesheet references for both setup routes. Browser tests measure cold entry over 4 Mbps down, 1 Mbps up and 120 ms latency. Lighthouse runs three passes per locale and uses the worst result for each configured limit. Reports are local or CI artifacts. Extend route coverage and media, booking and journey measurements as those resources become available. No release is authorized.
