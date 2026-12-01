# BEAT Comprehensive Audit Report

> **Public demo note:** Internal engineering audit of a synthetic-data demo. Persona names, segment labels (Personal Banking, Private Wealth, Retail Wealth, Affluent, Emerging Affluent) and "authoritative/stub" wording are demo taxonomy only. See [public-demo-disclaimer.md](public-demo-disclaimer.md).

**Audited:** `<repo-root>`  
**Date:** 11 Jun 2026  
**Smoke tests:** `npm run build` ✅ · Convex queries run against linked dev deployment

---

## 1. Data inventory

### Convex tables (schema: `convex/schema.ts`)

| Table | Purpose | Approx. rows (seeded) |
|-------|---------|----------------------|
| `facts` | Canonical Personal Banking/Private Wealth metrics | ~400–500 fact rows (MY ~150–200, ASEAN stubs ~70, Private Wealth/GROUP wealth ~100) |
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
| **MY** | `personal_banking` | Retail Wealth (`all`, **Affluent**, **Emerging Affluent**) | YTD Apr `2026-04` | business_shape, business_momentum, wealth, deposit_nim, casa_product_rates, loan_nim, credit_costs | **Seeded demo data** (synthetic) |
| **SG/TH/ID/VN** | `personal_banking` | Retail Wealth `all` only | YTD Apr `2026-04` | business_shape (3 metrics), momentum (2), wealth (`fees_total` only), deposit_nim, loan_nim, credit_costs | **Stub** (`aseanStubs.ts`) |
| **GROUP** | `private_banking` | **Private Wealth** (Private Bank/Private Client/all) | YTD Mar `2026-03` | wealth only | **Synthetic stub** (`privateBankingStubs.ts`) |
| **GROUP** | `group` | **Retail Wealth** `all` | YTD Mar `2026-03` | wealth only | **Synthetic stub** (group Retail Wealth rollup — not Emerging Affluent) |
| **GROUP** | `personal_banking` | Retail Wealth Emerging Affluent (derived) | YTD Apr `2026-04` | Rollup of per-country facts | **Derived** (FX → SGD in `metrics.ts`) |

**Not seeded anywhere:** `clientGroup=hnw`, per-country Private Wealth, per-country Affluent/Emerging Affluent outside MY.

### Seed pipeline (`npm run convex:seed:all`)

1. `seedPersonalBankingMalaysia` — MY rich Personal Banking  
2. `seedPrivateBankingStubs` — GROUP Private Wealth + GROUP Retail Wealth (synthetic Mar Q1)  
3. `seedAseanStubs` — SG/TH/ID/VN thin Personal Banking  
4. `seedAseanProxy` — derives `performance*` / segments / pricing / ops / narratives from facts + synthetic formulas

### Wealth reference data (local, not in repo)

**Not present in the repository.** Seed values are synthetic; code metadata only carries source tags:

- `privateBankingStubs.ts` → `demo_pack_2026_q1`, `synthetic_fixture`, period `2026-03`
- `personalBankingMalaysia.ts` → demo reference values for the Affluent wealth block

**Seeded synthetic data (Mar Q1):** Private Wealth fees/AUM/invested/customers/RM HC/productivity (Private Bank/Private Client/all); GROUP Retail Wealth fees/AUM/invested/customers/RM HC.

**Not seeded:** Per-country Emerging Affluent, per-country Private Wealth, MY Personal Banking P&L (Apr YTD seeded separately), ASEAN proxy performance derivatives.

---

## 2. Authoritative vs stub matrix

| Scope | Retail Wealth (Affluent/Emerging Affluent) | Private Wealth (Private Bank/Private Client) | Personal Banking business shape |
|-------|-----------------|--------------|-------------------|
| **MY** | Emerging Affluent: authoritative (`emerging_affluent_*` metrics). Affluent: authoritative (~25 `affluent` rows). `all`: authoritative. | Not seeded | Authoritative (Apr YTD) |
| **SG/TH/ID/VN** | **Stub fallback** — only `clientGroup=all`; Emerging Affluent queries merge `all` book via `factsForCountry()` | Not seeded | Stub (3 headline metrics) |
| **GROUP** | Retail Wealth group book from **synthetic Mar Q1 seed** (`segment=group`). Emerging Affluent rollup **derived** from country facts (mostly stubs + MY Emerging Affluent) | **Synthetic Mar Q1 seed** at GROUP only | Derived SGD rollup from facts |

### Emerging Affluent coverage gap (confirmed smoke test)

`metrics:getWealthMetrics {"countryCode":"GROUP","clientGroup":"emerging_affluent"}` returns **both**:

- `fees_total` (SGD rollup of all-book stub fees per country)
- `emerging_affluent_fees_total` and other `emerging_affluent_*` (MY-only authoritative)

Non-MY Emerging Affluent asks get **country-level `all` book masquerading as Emerging Affluent** via fallback in `convex/metrics.ts` `factsForCountry()`.

---

## 3. Known inconsistencies

### Period alignment (P0)

| Dataset | `periodKey` | `asOf` |
|---------|-------------|--------|
| MY / ASEAN Personal Banking facts | `2026-04` YTD | `2026-04-30` |
| Private Wealth + GROUP Retail Wealth (synthetic) | `2026-03` YTD | `2026-03-31` |
| ASEAN proxy tables | n/a | **`2026-06-11`** |
| Default tool/query period | **`2026-04`** | — |

**Smoke test:** `getPrivateWealthMetrics` with default period returns **empty rows**; `periodKey: "2026-03"` returns full Private Wealth data.

### Metric definition mismatches

- **`revenue_sgd_m`** (performance API) vs **`income_total`** (business shape): linked at seed time via FX, but performance also stores **synthetic** NII (59–60% of revenue), CASA/loan growth (hardcoded `CASA_BASE`/`LOAN_BASE`), and customer counts (formula from revenue).
- **`casa_growth_pct`** in performance ≠ **`deposits_casa`** in momentum facts (different semantics; smoke: SG CASA growth 2.8% vs deposits_casa in billions).
- **Provenance mislabel:** `get_performance_vs_plan` / `analyze_plan_variance` claim `convex_personal_banking_facts` but read **`performanceCountryMetrics`** (`convex_asean_proxy` path).
- **`getPersonalBankingMomentum`** provenance uses `toolName: "get_wealth_momentum"` (wrong catalog entry for `/sources`).

### Currency

- Static FX in three places: `convex/metrics.ts`, `convex/seed/aseanProxy.ts`, `src/config/fx-rates.ts` (all identical today; no live rates).
- GROUP rollups convert money to SGD; country views stay LCY.

### Emerging Affluent semantic leak

`getBusinessShape` with `clientGroup=emerging_affluent` for MY returns **full P&L** (`income_total`, mortgage, etc.) tagged `clientGroup=emerging_affluent` — these are **`all`-book facts merged in**, not Emerging Affluent-segment P&L.

---

## 4. Agent routing risks

| Risk | Where | Impact |
|------|-------|--------|
| Emerging Affluent → GROUP default | `resolveScope()`, `defaultPersonalBankingCountryCode()`, `inferWealthScope()` | Correct for ASEAN Emerging Affluent; still wrong data for non-MY |
| Emerging Affluent fallback to `all` book | `factsForCountry()` in `metrics.ts` | SG/TH/ID/VN Emerging Affluent answers use whole-market stubs |
| Private Wealth vs Retail Wealth mix | Group Retail Wealth in `privateBankingStubs` vs Personal Banking Retail Wealth per country | Agent may cite GROUP Mar Retail Wealth vs MY Apr Retail Wealth in one answer |
| Private Wealth empty at default period | `getPrivateWealthMetrics` defaults `2026-04` | Morgan / Private Bank dashboards can show **no data** |
| Wealth momentum regex matches Affluent/Emerging Affluent | `dashboard-intent.ts` | “Affluent income” may trigger wealth dashboard, not business shape |
| Alex + Private Wealth | `get_private_wealth` allowed for `group` lens at GROUP only | OK if period fixed |
| Morgan prompts mention “privilege segment” | `handle-message.ts` SUGGESTED_PROMPTS | Conflicts with Private Wealth-only guardrails (privilege = Retail Wealth/segments) |
| History-based country carry | `inferDashboardScope()` / `inferWealthScope()` | Follow-up may inherit wrong country |
| `get_business_shape` vs `get_performance_vs_plan` | system-prompt says prefer business_shape for country Personal Banking | Model may still pick performance (different asOf, synthetic metrics) |

**Dashboard intent edge cases:**

- CASA growth sets `include_performance=true` and suppresses segments when strict CASA mode — good.
- “Wealth” / “Affluent” / “Emerging Affluent” in text triggers `include_wealth_momentum` — can miss deposit NIM or business shape the user wanted.
- Group lens defaults scope to GROUP when no country — good for Alex; bad if user meant a single market without naming it.

---

## 5. Auditability / provenance gaps

| Tool | Executive label (`report-catalog.ts`) | Freshness label | Gaps |
|------|--------------------------------------|-----------------|------|
| `get_business_shape` | ✅ | MY authoritative / other stub | Emerging Affluent scope shows misleading freshness |
| `get_wealth_momentum` | ✅ | Per country | Non-MY Emerging Affluent still “stub” but presented in ASEAN bundle |
| `get_private_wealth` | ✅ | Always `convex_personal_banking_facts` freshness from scope | **No “demo Mar Q1” label**; empty at default period |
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
| **Alex** (`group`) | All tools; Private Wealth at GROUP only | Full ASEAN; group rollup |
| **Jordan** (`personal_banking`) | All except Private Wealth-only restriction | Personal Banking products; Affluent/Emerging Affluent routing |
| **Morgan** (`private_banking`) | **`get_private_wealth` + `create_dashboard_link` only** | GROUP Private Wealth |
| **Sam** (`marketing`) | All except Private Wealth block | Segments; deposits/cards products |
| **Avery** (`operations`) | All except Private Wealth block | Ops metrics for group/ops lens only |
| **Jamie** (`credit`) | All except Private Wealth block | Mortgages, PL, cards |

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
| `BEAT_DASHBOARD_SECRET` | Recommended prod | Else falls back to bot token / OpenAI key |
| Convex seed on deploy | **Manual** | `npm run convex:seed:all` — not in CI/build |
| Convex crons | Needs `convex deploy` | 30-day audit purge |
| Vercel ↔ Convex sync | **Both env vars must target same deployment** | Build ✅; no automated Convex deploy in `vercel.json` |
| ESLint | Basic Next.js only | **No `@convex-dev/eslint-plugin`** despite workspace rules |

---

## 8. Prioritized recommendations

### P0 — Data correctness / user-facing wrong answers

1. **Fix Private Wealth default period** — default `getPrivateWealthMetrics` / tools to `2026-03` or align Private Wealth seed to `2026-04`.
2. **Stop Emerging Affluent `all`-book fallback** for business_shape / momentum outside MY — return explicit gaps or stub flag per country.
3. **Deduplicate GROUP Emerging Affluent wealth** — exclude `fees_total` when `emerging_affluent_*` metrics exist, or separate tools for “Emerging Affluent book” vs “market all-book”.
4. **Align `asOf` dates** across facts, proxy tables, and provenance (Jun 11 proxy vs Apr 30 facts confuses executives).

### P1 — Routing & auditability

5. Fix provenance: `get_performance_vs_plan` → `convex_asean_proxy`; `getPersonalBankingMomentum` → `get_momentum`.
6. Add `create_dashboard_link` to `report-catalog.ts`; tag Private Wealth provenance as `synthetic demo (Mar 2026 Q1)`.
7. Update Morgan suggested prompts to Private Wealth/AUM language (remove “privilege segment”).
8. Seed explicit **SG/TH/ID/VN Emerging Affluent** rows or document “MY-only Emerging Affluent detail” in tool responses.

### P2 — Production hardening

9. Add seed + Convex deploy to CI; document Vercel env checklist.
10. Keep seed provenance in `demo_pack_2026_q1` metadata.
11. Add `@convex-dev/eslint-plugin` and Convex argument validators on public queries.
12. Replace synthetic CASA/NII/customer formulas in `aseanProxy` seed with fact-backed fields or label as “modeled proxy”.

---

## Smoke test results

| Query | Result |
|-------|--------|
| MY Emerging Affluent `getBusinessShape` | Returns full P&L as `clientGroup=emerging_affluent` (fallback leak) |
| GROUP Private Wealth default (`2026-04`) | **Empty rows** |
| GROUP Private Wealth `2026-03` | Fees, AUM, RM HC populated (SGD, synthetic metadata) |
| SG `getBusinessShape` | Stub: income, net profit, CIR only |
| `aseanProxy:getPerformanceVsPlan` | SG CASA 2.8% vs plan 3.4%; asOf **2026-06-11** |
| `npm run build` | **Pass** (Next.js 16.2.7) |

---

## Executive summary (10 bullets)

1. **Malaysia Personal Banking is the only authoritative dataset** — full domains, Affluent/Emerging Affluent wealth, Apr YTD `2026-04`; all other ASEAN markets are thin stubs.
2. **Private Wealth/GROUP Retail Wealth comes from the synthetic Mar 2026 Q1 seed** (`2026-03`) but agents default to **`2026-04`**, returning **empty Private Wealth data** today.
3. **Emerging Affluent is ASEAN-wide in routing** but **only MY has real Emerging Affluent metrics**; other countries fall back to `clientGroup=all` book — documented in `docs/emerging-affluent-data-coverage.md` and confirmed in Convex.
4. **GROUP Emerging Affluent wealth rollups mix** stub `fees_total` with MY `emerging_affluent_*` metrics — risk of double-counting or confusion.
5. **`revenue_sgd_m` performance view** is a **derived cache** with synthetic NII/CASA/customers — not the same as `income_total` / `deposits_casa` facts.
6. **Three different `asOf` dates** in play: Apr 30 facts, Mar 31 Private Wealth seed, Jun 11 proxy — period alignment is a leadership-trust issue.
7. **Agent guardrails are strong** on Private Wealth/Retail Wealth separation and Morgan tool lockdown; **weaker** on Emerging Affluent fallback semantics and Private Wealth period defaults.
8. **Provenance exists** but has mis-tagged sources, missing dashboard catalog entry, and no demo-period disclosure for Private Wealth.
9. **Production build passes**; runtime needs Convex URL, OpenAI, Telegram, seeds on deployment, and matching Vercel/Convex env.
10. **All figures are synthetic** — encoded in `privateBankingStubs` / `personalBankingMalaysia`; nothing outside Private Wealth/GROUP Retail Wealth and MY is seeded.
