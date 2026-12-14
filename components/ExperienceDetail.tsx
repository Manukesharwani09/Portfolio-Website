import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Lightbulb, Wrench, Zap, AlertTriangle, Shield, Database, ChevronDown } from 'lucide-react';

const devlogs: Record<string, any> = {
  tapinvest: {
    role: 'SDE-1 (Backend)',
    company: 'Tap Invest',
    period: 'Jun 2026 – Present',
    progression: 'Backend Developer Intern (Jun – Sep 2026) → SDE-1 (Oct 2026 – Present)',
    location: 'Bengaluru, India',
    overview: `Tap Invest is a fintech platform focused on alternative investment products. I joined as a Backend Developer Intern in June 2026 and moved to SDE-1 (Backend) in October 2026. I work across a multi-service backend architecture (Go + Java) and an internal React admin dashboard — shipping features that automate high-volume investment operations and partner management workflows.`,
    sections: [
      {
        icon: 'zap',
        title: 'Bulk RFQ Order Processing System',
        content: `**Problem:** RFQ orders for investment transactions were created individually, making large-scale operations slow and error-prone.

**What I built:** A bulk processing workflow that validates investment eligibility, deduplicates records, and batches database reads to minimise query overhead. Only eligible investments proceed to the external RFQ service.

- Pre-validation filters out already-processed and ineligible records before hitting the DB.
- In-memory lookup maps replace per-record queries — significant speedup on large batches.
- Partial success model: each record carries its own status, so one failure doesn't abort the batch.
- Detailed per-record success/failure reporting for easy retry and audit.`,
      },
      {
        icon: 'wrench',
        title: 'Bulk UES User Configuration Management',
        content: `**Problem:** Assigning engagement configurations to users was a one-by-one manual operation — unworkable at scale.

**What I built:** An end-to-end bulk configuration workflow spanning a React admin dashboard, API gateway, and Go backend service.

- Searchable config dropdown with dynamic options pulled from the backend.
- Input parser handles both newline-separated and comma-separated user ID lists.
- Backend filters users who already have an applicable config, don't exist, are duplicates, or are ineligible by business rule.
- Response categorises skipped users by failure reason — copyable lists per category for easy retries.
- Batched DB reads and bulk inserts keep load low even for thousands of users.`,
      },
      {
        icon: 'shield',
        title: 'Client Unlink Workflow with Investment Validation',
        content: `**Problem:** Partners had no way to deactivate client associations through the dashboard — and blindly unlinking a client with active investments could corrupt business records.

**What I built:** A soft-delete unlink workflow integrated across frontend, API gateway, and a Java/Spring Boot backend service.

- Backend checks for existing investment records before allowing unlink.
- Clients without investments unlink immediately; clients with investments trigger a confirmation step.
- Reused existing service, repository, and transaction patterns — no new architectural layers introduced.
- Changes coordinated across multiple repositories with no impact on existing functionality.`,
      },
      {
        icon: 'database',
        title: 'Form 121 — Depository-wise Payout Summary Endpoint',
        content: `**Problem:** No API existed to support Form 121 generation — users had no way to get a breakdown of their upcoming interest payouts grouped by depository (CDSL / NSDL / NO_DEP) for the current financial year.

**What I built:** End-to-end across two services — Go backend (Horizon) and Java BFF (Pulse).

- New \`GET /api/v1/investments/form-121/:userId\` in Horizon: joins \`investments\` + \`investment_transactions\`, filters for \`INVESTMENT_SUCCESS\` + \`PAYOUT\` transactions with \`ideal_payout_date\` in the current Indian financial year (April 1–March 31, calculated in IST).
- **Depository classification logic:** CDSL → \`ben_id\` present, \`dp_id\` null; NSDL → both present; NO_DEP → otherwise.
- Returns \`COUNT(DISTINCT isin)\` and \`SUM(ideal_interest_amount)\` per depository group in a single query.
- Pulse BFF proxies the endpoint at \`GET /v1/investment/form-121\` — userId resolved from JWT (\`X-Bs-Auth\` header), following existing auth patterns.
- Added DTOs, repository interface, service, controller, and route registration across both repos with no changes to existing investment flows.`,
      },
      {
        icon: 'wrench',
        title: 'Cashflow Calculator Redesign — ISIN-Direct Pricing Engine',
        content: `**Problem:** The cashflow calculator required an IPC (ISINPlatformConfig) deal lookup to price bonds — a seller/state/deal-specific layer that added unnecessary coupling for a general-purpose pricing tool.

**What I built:** Rewrote the calculator end-to-end across three services — Go backend (Horizon), API gateway (Sonar), and React admin dashboard (Radar) — to work directly with ISINs.

- New \`GET /api/v1/isin/all\` endpoint to fetch all ISINs; new \`POST /api/v1/cashflow/calculate-by-isin\` endpoint that accepts an ISIN with either yield or clean price (mutual exclusion enforced).
- Caller-supplied settlement date with full backend validation: working day, not a record date for that ISIN, within issue–maturity range.
- **IST timezone fix:** frontend ISO-8601 UTC timestamps were shifting dates back by one day — backend normalises to IST midnight before all date checks and response formatting.
- Rewrote the React dialog: replaced deal/IPC dropdown with a searchable ISIN dropdown, merged the separate yield→price and price→yield flows into a single unified calculator.
- Replaced debounced auto-calculate with an explicit **Calculate button** — prevents partial API calls while the user is still typing.
- Results panel: total consideration (hero metric), full pricing grid (clean/dirty price, accrued interest, stamp duty, NPV, expected returns), copyable per-field and full-summary.`,
      },
      {
        icon: 'database',
        title: 'Deridata Integration — Bond Data Pipeline to Public Bonds Directory (Phases 1–3)',
        content: `**Problem:** Bond covenant, security-detail and secondary-trade data lived in Deridata (a third-party market data provider), mostly as unstructured free text — with no path into our system for ops to review it, the mobile app to show it, or a public directory to list it.

**What I built:** Owned the integration end-to-end across three phases — from the raw ingestion pipeline, to structured covenant parsing for Deal Detail 3.0, to an NSE-driven sync powering a public Bonds Directory — across Snape, Sonar, Pulse and Radar.

**Phase 1 — Foundation pipeline**
- Deridata API client with **HMAC-SHA256 auth** covering all 5 upstream endpoints, 8 new entities with a repository per entity, and 6 REST endpoints under \`/api/v1/deridata/*\`.
- **Parallel fetch, single transaction:** 4 upstream calls via \`errgroup\`, persisted atomically; \`singleflight\` collapses duplicate concurrent fetches for the same ISIN, and calculator failures are non-fatal.
- **Trade history accumulates, never overwrites:** deduped by \`trade_date\` on every sync, building history beyond Deridata's rolling 15-day window.
- **Debugged a prod 500:** the API gateway was silently falling back to a hardcoded stage URL with a stale route prefix — fixed by requiring the upstream URL per environment.

**Phase 2 — Deal Detail 3.0 covenant parsing**
- **Covenant parser** turns free text into structured JSON across 7 covenant types, collapsing multi-threshold metrics into timelines and handling named, grouped and mixed promoter shareholding.
- Separate ops-edited tables as the source of truth, kept distinct from the raw synced tables used for audit; a one-call multipart endpoint saves covenant JSON plus photos with the backend uploading to S3 directly.
- Ops-dashboard editor with a "Fetch from Deridata" pre-fill, and a BFF merge into the mobile ISIN detail that fails silently to nulls instead of breaking the response.
- Regression-tested all 92 reference ISINs after every parser fix — latest full pass had zero parsing defects.

**Phase 3 — NSE universe sync & Bonds Directory**
- Scope: a public, SEO-facing directory of ~1,700 bonds and 412 issuers.
- **Rerouted an infra blocker:** NSE's API sits behind Akamai bot-management that silently drops Go's default HTTP client — moved the fetch into an existing internal service with a working NSE session, reusing its Redis-cached token and 401-retry logic.
- **Shipped the sync job:** diffs NSE's Corporate Bond universe against existing ISINs and pulls new/changed bonds from Deridata in sequential batches, capped while validating against Deridata's rate limits.
- Designing the directory surface: an allow-listed public search endpoint (no raw filter/sort passthrough), bond detail with cashflow face-value scaling, issuer-level aggregates recomputed at refresh, and a Redis cache-aside layer for live-on-platform status.`,
      },
      {
        icon: 'database',
        title: 'TheFixedIncome External Offers — Multi-Vendor Proxy Architecture',
        content: `**Problem:** BondScanner had no way to surface live bond/G-Sec offers from TheFixedIncome, an external partner API — no client existed anywhere in the stack, and the ops dashboard had no page to browse or filter this inventory.

**What I built:** A full live pass-through integration spanning three services (Snape, Sonar, Radar) with zero local storage — every request proxies straight through to the partner API.

- New Snape client with **Redis-cached bearer-token auth**: token minted via the partner's \`get-token\` endpoint, cached with a long TTL, and transparently regenerated — with a distributed lock to prevent duplicate token requests under concurrent load — whenever a call comes back \`401\`.
- Deliberately **untyped JSON passthrough** for the offer payload itself (only the request-side filter struct is typed) — new fields the partner adds surface automatically with a frontend-only change, no backend redeploy needed.
- Designed the query-param boundary so **Sonar stays fully vendor-agnostic** — it forwards raw query values with no knowledge of filter fields at all — while Snape owns the one typed adapter mapping our filters to the partner's exact param names. A second vendor integration later only touches Snape.
- Verified live API behavior with direct curl testing before committing to a design — e.g. confirmed the partner's \`order_by\` throws a 500 on any nested field name, so only flat top-level fields are exposed as sortable columns.
- Radar page: type-scoped table (G-Sec / Bond Secondary) with a sticky ISIN column, client-side pagination and page-size selection (dataset is small enough to fetch in full per filter change), server-driven sort/filter round-tripped through Sonar → Snape → partner API, and a detail view decoding ~20 numeric enum fields (coupon type, security type, listing status, etc.) against the partner's published value tables.`,
      },
      {
        icon: 'shield',
        title: 'Cross-Service Reconciliation — Failure Tracking & Drift Detection',
        content: `**Problem:** An investment's lifecycle spans several backend services. When a call between them failed or never completed, the services could silently fall out of sync, and nobody noticed until a user or the ops team raised it.

**What I built:** A reusable Go library and a record → promote → reconcile pipeline that finds investments whose cross-service steps failed and flags what is out of sync.

- **Step-level failure markers in Redis:** each top-level workflow step records a marker when it starts and clears it on success; a failure, or a process dying mid-step, leaves the marker behind on purpose.
- **One marker per step, per investment:** each step gets its own key, so one step succeeding can never clear another step's failure.
- **Promote job** moves markers older than a staleness threshold into a database table, so steps still in flight are never mistaken for failures.
- **Reconcile job** checks each flagged investment against the live state of every service involved and records the inconsistencies it finds — detect-and-record only, by design. Checks cover status lagging behind the payments service, paid investments with no RFQ order, RFQ stage mismatches, refunds that never started or succeeded after a failure, missing order/deal sheets and quote receipts, and inventory still blocked after a failed payment.
- **Each service keeps its own failure rows:** the payments service exposes read-candidates and apply-result endpoints, so the reconcile job in the investments service writes results back where each row lives instead of copying them; a whole diagnosis is saved in a single write.
- Only failures the reconcile job can actually detect keep a marker — notification, email and analytics failures alone don't; effects that used to swallow errors now return them.
- The document service now answers "not found" instead of a generic error when a sheet doesn't exist, so a missing document is flagged while a temporary outage is skipped rather than miscounted.
- **Closed a related prod gap:** a paid investment whose RFQ order failed to create had no trade date, so the hourly settlement recon never picked it up until settlement day. Added a sweep for paid-but-no-RFQ investments, and a guard that refuses to draft an RFQ with an already-passed trade date — reported for manual action instead of retried every hour.
- **Refund steps tracked with a reason:** the new approval-driven refund steps record markers too, and each refund now tells the investments service why it started (gateway refund, UPI paid back by ops, or a trade never executed for an offline investment). That way reconcile expects the right follow-up and counts UPI refunds instead of flagging them.
- Reuses each service's existing Redis and database connections instead of opening new ones; published as a versioned Go module shared by the services. I later renamed it to a clearer \`apicalllog\` package and pinned every service to the tagged release, with a migration that renames the existing table in place so no recorded failures are lost.
- **End-to-end test harness** with fake external dependencies and a fault-injection proxy, covering 11 real failure scenarios (document service down, payments service down, refunds, vendor change, settlement failure, offline UPI refunds), each asserted to record exactly the expected issues.`,
      },
      {
        icon: 'shield',
        title: 'Refund Module — Maker-Checker Approval & Cross-Service State Sync',
        content: `**Problem:** Refunds could start from four different places (a Payments button, an RFQ Orders button, a status change in the investments service, and a nightly cron), none needed approval, and each one updated a different set of tables. Some paths moved the money but never told the investments service, which then rejected the final "refund succeeded" update and left notifications retrying forever. Others moved the investment but left orders live or never sent the money at all.

**What I built:** One rule across four services (Mercury, Sonar, Horizon, Radar): every refund is a request in the maker-checker approval inbox, nothing changes while it waits, and the checker's approval starts the refund and moves the payment, every related RFQ order and the investment in a single step.

- **Two-step API in the payments service:** a read-only \`check\` endpoint resolves any source (payment, order, investment, RFQ order or settlement) to the payment behind it, validates it and reports amount, method and trade stage without writing anything; a \`start\` endpoint, called only on approval, re-validates under the order lock and starts the refund.
- **UPI refunds go offline:** UPI money never sits with the gateway, so the gateway rejected every UPI refund and a nightly cron kept retrying them. UPI refunds now skip the gateway entirely, move to an offline in-progress state with the investment and RFQ orders updated, and ops close them with a Complete action once the money is returned.
- **Explicit outcomes per gateway:** net-banking refunds go to the gateway and come back as started, refused (nothing else moves) or retry-scheduled (the gateway was down, so the cron sends it later while orders and the investment have already moved).
- **Trade stage shown, not enforced:** the checker sees whether the bonds were not placed, placed or already sold, so approval is a human decision instead of a hardcoded same-day rule; already-blocked inventory is released automatically, placed or sold units are left alone.
- **Duplicate protection:** one open request per payment, and a second click gets a clear "awaiting approval" / "already in progress" response instead of silently doing nothing; full-amount-only refunds enforced at the gateway layer.
- Removed the two old refund endpoints that bypassed approval, kept one narrow path for refunds triggered directly from the investments service (still refused once a trade is committed), and added a new checker permission, a refund view in the approvals inbox, and a Complete action for offline UPI refunds in the admin dashboard.
- **Investments paid outside the platform:** offline investments and RM links paid by bank transfer have no payment record to refund, so they used to be refunded with a one-off button or a raw API call and no approval. They now go through the same request-and-approve flow, raised from the Investments or RFQ Orders screen and keyed by the investment instead of a payment. On approval the investment and its RFQ orders move with no gateway step, and ops close the request with the existing "Mark Refund Success" once the money is returned outside the platform.
- **Blocked inventory released for offline refunds too:** an old rule skipped the inventory release for offline investments, from back when they never blocked units. Some now do, so I removed the exception. Before shipping I ran a read-only production check to confirm no past offline refund had units stuck, which meant no backfill was needed.
- Refunded orders now stay in the investment's ledger as a dedicated refund entry instead of disappearing from it. A backfill for older refunds was written but held back for a later release.
- **RFQ orders locked once a refund starts:** an RFQ order already moved into refund-initiated could still be edited from the RFQ Orders screen, pulling it back out of the refund. Single edits on such an order are now refused with a clear message, and bulk edits skip them and carry on with the rest of the batch.
- **End-to-end tested locally** against a fake payment gateway: 115 checks across net banking and UPI, placed and unplaced trades, gateway refusal, gateway downtime, bank-side failure, double payments, the direct-trigger path, and offline and bank-transfer investments with and without RFQ orders. All passing.`,
      },
      {
        icon: 'database',
        title: 'Daily Settlement Reconciliation — End-to-End Money Trail per Settlement Date',
        content: `**Problem:** For any settlement day, the money trail runs across two services and seven tables — investments, payment orders, payment legs, refunds, gateway settlements, RFQ orders and the daily statement. Nobody could see in one place whether a day had fully closed, or which order was stuck where.

**What I built:** A daily settlement recon across four services (Mercury, Horizon, Sonar, Radar), surfaced as a new Settlement Recon page in the ops dashboard with a single settlement-date filter.

- **Computed once, read many times:** a sync (manual button or cron) reconciles the day across both services and stores the result as a JSON snapshot on that day's statement row — opening the page never fans out to three systems, and the statement table is the only one written.
- **Invariants for a healthy day:** no investment left unplaced or un-advanced after its settlement date, net-banking payments equal gateway settlement totals, settled-out equals the statement, and settlement amount equals payment minus charges.
- **Named detectors** for each kind of gap — money stuck at the gateway, trade never placed, settled but not booked, stale refunds, offline-investment drift, status drift, and a surplus payment leg held with no settlement or refund (confirmed with a capped per-order lookup against the gateway).
- **Day states** — Upcoming, In progress, Closed, Open gap — with only a failing critical invariant shown as red; UPI money settles through exchange clearing, not the gateway, so it is reported informationally and never flagged as a gap.
- **Pivot-table UI:** one table with a column per stage (investment → order → payment legs → settlement → RFQ), collapsible nested buckets with counts and amounts, and each detector attached to the exact bucket that fires it — a healthy day is a table with no flags.
- Sync refuses to fabricate a statement row for a day that has none, so a missing day can never show up as a real zero balance.
- Verified the recon queries read-only against production data for a real day — the totals matched the expected arithmetic exactly.`,
      },
      {
        icon: 'wrench',
        title: 'Bonds Explorer — Server-Driven Drill-Down for Companies, ISINs, Inventory & Deals',
        content: `**Problem:** The ops dashboard's Companies view was one flat table that opened a narrow side sheet with a 12-column ISIN table (sideways scrolling, no search, client-side pagination), with inventory in yet another stacked dialog. Deals had the same side-panel design.

**What I built:** Rebuilt the bond screens as drill-down pages backed by new query endpoints, across Horizon, Sonar and Radar.

- **Pages, not panels:** Companies → company page (stat tiles, ISINs / Inventory / Details tabs), a new all-ISINs list → ISIN page (Inventory / Cashflow / Documents / Carousel / Deals tabs), and Deals → deal page (Overview with inline edits, Inventory, Investments). Old side-panel links redirect to the new pages.
- **Everything in the database:** three new query endpoints return rows with their rollups (ISIN counts, unit totals, document presence) as SQL columns, so search, filter, sort and pagination all run server-side, with a unique-key tiebreaker so pages never shuffle.
- **Closed a query-injection surface:** every query endpoint now checks search, filter and sort fields against an allow-list of real columns (unknown fields get a clear 400), and the shared query-builder library was upgraded to validate identifiers and drop a raw-subquery operator.
- **Removed an N+1:** the existing per-issuer ISIN listing now runs as one summary query instead of two extra queries per ISIN.
- **Reusable frontend building blocks:** URL-held table state (shareable, back-button friendly), a server-driven table component, detail-page shell and URL tabs; types mirror the server allow-lists so the compiler rejects a field the server would refuse.
- Sellable inventory lots sort first, with expired / sold-out lots muted and badged; deal edits now reject blank or invalid values that used to silently save as zero.`,
      },
      {
        icon: 'zap',
        title: 'Trade Sheets — Order, Deal & Quote Documents Without an Investment',
        content: `**Problem:** Order sheets, deal sheets and quote receipts could only be generated from a platform investment, and they printed only the buyer's details with fixed branding. Trades done directly between two vendors had no way to get these documents.

**What I built:** A trade-sheet flow across four services (Laser, Sonar, Radar, plus a settlement-date endpoint in Horizon) where ops enter a buyer and a seller side by side and generate any of the three PDFs in one go.

- **One generic document endpoint:** the document service now takes a list of sheets, each with its own rows, and prints them all in one call. Bad input fails the whole call before anything is made; if one document fails (e.g. a storage upload), the others are still returned, and a failed one never leaves a half-saved row behind.
- **The API gateway decides what each document shows:** the party a document is addressed to is printed in full, the other side only by name and client code, so one side's PAN or bank details never land on the other side's documents. Depository details are worked out from the demat fields instead of being typed in.
- **No hardcoded parties:** both sides fill from any vendor's record (or are typed in), every party field is optional, and empty fields are simply not printed. That also covers trades with only one side.
- **Preview before generating:** shows exactly the rows each document will print, with warnings that never block; generation is one call however many documents are ticked, with a per-document status and Retry for the ones that failed.
- Saved trade records with a history page (download, regenerate, or edit and regenerate); a failed regeneration keeps the earlier good document downloadable.
- Calculated money fields (accrued interest, consideration, stamp duty) are editable, with a "differs from calculated" badge and a Reset; changing the bond, units or price recalculates them.
- **Buyer and seller can each be a vendor or an investor:** a toggle switches the buyer between a B2B vendor (printed by name and client code only) and an investor whose details fill in automatically. The seller stays off order and deal sheets and can never be the same vendor as the buyer.
- **Real settlement dates:** a new endpoint returns the bond's valid same-day and next-day settlement dates, so ops pick from those instead of typing one. The pricing call checks the chosen date and accepts a face-value override.
- The debenture trustee fills in from the bond, with a manual option, and missing fields are highlighted before generating.
- Validation lives on the server only (PAN, demat and bank formats), with its errors shown on the exact field instead of a second copy of the rules in the form. Access is guarded by dedicated trade-sheet permissions.
- Downloads are named by document type, bond and date, and quote receipts are stored in their own storage bucket.`,
      },
      {
        icon: 'wrench',
        title: 'RFQ Orders Screen — Consistent Counts, Refund Handling & Vendor Names',
        content: `**Problem:** The RFQ Orders screen told different stories about the same orders: the All tab count ignored search and the stage filter (showing tens of thousands over a table of a few hundred), refunds were hidden by subtracting a number after the fact, vendors showed up as raw internal IDs, and refunded orders could still be edited — which quietly cloned them into a fresh draft that could be placed again.

**What I built:** A set of fixes in the ops dashboard (Radar) so every number on the page comes from the same query as the table.

- **Tab counts run the table's own query,** including search and the stage filter, so the badge always matches the table total.
- **Refund-initiated orders are excluded from All in the query itself,** with an "Include refunds" toggle as an escape hatch; bulk actions no longer receive refund rows.
- **Face value and clean consideration** (units × face value) added to the vendor + ISIN summaries, with one shared helper so both summary sheets agree.
- **Refunded orders are read-only in the UI:** the edit pencil and edit dialog are disabled for them (the backend lock is tracked separately).
- **Clear selection** button, and the selection resets whenever the tab, search or filters change, including an in-flight "select all matching" request.
- Vendor column shows the vendor's name with its ID as a muted second line, also in exports.
- Deployed to a shared dev stack and cross-checked every count against the database.`,
      },
      {
        icon: 'database',
        title: 'Inventory Books Correction — Repairing the Bond Ledger in One Audited Run',
        content: `**Problem:** Each batch of bonds keeps unit counters (available, blocked, placed, sold), and an append-only ledger records every movement. Over time the two drifted apart. Older code recorded sales on the wrong batch, counters had been edited by hand to unstick trades, and some ledger rows were impossible or belonged to dead orders. As a result, some customers' trades could not settle.

**What I built:** A correction engine in the investments service (Horizon) that repairs one bond/vendor pair at a time from a single command-style line. The whole correction runs as one migration inside one transaction.

- **Ordered repair steps:** move sales back to the batch the order actually blocked on, reverse manual counter edits, drop or fix impossible ledger rows, finish orders that were silently skipped, settle stuck lots, and release units still held by dead orders.
- **Every change is audited:** each row is copied to a corrections table with its reason before it is touched, so every fix is visible and can be undone.
- **Safety checks per batch:** a step only runs where the batch's counters already agree with its ledger. Anything else is held for a human decision instead of guessed.
- **Tested on a local copy of production first:** a by-hand mode refuses to run against anything but a local database, and it can simulate the follow-up status calls to show how each order would move afterwards.
- Triggered through an admin endpoint instead of on startup, so the run happens exactly when ops are ready. Shared connections now open once before the command runs.`,
      },
      {
        icon: 'shield',
        title: 'Late Payments — Delayed Success & Automatic Refunds',
        content: `**Problem:** Sometimes a bank confirms a payment only after the order has already been marked failed and its units released. The customer has paid but owns nothing. The investments service also refused to move a failed investment into a refund, so these cases could only be fixed by hand.

**What I built:** A late-payment path across the payments service (Mercury) and the investments service (Horizon) that picks up these payments automatically.

- **Delayed success from both entry points:** a success that arrives after failure, whether from the gateway webhook or the order recon, goes through one dedicated late-payment path instead of the normal success flow. Syncing an already-failed order is routed the same way.
- **Late payments are refunded:** the order recon now refunds late payments automatically, and a refund on a duplicate payment for the same order is never reported to the investments service as the investment's refund.
- **Checks wait for the window to close:** the late-success recon only looks at an order after its late-payment window has passed, so a payment still in flight is never treated as late.
- **Investments service changes:** a failed investment can now move into refund, and status changes made by recon can skip customer notifications, so customers don't get confusing failed-then-refunded messages.
- **One-off data cleanup:** closed old reconciliation refunds through the same refund code instead of raw updates, fixed lagging investment statuses, and linked refunds to the inventory correction. The cleanup runs on an admin endpoint instead of at startup.`,
      },
      {
        icon: 'database',
        title: 'Payment Links — Separating the Gateway Order ID from the Link ID',
        content: `**Problem:** Payment links reused the internal payment ID as the gateway's link ID, and the gateway's real order ID was never stored. Settlement marking sent the wrong identifier, settlement recon could never match link payments, and a missed webhook could leave an already-paid link stuck as pending.

**What I built:** Separate, stored identifiers for every payment, with a backfill of existing rows and recon fixes for link payments.

- Each payment now stores its own link ID and gateway order ID. The gateway cannot accept an order ID when a link is created, so the real order ID is resolved and saved after the customer pays.
- Backfilled existing rows from the data shapes actually found in the database. Links that expired unpaid are deliberately left without an order ID, so they can't be mistaken for one.
- Webhooks look up payments by the new IDs first and fall back to the old ID, so the change can ship before the upstream service is updated.
- Recon checks pending links regardless of their expiry window, and finalises links that expired unpaid instead of retrying them forever.`,
      },
      {
        icon: 'wrench',
        title: 'Revenue Netting — Pricing the Legs an Investment Actually Holds',
        content: `**Problem:** Revenue came out as roughly one full unit price of loss on about 750 investments on a single bond, and the bond's total showed a crore-level negative. After a vendor transfer, an investment carried two blocked-inventory rows, and the vendor cost was counted twice, wiping out the trade's real spread.

**What I built:** Revenue now prices only the inventory legs an investment still holds, using the same netting rules the rest of the platform already uses.

- The inventory ledger is append-only, so transfers and releases add rows instead of changing old ones. The revenue path was the only consumer that summed every raw blocked row.
- Investments with a single blocked row return byte-identical numbers, so the healthy population is untouched. Only the double-counted investments change.
- Checked against a production-shaped slice by replaying the real cashflow engine: the old formula reproduced the stored negative figures exactly, and the fix removes the phantom leg.
- The backfill is targeted at the wrong rows only (negative or multi-row investments), never a blanket recompute, because the buyer leg still depends on today's platform yield.
- A follow-up data issue remains: some held batches were created with a zero buy yield, so their revenue reads near zero until the cost basis is corrected.`,
      },
      {
        icon: 'shield',
        title: 'Vendor Offer Expiry Sync — Keeping Cached Expiries Current',
        content: `**Problem:** A vendor extended the pending expiry of its offers from 7 to 14 days and applied it to offers that already existed. Our inventory expiry had been cached once at creation and never refreshed, so about 20 offers were still pending with the vendor after we had already marked their inventory as expired.

**What I built:** One expiry rule derived from the vendor's live expiry date, a daily sync that refreshes cached expiries, and a live guard on every purchase.

- The last usable investment time is derived from the vendor's pending expiry, reusing the existing cutoff, weekend, holiday and record-date logic. No fixed 7, 14 or 20-day windows are assumed.
- A daily job runs five minutes before the 2pm IST cutoff, refreshes the cached expiry and the matching platform config, and isolates failures per offer so one vendor error doesn't fail the run.
- The purchase path recomputes the cutoff from the live vendor value, so a stale cache can never allow a late purchase, even between syncs.
- Runs are idempotent: a second run changes nothing. The one-off backfill runs through the endpoint, not direct SQL.
- Verified against a local database with the vendor calls stubbed: 105 expiry-day checks with zero mismatches, and the sync matched the model on every seeded case.`,
      },
      {
        icon: 'zap',
        title: 'Inventory Price/Yield Lock — Single Anchor and Daily Reprice',
        content: `**Problem:** Inventory was created from a set of hand-entered monetary fields that had to agree with each other, and the derived values were never re-marked as the date moved on.

**What I built:** Each inventory row is locked to one economic anchor, either buy yield or clean price. The existing cashflow engine calculates everything else.

- A locked-on setting records which anchor a row uses. The anchor is fixed after creation, and the engine derives the other side, accrued interest and considerations from it.
- A daily cron re-marks live, non-expired inventory to today while keeping each row's anchor fixed. Own-book inventory is excluded, so its cost basis and realised profit stay pinned to the purchase date.
- Creation checks the purchase date against the bond's valid trade dates before pricing.
- The admin dashboard gets an anchor selector with one conditional field, and a Locked On column in the inventory table.`,
      },
      {
        icon: 'lightbulb',
        title: 'Quote Receipts to Sellers on Order Placement',
        content: `**Problem:** Sellers had no automatic copy of their quote receipt when an order was placed against them.

**What I built:** When an order reaches the placed status, the system generates the quote receipt PDF and emails it to the seller.

- The seller's email is read from the seller contacts, using the default contact first and then any other contact with an email. If no email exists, nothing is generated or sent.
- The email runs after the database commit and is best-effort, so an email or PDF failure never blocks order placement.
- The greeting uses the seller's registered name, and the email template is configurable per environment.`,
      },
      {
        icon: 'lightbulb',
        title: 'Bond SIP — Monthly Bond Investing on UPI Autopay (Design → Build)',
        content: `**Problem:** Customers could only buy bonds one order at a time. Product wanted a SIP: pick a theme once, authorise a UPI autopay mandate, and get bonds bought automatically every month. That touches payments, inventory, pricing, settlement, notifications and the app, across several services, so the details had to be agreed before any code was written.

**What I built (in progress):** The low-level design came first, as a set of design docs that each end with open questions for product. The build now follows those docs, service by service, with one release branch per repo.

- **Design:** how a SIP is set up with its first payment, issuer rules for each theme, the monthly instalment flow (inventory freeze, pre-charge checks, settlement dates), cancel, strikes and re-authorisation, and a versioned app and web contract with a sample request and response for every case.
- **Payments and mandates:** UPI AutoPay mandates and monthly charges on the payment gateway, verified subscription webhooks, and a mandate status model mapped to the provider's states. Every mandate call stores the exact request sent and the response returned, for audit, and SIP payments are matched by the gateway's payment id.
- **Charge reliability:** a mandate reconciliation job that raises an alert for any charge missing its pre-debit notice, retry-window handling for charges, and an end-of-day close for charges that never complete.
- **Live issuer cache:** issuer prices for each theme are held in Redis with a 48-hour TTL. Theme and issuer pages read the cache, a cron endpoint runs a full sync, and a listener on platform-config changes refreshes the affected issuer. The setup flow prices only the held issuer live, and a missed cache entry is filled on demand.
- **Refunds and reads:** refund status tracked on each SIP payment, and order read endpoints that list SIP payments with their orders.
- **Ops and comms:** ops tools, SIP email templates with app deeplinks and the customer's first name, analytics events sent to the engagement platform, and the pre-debit notice and instalment order sheet sent from 09:00 IST.
- Agreed the engineering choices up front with the team (money and ID formats, retry behaviour, what happens when a mandate is inactive or a charge window is missed).`,
      },
      {
        icon: 'wrench',
        title: 'Financial Report Zip — Delegated to Laser',
        content: `**Problem:** Downloading a zip of all financial reports made every file travel laser → S3 → presigned URL → horizon → zip → S3 again, so horizon moved bytes it never needed to touch.

**What I built:** Horizon now sends the report ids to a new zip endpoint in laser, which builds and stores the zip itself and returns the link. The endpoint's request and response contract is unchanged, so callers need no changes.

- Each file is sent with its report id and link; laser prefers the id and falls back to the link only when the id is missing.
- The 23-hour zip cache stays in horizon, so cache eviction on user data changes keeps working without new cross-service calls.
- Cached zips store the bucket and object key, and entries written by the old code are rebuilt once instead of erroring.
- Verified cold and cached requests, single-report and all-report zips, and checked in the database that every report id resolved to a stored file.`,
      },
      {
        icon: 'database',
        title: 'Early Redemption Run — Retired Bond Settled in One Audited Migration',
        content: `**Problem:** An issuer redeemed a bond in full well before its 2028 maturity. The platform still showed it as live, kept a 2028 payout schedule with pending future payouts, and projected returns that were overstated for every holder.

**What I built:** A guarded, one-off migration in the investments service (Horizon), run through an admin endpoint rather than at startup. It moves the bond's schedule, status and ledger to the redeemed state in a single transaction. No money moves, because the issuer had already credited investors.

- Replaces the cash-flow schedule with the post-redemption one, sets the bond to matured, and moves every investment to the redemption date.
- Adds one completed redemption payout per successful investment, and soft-deletes the future pending payouts so return calculations skip them while the rows stay for audit.
- Rebases expected returns on the actual ledger and soft-deletes reminders for payouts that no longer exist.
- Dry-run mode returns the same log lines the real run would produce. An advisory lock stops two pods from applying it together, and a rerun is skipped once it has completed.
- Validation runs inside the transaction and rolls everything back on any mismatch, so a failed check leaves the database untouched.
- Schedule rules are pinned by unit tests against the issuer's letter, and the full run was rehearsed on a local copy of production rows, including dry run, apply, rerun, and a deliberately broken ledger that rolled back.`,
      },
    ],
    tech: ['Go', 'Gin', 'GORM', 'PostgreSQL', 'Redis', 'Java', 'Spring Boot', 'React', 'TypeScript', 'Next.js', 'AWS S3', 'REST APIs', 'Multi-service Architecture'],
    learnings: [
      'Batch DB reads + in-memory maps are the first move whenever N-record loops show up.',
      'Partial success models are essential for bulk ops — failing the whole batch on one bad record is never acceptable.',
      'Soft-deletes with pre-validation guards prevent silent data integrity bugs downstream.',
      'Coordinating changes across multiple services requires agreeing on contracts before writing any code.',
      'Timezone normalisation on the backend is non-negotiable when the frontend sends UTC timestamps for date-sensitive business logic.',
      'Free-text parsers need regression testing against real-world data at scale, not just handwritten fixtures — re-ran all 92 reference ISINs after every parser change.',
      'Fail-silent vs fail-loud on a downstream dependency is a deliberate architecture decision to confirm explicitly with the team, not an implicit default.',
      'Never rely on a hardcoded default URL across environments — explicit env var configuration prevents subtle stage/prod route-prefix mismatches.',
      'When a third-party network layer silently blocks a default HTTP client (anti-bot vendors like Akamai), check for an existing internal service with a working session first — reinventing evasion logic is the wrong fix.',
      'Scoping a feature into the right service boundary matters as much as the implementation itself — moved an adjacent capture feature out of the data-layer service once its actual ownership became clear.',
      '`singleflight` is the right tool to collapse duplicate concurrent fetches for the same key — cheaper than locking or queuing at the DB layer.',
      'Untyped JSON passthrough at a service boundary is a deliberate tradeoff, not laziness — it buys zero backend changes when an upstream partner adds a field, worth it only when downstream never needs to act on unknown fields.',
      'In a multi-service proxy, put vendor-specific mapping knowledge at the one layer closest to the actual vendor contract — every other layer should stay agnostic, so a second vendor integration only touches one place.',
      'Verify undocumented third-party API behavior (sort/pagination internals especially) with real curl tests before designing around it — official docs saying nothing about a behavior is not the same as that behavior not mattering.',
      'Record failures at the workflow-step level, not per call — it also catches crashes mid-flow and "call succeeded but saving its result failed".',
      'A detector that treats "couldn\'t check" as "no issue" silently hides real problems — a downstream service\'s "not found" vs "error" distinction is part of the contract.',
      'Fault-injection end-to-end tests surface integration bugs that unit tests never will.',
    ],
  },
  melento: {
    role: 'Software Engineer Intern',
    company: 'Melento (Formerly Signdesk)',
    period: 'Jan 2026 – Present',
    location: 'Bengaluru, India',
    overview: `Melento (formerly Signdesk) is a fintech/legaltech startup building document signing, MSME verification, and B2B payment automation infrastructure used by enterprises across India. As a Software Engineer Intern, I own end-to-end feature delivery on the payment module — from distributed session handling and async callback pipelines to third-party API integrations and financial accuracy fixes. Every problem here had real money or compliance implications.`,
    sections: [
      {
        icon: 'zap',
        title: 'Distributed Session Locking — Preventing Duplicate Payment Attempts',
        content: `**Problem:** Two users could open the same payment link simultaneously, both click "Proceed to Pay", and both get redirected to the gateway — creating duplicate transactions and finance reconciliation nightmares.

**What I built:** A session validation layer using Redis SET NX (atomic set-if-not-exists) that fires before the gateway redirect. If a session is already active for a payment link, the second user sees a "Payment in progress" block instead of proceeding.

- **Redis SETNX** with a TTL ensures the lock expires automatically if the user abandons the flow mid-way.
- No database writes needed for lock checks — pure Redis, sub-millisecond latency.
- Handles edge cases: session expiry, gateway timeout, user back-button navigation.

This eliminated a class of production bugs where our reconciliation team had to manually reverse duplicate charges.`,
      },
      {
        icon: 'wrench',
        title: 'Idempotent Callback Retry System — Cron-Based, No Duplicates',
        content: `**Problem:** Payment callbacks (both internal product callbacks and client webhooks) were failing silently due to network issues, and the retry cron job was blindly re-triggering all failed callbacks — sending duplicate events to clients.

**Root cause:** The cron job lacked idempotency. Each retry run fetched failed records and fired them without checking if a previous run already succeeded mid-flight.

**What I built:**
- **Idempotency key** on every callback record — a SHA hash of (payment_id + event_type + timestamp).
- Before each retry, the system checks if the callback already delivered a 2xx at any point in history.
- Strict separation: **client callbacks** (to org-configured webhook URLs) and **internal product callbacks** are tracked independently — a client failure never blocks the internal pipeline.
- Cron intervals are configurable per environment; staging runs every 5 min, production every 1 min.

Reduced duplicate callback incidents from multiple per day to zero since deployment.`,
      },
      {
        icon: 'alert',
        title: 'Organization-Level Dynamic Webhook Routing',
        content: `**Problem:** The centralized payment module had a single hardcoded callback destination. As Melento onboarded more enterprise clients, each needed their own webhook endpoint for payment events — there was no way to configure this per organization.

**What I designed & built:**
- Added a **webhook_url** field to Organization Settings schema (MongoDB).
- Modified the payment transaction flow: at the time of transaction initiation, the system reads the org's configured webhook URL and passes it to the payment module as part of the transaction context.
- Payment module now dynamically routes the webhook payload to the org-specific URL on completion.
- **Fallback behavior:** If no webhook URL is configured, the system silently skips — no errors thrown.

This enabled self-serve webhook configuration for enterprise clients without any hardcoded routing logic.`,
      },
      {
        icon: 'shield',
        title: 'ClearTax GSTIN Address Validation & Secure Invoice Links',
        content: `**Two independent problems fixed in the same sprint:**

**1. ClearTax GST Mismatch Bug:**
When generating B2B invoices via ClearTax, the system wasn't cross-validating the GSTIN address submitted by the initiator against the registered address in the GST database. Clients were submitting incorrect addresses that went undetected until government filing.
- Added a validation step that compares ClearTax API response address with initiator-submitted address before invoice generation proceeds.
- Error thrown with clear message: *"GSTIN address does not match the address provided by the initiator."*

**2. Insecure Invoice Download Links (SMS):**
Invoice links sent via SMS were publicly accessible URLs — anyone with the link could download any invoice.
- Replaced static links with **time-limited signed URLs** (AWS S3 presigned URLs, 15-min TTL).
- SMS now contains a secure signed link that expires — even if intercepted, it's useless after expiry.
- B2B invoices additionally require a session token for download.

Both fixes were compliance-critical — the GSTIN one would have caused GST filing rejections.`,
      },
      {
        icon: 'lightbulb',
        title: 'UDYAM (MSME) API Migration & Async Payment Callbacks Without Invoice Dependency',
        content: `**UDYAM Migration (Surepass → TimbleGlance):**
The previous MSME verification provider (Surepass) had uptime issues. Migrated to TimbleGlance API:
\`POST https://www.timbleglance.com/api/Verify_Udyam\` with \`registration_no\` payload.
- Wrote a **provider-agnostic adapter layer** — the rest of the codebase calls a single \`verifyUdyam()\` function; only the adapter knows which provider is active.
- Response schema differences handled inside the adapter with field mapping.
- Zero changes required in controllers or business logic.

**Payment Callback Decoupling:**
Previously, the payment completion callback waited for invoice generation to finish before firing. Invoice generation (ClearTax signing, PDF rendering) can take 3–10 seconds.
- Decoupled callback from invoice: callback fires immediately on payment success with payment details.
- Invoice is generated async; if invoice is ready it's included in callback payload, otherwise omitted.
- Clients receive payment confirmation instantly — invoice arrives in a follow-up event or can be fetched via a separate endpoint.

This reduced client-visible payment confirmation latency from ~10s to <500ms.`,
      },
      {
        icon: 'database',
        title: 'Multi-Page Invoice Calculation Fix & SMS/Email Notification Pipeline',
        content: `**Invoice Calculation Bug (Multi-page with GST):**
For payments with >3 line items and GST enabled, the invoice split across 2 pages. Page 1 showed line item charges; Page 2 showed GST + processing fees. But both pages displayed the *cumulative total* — meaning Page 1 showed the full amount including GST that wasn't on that page yet.
- Fixed subtotal calculation to be page-scoped: each page shows only its own subtotals.
- Final total remains on the last page as a cumulative.
- Required understanding the PDF generation pipeline and modifying the template rendering logic.

**SMS/Email Notification Pipeline:**
If a payment link was created with only a mobile number (no email), the system didn't send SMS on payment success — the signed invoice was silently dropped.
- Added fallback: if \`email_id\` is null but \`mobile\` is present, trigger SMS with a secure invoice link.
- SMS triggered for: payment link invitation, payment success, and invoice ready events.
- Email pipeline unchanged; SMS and email now operate independently.`,
      },
    ],
    tech: ['Node.js', 'Express.js', 'MongoDB', 'Redis', 'AWS S3', 'ClearTax API', 'TimbleGlance API', 'REST APIs', 'Cron Jobs', 'JWT', 'Presigned URLs', 'Webhooks'],
    learnings: [
      'Redis SETNX is the cleanest primitive for distributed mutual exclusion — simpler than any library.',
      'Idempotency keys must be designed before writing retry logic, not bolted on after.',
      'Decoupling async side-effects (invoice gen) from critical-path responses (payment confirmation) is always worth it.',
      'Provider-agnostic adapters make third-party migrations near-zero-risk.',
      'Security in fintech is not optional — presigned URLs, TTLs, and session validation are baseline, not bonuses.',
      'Financial systems demand page-level accuracy, not just total accuracy.',
    ],
  },
};


const iconMap: Record<string, React.ReactNode> = {
  zap: <Zap size={18} />,
  wrench: <Wrench size={18} />,
  alert: <AlertTriangle size={18} />,
  lightbulb: <Lightbulb size={18} />,
  shield: <Shield size={18} />,
  database: <Database size={18} />,
};

const renderInline = (text: string) =>
  text.split(/(\*\*.*?\*\*|`[^`]+`)/g).map((p, j) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={j} className="text-white">{p.slice(2, -2)}</strong>;
    if (p.startsWith('`') && p.endsWith('`')) {
      return <code key={j} className="px-1 py-0.5 text-[0.8em] bg-terminal-green/10 text-terminal-green/90 rounded-sm">{p.slice(1, -1)}</code>;
    }
    return p;
  });

const renderContent = (text: string) => {
  return text.split('\n').map((line, i) => {
    if (line.startsWith('- ')) {
      return (
        <li key={i} className="flex gap-2 text-gray-300 text-sm leading-relaxed">
          <span className="text-terminal-green shrink-0 mt-0.5">›</span>
          <span>{renderInline(line.slice(2))}</span>
        </li>
      );
    }
    if (line.trim() === '') return <div key={i} className="h-2" />;
    // A line that is only **text** is a sub-heading (e.g. phases inside one section)
    if (/^\*\*[^*]+\*\*$/.test(line.trim()) && !line.trim().endsWith(':**')) {
      return (
        <h3 key={i} className="text-sm font-bold text-terminal-green mt-4 pt-3 border-t border-terminal-green/15">
          {line.trim().slice(2, -2)}
        </h3>
      );
    }
    return (
      <p key={i} className="text-gray-300 text-sm leading-relaxed">
        {renderInline(line)}
      </p>
    );
  });
};

const LEARNINGS_PREVIEW = 5;

// Splits a section into its first paragraph (the Problem) and everything after it
const splitContent = (content: string) => {
  const idx = content.indexOf('\n\n');
  return idx === -1 ? { summary: content, rest: '' } : { summary: content.slice(0, idx), rest: content.slice(idx + 2) };
};

const ExperienceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const log = id ? devlogs[id] : null;
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [showAllLearnings, setShowAllLearnings] = useState(false);

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const jumpTo = (i: number) => {
    setOpen((prev) => new Set(prev).add(i));
    document.getElementById(`section-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!log) {
    return (
      <div className="min-h-screen bg-terminal-black text-terminal-green font-mono flex items-center justify-center">
        <div className="text-center">
          <p className="text-2xl mb-4">404 – devlog not found</p>
          <Link to="/" className="text-sm border border-terminal-green/40 px-4 py-2 hover:bg-terminal-green/10">
            ← back to portfolio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-terminal-black text-terminal-green font-mono">
      {/* CRT Overlay */}
      <div className="fixed inset-0 pointer-events-none z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-10" />

      <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
        {/* Back */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-terminal-green/60 hover:text-terminal-green transition-colors mb-10 group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          back to portfolio
        </Link>

        {/* Header */}
        <div className="border border-terminal-green/30 p-6 mb-10 bg-terminal-green/5">
          <div className="text-xs text-terminal-green/50 mb-2 font-mono">{'>'} cat devlog.md</div>
          <h1 className="text-3xl font-bold text-white mb-1">{log.role}</h1>
          <p className="text-terminal-green text-lg mb-4">{log.company}</p>
          {log.progression && <p className="text-xs text-terminal-green/60 -mt-2 mb-4">{log.progression}</p>}
          <div className="flex flex-wrap gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1.5"><Calendar size={12} />{log.period}</span>
            <span className="flex items-center gap-1.5"><MapPin size={12} />{log.location}</span>
          </div>
        </div>

        {/* Overview */}
        <div className="mb-10">
          <p className="text-xs text-terminal-green/50 mb-3 font-mono">{'>'} overview</p>
          <p className="text-gray-300 leading-relaxed text-sm border-l-2 border-terminal-green/30 pl-4">{log.overview}</p>
        </div>

        {/* Contents */}
        <div className="mb-10 border border-terminal-green/20 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-terminal-green/50 font-mono">{'>'} ls ./devlog</p>
            <button
              onClick={() =>
                setOpen(open.size === log.sections.length ? new Set() : new Set(log.sections.map((_: any, i: number) => i)))
              }
              className="text-xs text-terminal-green/60 hover:text-terminal-green transition-colors"
            >
              {open.size === log.sections.length ? 'collapse all' : 'expand all'}
            </button>
          </div>
          <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
            {log.sections.map((section: any, i: number) => (
              <li key={i}>
                <button
                  onClick={() => jumpTo(i)}
                  className="flex gap-2 text-left text-sm text-gray-300 hover:text-terminal-green transition-colors"
                >
                  <span className="text-terminal-green/50 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                  <span>{section.title.split(' — ')[0]}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {/* Sections */}
        <div className="space-y-4">
          {log.sections.map((section: any, i: number) => {
            const { summary, rest } = splitContent(section.content);
            const isOpen = open.has(i);
            return (
              <div
                key={i}
                id={`section-${i}`}
                className={`scroll-mt-6 border p-6 transition-colors ${isOpen ? 'border-terminal-green/40' : 'border-terminal-green/20 hover:border-terminal-green/40'}`}
              >
                <button onClick={() => toggle(i)} className="w-full text-left" aria-expanded={isOpen}>
                  <h2 className="flex items-start gap-3 text-lg font-bold text-white">
                    <span className="text-terminal-green/50 text-sm font-mono mt-1 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-terminal-green mt-1 shrink-0">{iconMap[section.icon]}</span>
                    <span className="flex-1">{section.title}</span>
                    <ChevronDown
                      size={18}
                      className={`text-terminal-green/60 mt-1 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </h2>
                </button>
                <ul className="space-y-2 mt-4">{renderContent(summary)}</ul>
                {rest && isOpen && <ul className="space-y-2 mt-2">{renderContent('\n' + rest)}</ul>}
                {rest && !isOpen && (
                  <button onClick={() => toggle(i)} className="mt-3 text-xs text-terminal-green/60 hover:text-terminal-green transition-colors">
                    {'> read more'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Learnings */}
        <div className="mt-10 border border-terminal-green/30 p-6 bg-terminal-green/5">
          <h2 className="text-lg font-bold text-white mb-4">{'>'} key_learnings</h2>
          <ul className="space-y-2">
            {(showAllLearnings ? log.learnings : log.learnings.slice(0, LEARNINGS_PREVIEW)).map((l: string, i: number) => (
              <li key={i} className="flex gap-2 text-sm text-gray-300">
                <span className="text-terminal-green shrink-0">✓</span>
                <span>{renderInline(l)}</span>
              </li>
            ))}
          </ul>
          {log.learnings.length > LEARNINGS_PREVIEW && (
            <button
              onClick={() => setShowAllLearnings((v) => !v)}
              className="mt-4 text-xs text-terminal-green/60 hover:text-terminal-green transition-colors"
            >
              {showAllLearnings ? '> show less' : `> show all ${log.learnings.length}`}
            </button>
          )}
        </div>

        {/* Tech stack */}
        <div className="mt-8">
          <p className="text-xs text-terminal-green/50 mb-3 font-mono">{'>'} tech_used</p>
          <div className="flex flex-wrap gap-2">
            {log.tech.map((t: string) => (
              <span key={t} className="px-3 py-1 text-xs font-mono border border-terminal-green/30 text-terminal-green/70 hover:text-terminal-green hover:border-terminal-green/60 transition-colors">
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-terminal-green/20 text-center">
          <Link to="/" className="text-sm text-terminal-green/50 hover:text-terminal-green transition-colors">
            ← back to portfolio
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ExperienceDetail;
