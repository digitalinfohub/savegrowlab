# SaveGrow Lab — autonomous improvement log

A compact record of each improvement cycle so future work does not repeat topics or undo earlier fixes. Newest first.

## Monthly Budget Dashboard recommendation page — 20 December 2026

- Added `monthly-budget-dashboard.html`, a standalone recommendation page for the Monthly Budget Dashboard – Income & Expense Tracker (Excel and Google Sheets). It follows the existing article template, shows an affiliate disclosure near the top, and uses the exact Gumroad affiliate link with `rel="noopener noreferrer sponsored"` and `target="_blank"`. The page describes only the tool’s general purpose and format: no price, rating, test result or performance claim.
- Updated the About page, editorial standards, privacy policy, terms and contact page to explain affiliate links, the Gumroad external link and the continuing separation from advertising and editorial. Refined wording about recommending products to cover regulated financial products, not general budgeting tools. Fixed the terms advertising section to name both ad networks. Corrected the privacy note to match `rel="noreferrer"` and added a new-tab cue to the CTA. Updated dates to 20 December 2026.
- Linked the page from `/budget/` and `/guides/budgeting-guide-uk.html`, added it to `sitemap.xml`, and recorded the change on `updates.html`.
- Added a clearly labelled affiliate recommendation block to the 74 other rendered pages (73 promo pages before the Digital Infohub promo, plus `404.html`). Every rendered page now carries the exact Gumroad link with `rel="noopener noreferrer sponsored"` and `target="_blank"`; the recommendation page keeps its own CTA. The 11 instant-redirect stubs were left untouched. Each block has a point-of-use affiliate disclosure, a new-tab cue and a link to the recommendation page.
- Shortened the CTA label to “Get the tracker on Gumroad” on all 75 pages to stop cramping at 700–767px, and added a `.sr-only` “(opens in a new tab)” cue inside every affiliate anchor.
- Adjusted About and editorial-standards wording from “disclosure near the top” to “next to the link or near the top” to match the sitewide block, and aligned the privacy policy wording to say pages on the site contain affiliate links.
- No changes to navigation, CSS, JS or the service worker.

## Ad networks named on editorial standards and home FAQ — 16 December 2026

- Replaced the single-network funding line on `editorial-standards.html` with the two-network wording used on the About page, footer and privacy policy: Google AdSense (with its consent message) and a second network serving ads from bauval.org, with a link to the privacy policy advertising section. Updated the visible date and `dateModified` to 16 December 2026.
- Updated the home page FAQ answer in both visible text and FAQPage JSON-LD to name both networks and link to the privacy policy advertising section. Updated the home page “Last updated” date to 16 December 2026.
- Added the editorial standards and home FAQ change to `updates.html`.

## Funding note corrected on About page — 16 December 2026

- Replaced the About page line saying SaveGrow Lab uses no other advertising network with the two-network wording used in the footer and privacy policy: Google AdSense plus a second network that serves ads from bauval.org, with a link to the privacy policy advertising section. Updated the visible date and `dateModified` to 16 December 2026.
- Added a matching entry to `updates.html` and its date.
- Checked the live site on savegrowlab.co.uk: homepage, About, privacy policy, credit-score guide and 404 page, plus `assets/site.css` and `sw.js`, confirm the Digital Infohub footer credit and promo are deployed; the 404 page has the credit and no promo.

## Digital Infohub credit and publisher promo — 16 December 2026

- Made the publisher credit explicit in the footer on all 74 content pages: the brand column has a “A site by Digital Infohub” badge linking to digitalinfohub.net, and the copyright line now reads “SaveGrow Lab is made and published by Digital Infohub” with a link. The 11 old redirect stubs were left untouched.
- Added a Digital Infohub promo block at the end of every content page except the 404 page (73 pages): a “From our publisher, Digital Infohub” kicker, a heading and paragraph describing digitalinfohub.net (free browser tools, software, plain-language tech guides, games, VR spaces, live market prices, tech/science/finance/world news and the Digi AI guide; no account, no paywall), a “Visit Digital Infohub” button and four short feature cards. Styles use the existing green palette and are responsive in two columns from 820px.
- Linked existing “published/operated by Digital Infohub” mentions on the about, editorial standards, privacy policy and terms pages to digitalinfohub.net. Service worker cache bumped to `sgl-v24`.
- Checked with the tax figure checker, `node --check sw.js` and a browser check of the footer and promo on desktop and mobile.

## Animated Penny assistant — 16 December 2026

- Replaced the floating “Ask Penny” pill with an animated penny-coin character drawn as inline SVG (face, arms, legs, “1p” and a small Penny tag). It idles, blinks and waves, and waddles and steps while travelling.
- Penny roams between safe spots around the viewport and pauses while hovered, keyboard-focused, on a hidden tab, during nudges or chat, or with reduced motion enabled. Spots and bubble placement use the measured tab bar and viewport, so the coin and bubble stay clear of the tab bar on short landscape screens and inside the viewport on mobile.
- Her speech bubble has a “Penny says” tab, a polite live region, a real “Ask Penny” button and a quiet button. It cycles short page-aware lines (including the take-home, energy, inflation, mortgage overpayment and money health check pages, with a fallback to the page context prompt), opens the chat on click, and can be quieted for the visit (`sg_penny_quiet`); the coin stays available.
- Chat header avatars now use the same coin character. Opening the chat hides the roamer (`penny-open`, including hidden from keyboard focus) and closing it restores focus and roaming.
- Verified with `node --check` and browser checks on desktop, mobile and 568×320 landscape: greeting bubble, roaming between spots with in-viewport bubbles clear of the tab bar, tool-page lines, keyboard and pointer chat open/close with roaming resumed, quiet toggle and reload persistence, nudge hiding and non-focusable state, assistant page without a roamer, reduced-motion lock and no page errors. Service worker cache bumped to `sgl-v23`.

## Tax figures centralised in page text and FAQ data — 16 December 2026

- Completed the label pass on the remaining hard-coded statutory figures and tax years: Personal Savings Allowance and starting-rate figures in the compound interest, emergency fund and inflation pages; the ISA/LISA wrapper table on the investing page; the Lifetime ISA overview bullet in the house-deposit guide; the trading allowance card on the pay-rise script; the `Figures checked` date on the inflation tool; and the remaining source-line and FAQ values in the ISA and student loan guides.
- Added new module fields for the cancelled £12,000 cash ISA limit, Plan 2 interest bands, cap and cap date, and derived `nextYear`, `starts`, `ends`, `nextStarts`, `future.from`, `carryForwardYears` and `marriageAllowance.backdateStart` from `year` and `backdateYears` instead of storing tax years and boundaries by hand.
- Extended `scripts/check-tax-figures.js`: FAQPage JSON-LD must match the visible FAQ after whitespace and punctuation normalisation (59 pages, 260 questions); labels must contain plain text only; unlabelled tax years in page body text fail the check (historical entries in `updates.html` are skipped); every title/description/og/twitter copy on the take-home, student loan, tax-year-end, energy and side-income pages is tied to module values, as is non-FAQ JSON-LD; Plan 2 interest bands/cap, derived tax years and boundary dates, PSA ordering, workplace pension minimum and cancelled cash ISA limit have internal relationship checks.
- Verified with `node --check`, the tax checker (472 labels, 3 tables, 1 select, 59 FAQ pages/260 questions) and a hydration pass over the edited pages. Service worker cache bumped to `sgl-v22`.

## Tax figures centralised — 15 December 2026

- Merged cycle 2 into `main` (`d22af3a`) and pushed it live.
- Added `assets/tax-figures.js` as the tax module and single source for 2026/27 Income Tax (rUK and Scottish bands), employee National Insurance, student loan thresholds and rates, tax allowances, domestic energy VAT, April 2027 savings and property rates, and Self Assessment / Making Tax Digital dates. It also owns take-home calculation, formatting and DOM hydration; `site.js` calls `SGLTax`. It loads before `site.js` on all 74 script pages and is in `sw.js` CORE (`sgl-v21`).
- `assets/site.js` now builds the take-home calculator, energy VAT and Penny’s take-home, tax-year-end, trading-allowance and energy replies from the module. `SG.calcTakeHomePay` is exposed for checks. Static HTML holds matching fallbacks for no-JS and crawlers; unknown data paths warn in the console instead of failing silently. The taper zero point is derived, future savings/property rates share one object, and the three Plan 1/4/5 interest rows are separate.
- Labelled statutory figures on the take-home tool, student loan guide, tax-year-end checklist post, payslip, pension, ISA, LISA, investment fees, side-income and pay-rise pages (plus domestic energy VAT).
- Added `scripts/check-tax-figures.js`: verifies 345 labels, 3 generated tables, the plan select, key worked examples, FAQ JSON-LD and internal data relationships. Run with `node scripts/check-tax-figures.js` after changing a tax figure.
- Verified: Node syntax and the tax checker; Playwright hydration across all 13 labelled pages (0 mismatches, 0 empty labels); take-home outputs for default, Scotland, 5% pension, Plan 1, Plan 2 and taper; query prefill; copy result; Penny replies; energy VAT; service worker `sgl-v21` cache includes `tax-figures.js`.
- Merged the tax centralisation branch into `main` (`8e35bb2`) and pushed it live.
- Added `.github/workflows/tax-check.yml`: GitHub Actions runs `node scripts/check-tax-figures.js` on every push, using Node 24 and a read-only token.

## Cycle 2 — 15 December 2026

**Phase 1 · Breadcrumbs, streak, Penny and validation fixes**
- Aligned BreadcrumbList names with visible breadcrumbs on 46 files and shortened five truncated crumb labels; glossary trail is now Home › Glossary.
- Money-minute streak now counts only days logged through the button; legacy `done` state preserved. Penny inputs have unique IDs, a real label and `name="message"`.
- Debt calculator splits the "more than 60 years" message from "never falls"; quick maths rejects negative prices; holiday budget requires whole days/people; subscription audit rejects negative costs.

**Phase 2 · UX and accessibility**
- Added a copy-result button and clipboard fallback to every calculator (`.result-tools`, `resultSummary`, `setupResultTools`).
- Navigation drawer and Penny panel now trap focus, close on Escape and restore focus; opening Penny closes nudges and pop-ups. Added reduced-motion-friendly scrolling.

**Phase 3 · Social metadata and structured data**
- Added `og:image:alt` to 24 pages and `twitter:image:alt` to every indexable page; corrected the banknote photo alt.
- Added HowTo JSON-LD to the mortgage overpayment, autopilot and investing pages; cache `sgl-v16`.

**Phase 4 · New calculator**
- New tool: [Take-Home Pay Calculator UK 2026/27](/tools/take-home-pay/) (`data-tool="takehome"`). Inputs: salary, region (England/Wales/NI or Scotland), salary sacrifice pension % and student loan plan (1, 2, 4, 5, postgraduate). Applies the £12,570 Personal Allowance and £100,000 taper, rUK and six Scottish bands, employee NI 8%/2% and student loan 9%/6% thresholds; validates salary and pension. Registered in `/tools/`, homepage, assistant, related guides, Penny (`takehome` rule and context), `sitemap.xml` and `sw.js` (`sgl-v17`). Tool count is now 17.

**Phase 5 · New guide**
- New guide: [Student Loan Repayment UK 2026/27](/guides/student-loan-repayment-uk.html). Covers plan eligibility, 2026/27 thresholds, payroll rounding, bonuses and multiple jobs, combined plans, interest rates and the 6% cap, refunds, write-off dates and overpayment trade-offs; Article, BreadcrumbList and FAQPage schema plus six official GOV.UK sources. Registered in `/guides/`, homepage and tool counts, theme links, take-home tool, Penny, `sitemap.xml` and `sw.js` (`sgl-v18`). Guide count is now 30.

**Phase 6 · New blog post**
- New post: [The Tax-Year-End Money Checklist: 10 Jobs Before 5 April](/post/tax-year-end-money-checklist.html). Covers 2026/27 ISA, pension, CGT, dividend, savings and Marriage Allowance figures, tax-code checks, Self Assessment timing, April 2027 changes and a device-saved checklist (`data-checklist="tax-year-end"`); BlogPosting, BreadcrumbList and FAQPage schema. Registered in `/blog/`, homepage highlights, Penny (`taxyearend` rule), `sitemap.xml` and `sw.js` (`sgl-v19`). Post count is now 14.
- Site updates log and review log entries added.

**Audit fixes**
- Corrected take-home tool plan labels and notes for Northern Ireland and Wales, combined-plan guidance and payroll-rounding example; aligned the student loan guide's annual rounding example.
- Fixed tax-year-end post wording on CGT banding, the pension annual allowance versus 100% of earnings relief cap, dividend banding and property-rate scope; added Making Tax Digital for Income Tax deadlines.
- Corrected compound-interest social image alts, fixed the blog featured image alt, and removed unused table wrappers from the three new pages. Service worker cache bumped to `sgl-v20`.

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
