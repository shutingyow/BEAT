# BEAT analytics (dbt + Semantic Layer)

Phase 1 dbt project moving BEAT's analytical source of truth from Convex to
a warehouse (Neon Postgres) with metrics served by the dbt Semantic Layer.
Convex remains the runtime store (dashboard tokens, audit, Telegram).

See [docs/dbt-semantic-layer.md](../docs/dbt-semantic-layer.md) for the
architecture and phase plan.

## Layout

```
dbt/
├── dbt_project.yml
├── profiles.yml.example        # Neon Postgres template — copy, never commit real creds
├── seeds/
│   └── fx_rates_to_sgd.csv     # mirrors src/config/fx-rates.ts
├── models/
│   ├── sources/convex.yml      # raw_convex.facts / raw_convex.metric_definitions
│   ├── staging/                # stg_convex__facts, stg_convex__metric_definitions
│   ├── intermediate/           # int_facts_enriched (FX, provenance, YTD guards)
│   ├── marts/                  # fct_financial_metric_observation, dims, 4 marts, time spine
│   └── semantic_models/        # MetricFlow semantic model + Phase 1 metrics
└── tests/                      # Private Wealth/Retail Wealth + Affluent/Emerging Affluent exclusivity
```

## Data contracts (Phase 1)

- **Grain**: one observation per country × segment × client group × wealth
  scope × period × scenario × metric (`observation_key`, tested unique).
- **Reported YTD**: `period_type = 'ytd'` rows are source-reported snapshots
  as seeded in Convex. They are never derived by summing months and never
  summed across `period_key`s.
- **SGD conversion**: money metrics get `value_sgd_m` via the
  `fx_rates_to_sgd` seed. GROUP rollups are computed by **summing leaf
  countries** — additive money metrics only. Ratios (`cir_pct`) are reported
  snapshots and are never summed or averaged; recompute from components.
- **Provenance**: every row carries `provenance_class`
  (`authoritative` | `stub` | `derived`). Stubs are queryable but any answer
  touching them must be disclosed as illustrative.

## Setup

### 1. Neon

1. Create a Neon project + database (e.g. `pulse`) at https://neon.tech.
2. Grab the connection string (`postgresql://...neon.tech/pulse?sslmode=require`).
3. Create and load the raw schema (fixture works without Convex creds):

```bash
export DATABASE_URL="postgresql://...?sslmode=require"
psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/ddl.sql
# real data:
node --env-file=.env.local scripts/sync-convex-to-neon/sync.mjs --apply
# or fixture:
psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/fixtures/raw_convex_fixture.sql
```

### 2. Local dbt (optional but recommended)

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install dbt-postgres          # installs dbt-core too
cp dbt/profiles.yml.example ~/.dbt/profiles.yml   # fill in NEON_* env vars
export NEON_HOST=... NEON_USER=... NEON_PASSWORD=... NEON_DATABASE=pulse

cd dbt
dbt parse                         # validates models + semantic layer YAML
dbt seed
dbt run
dbt test
```

### 3. dbt Cloud trial + Semantic Layer

1. In dbt Cloud, create a project and connect the Neon Postgres connection
   (same host/user/password, `sslmode=require`).
2. Point the repo at this project with **Project subdirectory** = `dbt`.
3. Run a job: `dbt seed && dbt run && dbt test`.
4. Account settings → your project → **Semantic Layer** → enable it against a
   production environment; create a **Semantic Layer Only** service token.
5. Note the SL host, environment ID and token — they map to `DBT_SL_HOST`,
   `DBT_SL_ENVIRONMENT_ID`, `DBT_SL_TOKEN` in the Next.js app
   (`src/lib/data/semantic-layer-client.ts`, flag `USE_DBT_SEMANTIC_LAYER`).

### Version assumption

Semantic models use the current MetricFlow spec (`semantic_models` /
`metrics` YAML keys, time spine declared via the `time_spine` model config)
targeting dbt Core 1.9+ / the dbt Cloud "Latest" release track. No packages
are required (`dbt_utils` can be added later via `packages.yml` if needed).
