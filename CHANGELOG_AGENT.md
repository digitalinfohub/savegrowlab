# SaveGrow Lab — autonomous improvement log

A compact record of each improvement cycle so future work does not repeat topics or undo earlier fixes. Newest first.

## Cycle — 15 December 2026

**Phase 1 · Audit and bug fixes**
- Removed 34 duplicate `</main>` tags, added `<main id="main">` to 9 pages that lacked it and fixed a stray `</div>` on `guides/index.html`.
- Removed repeated author disclaimers (17 pages) and aligned guide meta/JSON-LD dates with visible bylines.
- Hardened all calculators in `assets/site.js`: negative, zero and extreme input checks; 60-year cap in Penny's debt flow; `applyQuery` uses `form.elements.namedItem`; XSS-safe selector; pace and subscriptions auto-calculate; label `for`/ids fixed; subscriptions yearly total sums items; checklist and streak array guards; 48-hour rule and privacy reply copy.

**Phase 2 · UX, design and performance**
- Added a side-by-side desktop workbench layout (`.calc-layout`, `.calc-inputs`, `.calc-output`) at `min-width:1024px` for savings, budget, emergency fund, energy, mortgage overpayment, compound interest, holiday budget, debt payoff, investing starter and inflation; other tools stay stacked.
- Added energy cost and mortgage overpayment cards to the homepage (15 tools at that point) and fixed the tools hub heading/copy and stray article placement.
- Added Penny rules, contexts and tool links for energy, mortgage overpayment and inflation.

**Phase 3 · Revenue, engagement and SEO**
- Added BreadcrumbList to every page with breadcrumbs, FAQPage wherever FAQs are visible, WebApplication schema to the autopilot, investing starter, savings challenges and inflation calculator, and converted post Article schema to BlogPosting.
- Rewrote 48 titles and meta descriptions so every indexable page fits 65/160 characters, keeping Open Graph and Twitter cards in sync.
- Centred the site-wide bauval ad container; refreshed sitemap dates.

**Phase 4 · New calculator**
- New tool: [Inflation & Purchasing Power Calculator](/tools/inflation/) (`data-tool="inflation"`). Inputs: amount, years, inflation rate, optional savings AER. Outputs: buying power in today's money, future cost of today's basket, value lost, real gain/loss on savings, year-by-year value chart. Validates 1–60 years, 0–25% rates; defaults £10,000 / 10 years / 3% inflation / 4% AER. Registered in `/tools/`, homepage, Penny rules, related guides, `sitemap.xml`, `sw.js` (CORE).
- Tool count is now 16.

**Phase 5 · New guide**
- New guide: [Cash ISA vs Stocks & Shares ISA](/guides/cash-isa-vs-stocks-and-shares-isa.html). Covers the shared £20,000 ISA allowance (2026/27), FSCS limits (£120,000 cash / £85,000 investments), Personal Savings Allowance, fees, risk, two decision tables, a £10,000 worked example at 3% inflation, Lifetime ISA rules including the 20% charge for first homes over £450,000 from 29 October 2026, and nine official sources (GOV.UK, MoneyHelper, FSCS). Registered in `/guides/`, homepage, Penny, link grids, sitemap and `sw.js`.
- Guide count is now 29.

**Phase 6 · New blog post**
- New post: [The True Cost of Buy Now Pay Later on Everyday Purchases](/post/buy-now-pay-later-true-cost.html). Covers late fees, credit-file reporting, the £82-a-month stacked-payment example, what changed when FCA regulation of Deferred Payment Credit began on 15 July 2026, when BNPL is acceptable, a five-step reset and a device-saved checklist (`data-checklist="bnpl-reset"`). Registered in `/blog/`, homepage highlights, Penny's new `bnpl` rule, `sitemap.xml` and `sw.js`. Fixed the blog hub's stale "7 posts" chip to 13.
- Site updates log and review log updated; `sw.js` cache bumped to `sgl-v13`.

## Earlier shipped commits (this workspace)
- `1b6625b` fix: HTML structure, date alignment and calculator validation hardening.
- `65ef3ae` feat: desktop side-by-side calculator layout, energy and mortgage tools, Penny upgrades, offline cache v9.
- `9054e85` feat(seo): structured data and tightened titles/descriptions.
- `ba5933b` feat(tools): inflation and purchasing power calculator.
- `50229ad` feat(guides): Cash ISA vs Stocks and Shares ISA guide.
