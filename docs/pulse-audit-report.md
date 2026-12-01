# PULSE Comprehensive Audit Report

> **Public demo note:** Internal engineering audit of a synthetic-data demo. Persona names, segment labels (PFS, GPB, GPFS, ACG, EACG) and "authoritative/stub" wording are demo taxonomy only. See [public-demo-disclaimer.md](public-demo-disclaimer.md).

**Audited:** `<repo-root>`  
**Date:** 11 Jun 2026  
**Smoke tests:** `npm run build` ✅ · Convex queries run against linked dev deployment

---

## 1. Data inventory

### Convex tables (schema: `convex/schema.ts`)

| Table | Purpose | Approx. rows (seeded) |
|-------|---------|----------------------|
| `facts` | Canonical PFS/GPB metrics | ~400–500 fact rows (MY ~150–200, ASEAN stubs ~70, GPB/GROUP wealth ~100) |
| `metricDefinitions` | Metric labels/domains | Grows with seeds |
| `performanceCountryMetrics` | Cached SGD performance | 6 (SG, MY, TH, ID, VN, GROUP) |
| `performanceProductMetrics` | Product-level performance | 30 (5 countries × 6 products) |
| `customerSegments` | mass / affluent / privilege | 15 (5 × 3) |
| `pricingInsights` | Rate competitiveness | 30 (5 × 6 products) |
| `operationalMetrics` | CTI, channel mix | 5 |
| `narratives` | Weekly market narratives | 6 |
| `auditEvents` | Telegram turn audit | Runtime (30-day purge cron) |

### Coverage matrix: country × segment × channel × domain

| Country | Segment | Channel | Period | Domains seeded | Depth |
|---------|---------|---------|--------|----------------|-------|
| **MY** | `pfs` | GPFS (`all`, **ACG**, **EACG**) | YTD Apr `2026-04` | business_shape, business_momentum, wealth, deposit_nim, casa_product_rates, loan_nim, credit_costs | **Seeded demo data** (synthetic) |
| **SG/TH/ID/VN** | `pfs` | GPFS `all` only | YTD Apr `2026-04` | business_shape (3 metrics), momentum (2), wealth (`fees_total` only), deposit_nim, loan_nim, credit_costs | **Stub** (`aseanStubs.ts`) |
| **GROUP** | `private_banking` | **GPB** (PB/PCG/all) | YTD Mar `2026-03` | wealth only | **Synthetic stub** (`gpbStubs.ts`) |
| **GROUP** | `group` | **GPFS** `all` | YTD Mar `2026-03` | wealth only | **Synthetic stub** (group GPFS rollup — not EACG) |
| **GROUP** | `pfs` | GPFS EACG (derived) | YTD Apr `2026-04` | Rollup of per-country facts | **Derived** (FX → SGD in `metrics.ts`) |

**Not seeded anywhere:** `clientGroup=hnw`, per-country GPB, per-country ACG/EACG outside MY.

### Seed pipeline (`npm run convex:seed:all`)

1. `seedPfsMalaysia` — MY rich PFS  
2. `seedGpbStubs` — GROUP GPB + GROUP GPFS wealth (synthetic Mar Q1)  
3. `seedAseanStubs` — SG/TH/ID/VN thin PFS  
4. `seedAseanProxy` — derives `performance*` / segments / pricing / ops / narratives from facts + synthetic formulas

### Wealth reference data (local, not in repo)

**Not present in the repository.** Seed values are synthetic; code metadata only carries source tags:

- `gpbStubs.ts` → `demo_pack_2026_q1`, `synthetic_fixture`, period `2026-03`
- `pfsMalaysia.ts` → demo reference values for the ACG wealth block

**Seeded synthetic data (Mar Q1):** GPB fees/AUM/invested/customers/RM HC/productivity (PB/PCG/all); GROUP GPFS fees/AUM/invested/customers/RM HC.

**Not seeded:** Per-country EACG, per-country GPB, MY PFS P&L (Apr YTD seeded separately), ASEAN proxy performance derivatives.

---

## 2. Authoritative vs stub matrix

| Scope | GPFS (ACG/EACG) | GPB (PB/PCG) | PFS business shape |
|-------|-----------------|--------------|-------------------|
| **MY** | EACG: authoritative (`eacg_*` metrics). ACG: authoritative (~25 `acg` rows). `all`: authoritative. | Not seeded | Authoritative (Apr YTD) |
| **SG/TH/ID/VN** | **Stub fallback** — only `clientGroup=all`; EACG queries merge `all` book via `factsForCountry()` | Not seeded | Stub (3 headline metrics) |
| **GROUP** | GPFS group book from **synthetic Mar Q1 seed** (`segment=group`). EACG rollup **derived** from country facts (mostly stubs + MY EACG) | **Synthetic Mar Q1 seed** at GROUP only | Derived SGD rollup from facts |

### EACG coverage gap (confirmed smoke test)

`metrics:getWealthMetrics {"countryCode":"GROUP","clientGroup":"eacg"}` returns **both**:

- `fees_total` (SGD rollup of all-book stub fees per country)
- `eacg_fees_total` and other `eacg_*` (MY-only authoritative)

Non-MY EACG asks get **country-level `all` book masquerading as EACG** via fallback in `convex/metrics.ts` `factsForCountry()`.

---

## 3. Known inconsistencies

### Period alignment (P0)

| Dataset | `periodKey` | `asOf` |
|---------|-------------|--------|
| MY / ASEAN PFS facts | `2026-04` YTD | `2026-04-30` |
| GPB + GROUP GPFS (synthetic) | `2026-03` YTD | `2026-03-31` |
| ASEAN proxy tables | n/a | **`2026-06-11`** |
| Default tool/query period | **`2026-04`** | — |

**Smoke test:** `getGpbWealthMetrics` with default period returns **empty rows**; `periodKey: "2026-03"` returns full GPB data.

### Metric definition mismatches

- **`revenue_sgd_m`** (performance API) vs **`income_total`** (business shape): linked at seed time via FX, but performance also stores **synthetic** NII (59–60% of revenue), CASA/loan growth (hardcoded `CASA_BASE`/`LOAN_BASE`), and customer counts (formula from revenue).
- **`casa_growth_pct`** in performance ≠ **`deposits_casa`** in momentum facts (different semantics; smoke: SG CASA growth 2.8% vs deposits_casa in billions).
- **Provenance mislabel:** `get_performance_vs_plan` / `analyze_plan_variance` claim `convex_pfs_facts` but read **`performanceCountryMetrics`** (`convex_asean_proxy` path).
- **`getPfsMomentum`** provenance uses `toolName: "get_wealth_momentum"` (wrong catalog entry for `/sources`).

### Currency

- Static FX in three places: `convex/metrics.ts`, `convex/seed/aseanProxy.ts`, `src/config/fx-rates.ts` (all identical today; no live rates).
- GROUP rollups convert money to SGD; country views stay LCY.

### EACG semantic leak

`getBusinessShape` with `clientGroup=eacg` for MY returns **full P&L** (`income_total`, mortgage, etc.) tagged `clientGroup=eacg` — these are **`all`-book facts merged in**, not EACG-segment P&L.

---

## 4. Agent routing risks

| Risk | Where | Impact |
|------|-------|--------|
| EACG → GROUP default | `resolveScope()`, `defaultPfsCountryCode()`, `inferWealthScope()` | Correct for ASEAN EACG; still wrong data for non-MY |
| EACG fallback to `all` book | `factsForCountry()` in `metrics.ts` | SG/TH/ID/VN EACG answers use whole-market stubs |
| GPB vs GPFS mix | Group GPFS in `gpbStubs` vs PFS GPFS per country | Agent may cite GROUP Mar GPFS vs MY Apr GPFS in one answer |
| GPB empty at default period | `getGpbWealthMetrics` defaults `2026-04` | Morgan / PB dashboards can show **no data** |
| Wealth momentum regex matches ACG/EACG | `dashboard-intent.ts` | “ACG income” may trigger wealth dashboard, not business shape |
| Alex + GPB | `get_gpb_wealth` allowed for `group` lens at GROUP only | OK if period fixed |
| Morgan prompts mention “privilege segment” | `handle-message.ts` SUGGESTED_PROMPTS | Conflicts with GPB-only guardrails (privilege = GPFS/segments) |
| History-based country carry | `inferDashboardScope()` / `inferWealthScope()` | Follow-up may inherit wrong country |
| `get_business_shape` vs `get_performance_vs_plan` | system-prompt says prefer business_shape for country PFS | Model may still pick performance (different asOf, synthetic metrics) |

**Dashboard intent edge cases:**

- CASA growth sets `include_performance=true` and suppresses segments when strict CASA mode — good.
- “Wealth” / “ACG” / “EACG” in text triggers `include_wealth_momentum` — can miss deposit NIM or business shape the user wanted.
- Group lens defaults scope to GROUP when no country — good for Alex; bad if user meant a single market without naming it.

---

## 5. Auditability / provenance gaps

| Tool | Executive label (`report-catalog.ts`) | Freshness label | Gaps |
|------|--------------------------------------|-----------------|------|
| `get_business_shape` | ✅ | MY authoritative / other stub | EACG scope shows misleading freshness |
| `get_wealth_momentum` | ✅ | Per country | Non-MY EACG still “stub” but presented in ASEAN bundle |
| `get_gpb_wealth` | ✅ | Always `convex_pfs_facts` freshness from scope | **No “demo Mar Q1” label**; empty at default period |
| `get_performance_vs_plan` | ✅ | Wrong source tag | Should be `convex_asean_proxy`; asOf `2026-06-11` ≠ facts `2026-04-30` |
| `get_momentum` (internal) | ❌ mis-tagged as wealth | — | Wrong `toolName` in provenance |
| `create_dashboard_link` | ❌ not in catalog | Inherits child provenance | Multi-section dashboards may omit section-level labels |
| `get_drilldown` | ✅ | Delegates | — |
| `analyze_plan_variance` / `get_root_causes` / `get_recommended_actions` | ✅ | Inherit performance provenance | Synthetic metric lineage not disclosed |
| `get_operational_metrics` | ✅ | `convex_asean_proxy` | Non-group/ops lens returns **empty data** but still has provenance |

`/sources` executive formatting exists; audit events **silently skip** if Convex client missing (`handle-message.ts`).

---

## 6. Persona access

| Persona | Tools allowed | Data filter |
|---------|---------------|-------------|
| **Alex** (`group`) | All tools; GPB at GROUP only | Full ASEAN; group rollup |
| **Jordan** (`pfs`) | All except GPB-only restriction | PFS products; ACG/EACG routing |
| **Morgan** (`private_banking`) | **`get_gpb_wealth` + `create_dashboard_link` only** | GROUP GPB |
| **Sam** (`marketing`) | All except GPB block | Segments; deposits/cards products |
| **Avery** (`operations`) | All except GPB block | Ops metrics for group/ops lens only |
| **Jamie** (`credit`) | All except GPB block | Mortgages, PL, cards |

**Telegram persona resolution:**

- Default: `group` (`telegram-users.ts`)
- `TELEGRAM_USER_PERSONA_MAP`: optional JSON env — **not set in `.env.example`**; invalid JSON → warn + ignore
- `PHONE_PERSONA_MAP`: only `+6500000000` → Alex
- In-memory `/persona` override per chat ID (not persisted across server restarts)

---

## 7. Production readiness

| Dependency | Required | Notes |
|------------|----------|-------|
| `OPENAI_API_KEY` | Yes | Agent fails without it |
| `CONVEX_URL` / `NEXT_PUBLIC_CONVEX_URL` | Yes | Queries throw if missing |
| `NEXT_PUBLIC_APP_URL` | Yes for mobile dashboard links | ngrok in dev |
| `TELEGRAM_BOT_TOKEN` | Yes (Telegram channel) | Also fallback dashboard HMAC secret |
| `PULSE_DASHBOARD_SECRET` | Recommended prod | Else falls back to bot token / OpenAI key |
| Convex seed on deploy | **Manual** | `npm run convex:seed:all` — not in CI/build |
| Convex crons | Needs `convex deploy` | 30-day audit purge |
| Vercel ↔ Convex sync | **Both env vars must target same deployment** | Build ✅; no automated Convex deploy in `vercel.json` |
| ESLint | Basic Next.js only | **No `@convex-dev/eslint-plugin`** despite workspace rules |

---

## 8. Prioritized recommendations

### P0 — Data correctness / user-facing wrong answers

1. **Fix GPB default period** — default `getGpbWealthMetrics` / tools to `2026-03` or align GPB seed to `2026-04`.
2. **Stop EACG `all`-book fallback** for business_shape / momentum outside MY — return explicit gaps or stub flag per country.
3. **Deduplicate GROUP EACG wealth** — exclude `fees_total` when `eacg_*` metrics exist, or separate tools for “EACG book” vs “market all-book”.
4. **Align `asOf` dates** across facts, proxy tables, and provenance (Jun 11 proxy vs Apr 30 facts confuses executives).

### P1 — Routing & auditability

5. Fix provenance: `get_performance_vs_plan` → `convex_asean_proxy`; `getPfsMomentum` → `get_momentum`.
6. Add `create_dashboard_link` to `report-catalog.ts`; tag GPB provenance as `synthetic demo (Mar 2026 Q1)`.
7. Update Morgan suggested prompts to GPB/AUM language (remove “privilege segment”).
8. Seed explicit **SG/TH/ID/VN EACG** rows or document “MY-only EACG detail” in tool responses.

### P2 — Production hardening

9. Add seed + Convex deploy to CI; document Vercel env checklist.
10. Keep seed provenance in `demo_pack_2026_q1` metadata.
11. Add `@convex-dev/eslint-plugin` and Convex argument validators on public queries.
12. Replace synthetic CASA/NII/customer formulas in `aseanProxy` seed with fact-backed fields or label as “modeled proxy”.

---

## Smoke test results

| Query | Result |
|-------|--------|
| MY EACG `getBusinessShape` | Returns full P&L as `clientGroup=eacg` (fallback leak) |
| GROUP GPB default (`2026-04`) | **Empty rows** |
| GROUP GPB `2026-03` | Fees, AUM, RM HC populated (SGD, synthetic metadata) |
| SG `getBusinessShape` | Stub: income, net profit, CIR only |
| `aseanProxy:getPerformanceVsPlan` | SG CASA 2.8% vs plan 3.4%; asOf **2026-06-11** |
| `npm run build` | **Pass** (Next.js 16.2.7) |

---

## Executive summary (10 bullets)

1. **Malaysia PFS is the only authoritative dataset** — full domains, ACG/EACG wealth, Apr YTD `2026-04`; all other ASEAN markets are thin stubs.
2. **GPB/GROUP GPFS wealth comes from the synthetic Mar 2026 Q1 seed** (`2026-03`) but agents default to **`2026-04`**, returning **empty GPB data** today.
3. **EACG is ASEAN-wide in routing** but **only MY has real EACG metrics**; other countries fall back to `clientGroup=all` book — documented in `docs/eacg-data-coverage.md` and confirmed in Convex.
4. **GROUP EACG wealth rollups mix** stub `fees_total` with MY `eacg_*` metrics — risk of double-counting or confusion.
5. **`revenue_sgd_m` performance view** is a **derived cache** with synthetic NII/CASA/customers — not the same as `income_total` / `deposits_casa` facts.
6. **Three different `asOf` dates** in play: Apr 30 facts, Mar 31 GPB seed, Jun 11 proxy — period alignment is a leadership-trust issue.
7. **Agent guardrails are strong** on GPB/GPFS separation and Morgan tool lockdown; **weaker** on EACG fallback semantics and GPB period defaults.
8. **Provenance exists** but has mis-tagged sources, missing dashboard catalog entry, and no demo-period disclosure for GPB.
9. **Production build passes**; runtime needs Convex URL, OpenAI, Telegram, seeds on deployment, and matching Vercel/Convex env.
10. **All figures are synthetic** — encoded in `gpbStubs` / `pfsMalaysia`; nothing outside GPB/GROUP GPFS and MY is seeded.
