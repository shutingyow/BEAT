# dbt + Semantic Layer (Phase 1)

BEAT's analytical source of truth is moving from Convex to a warehouse
(Neon Postgres) modelled with dbt, with governed metrics served by the hosted
dbt Semantic Layer (dbt Cloud GraphQL API). Convex remains the **runtime**
store: dashboard tokens, audit events, Telegram state, and — until the
feature flag flips — the agent's data queries.

## Architecture

```
Convex (facts, metricDefinitions)          ← runtime + seed source of truth
        │  scripts/sync-convex-to-neon (full-refresh bootstrap)
        ▼
Neon Postgres  raw_convex.*                ← raw landing zone
        │  dbt (dbt/ project): staging → intermediate → marts
        ▼
analytics_marts.fct_financial_metric_observation + dims + 4 marts
        │  MetricFlow semantic models + metrics (dbt Cloud Semantic Layer)
        ▼
GraphQL SL API  ←──  src/lib/data/semantic-layer-client.ts
                     (feature flag USE_DBT_SEMANTIC_LAYER, default false;
                      agent tools stay on Convex until parity is proven)
```

## Phase 1 scope (minimal)

Only `facts` + `metricDefinitions` are synced. That covers four question
families:

| Area | Mart | Semantic metrics |
|------|------|------------------|
| Business shape | `mart_business_shape` | `income_total`, `net_profit`, `cir_pct` |
| Business momentum | `mart_business_momentum` | `deposits_total`, `deposits_casa`, `aum_total`, `cards_net_fees`, `customers_total` |
| Plan variance | `mart_performance_vs_plan` | `*_budget`, `*_variance`, `*_plan_attainment_pct` |
| Data freshness | `mart_data_freshness` | `observation_count`, `stub_observation_count`, `stub_coverage_pct` |

Out of scope for Phase 1: wealth (Private Wealth/Retail Wealth drilldowns), NIM, credit costs,
performance/customer/pricing/operational tables, narratives.

## Semantics that must not drift

1. **Reported YTD snapshots.** YTD values are stored as source-reported
   snapshots (exactly as seeded in Convex). dbt preserves them verbatim —
   they are never derived by summing months and never summed across periods.
2. **GROUP rollups from leaf countries.** Additive money metrics are
   converted to SGD millions (FX seed mirrors `src/config/fx-rates.ts`) and
   GROUP totals are computed by summing MY/SG/TH/ID/VN rows. Semantic metric
   filters exclude GROUP-coded rows to prevent double counting.
3. **Ratios are non-additive.** `cir_pct` (and any pct/bps/ratio metric) is a
   reported snapshot valid only at a single country × period. Never sum or
   average; recompute group ratios from components.
4. **Stub disclosure.** Every observation carries `provenance_class`
   (`authoritative` = MY seed, `derived` = GROUP computations, `stub` =
   other markets). Stubs are queryable, but any agent answer that touches a
   non-authoritative row **must say so** — e.g. "SG figures are illustrative
   stubs, not reported actuals." The `provenance_class` dimension and the
   freshness metrics exist precisely so responses can make that disclosure;
   this matches the existing Convex-path behaviour
   (`convex/lib/provenance.ts`, audit provenance records).

## Setup checklist

1. **Neon**: create project + `pulse` database; copy the pooled connection
   string (`sslmode=require`).
2. **Raw load**: `psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/ddl.sql`,
   then `node --env-file=.env.local scripts/sync-convex-to-neon/sync.mjs --apply`
   (or load `fixtures/raw_convex_fixture.sql` without Convex creds).
   Requires the `exportWarehouse` queries to be deployed
   (`npx convex dev` / `npx convex deploy`).
3. **dbt Cloud trial**: new project → Postgres connection to Neon → repo with
   project subdirectory `dbt` → run `dbt seed && dbt run && dbt test`.
4. **Validate locally (optional)**: `pip install dbt-postgres`, copy
   `dbt/profiles.yml.example` to `~/.dbt/profiles.yml`, then `dbt parse`
   inside `dbt/`. `dbt parse` also builds the semantic manifest, so it
   validates the MetricFlow YAML.
5. **Enable Semantic Layer**: dbt Cloud → project settings → Semantic Layer →
   attach to the environment that ran the job → create a *Semantic Layer
   Only* service token. Record host + environment ID + token.
6. **Next.js env** (`.env.local`):

   ```bash
   USE_DBT_SEMANTIC_LAYER=false   # keep false — shadow mode only in Phase 1
   DBT_SL_HOST=https://semantic-layer.cloud.getdbt.com   # region-specific
   DBT_SL_ENVIRONMENT_ID=123456
   DBT_SL_TOKEN=dbtc_xxx                                  # never commit
   ```

The gateway stub is `src/lib/data/semantic-layer-client.ts`. Agent tools are
**not** switched in Phase 1; the Convex query path remains the default and
the Telegram/Convex production path is untouched.

## Version assumption

Semantic model YAML targets the current MetricFlow spec (dbt Core 1.9+ /
dbt Cloud "Latest" release track): top-level `semantic_models` and `metrics`
keys, and a time spine declared via the `time_spine` model config
(`dbt/models/marts/marts.yml`). If the trial account is pinned to an older
release track, the same YAML parses on any dbt ≥ 1.9.

## Later phases (not built yet)

- Wealth drilldowns (Private Wealth/Retail Wealth, Affluent/Emerging Affluent fee trees) as their own semantic
  models; the exclusivity tests in `dbt/tests/` already guard the taxonomy.
- Incremental sync (Convex → Neon CDC instead of full refresh).
- Switching agent tools to the SL behind `USE_DBT_SEMANTIC_LAYER=true` after
  shadow-mode parity checks.
