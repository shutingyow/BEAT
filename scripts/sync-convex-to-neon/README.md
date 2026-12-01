# Convex → Neon sync (bootstrap)

Exports `facts` and `metricDefinitions` from Convex and loads them into the
Neon `raw_convex` schema that the dbt project (`dbt/`) reads from.

This is a **full-refresh bootstrap** sync: each run truncates and reloads the
raw tables, stamping every row with `extraction_run_id`, `extracted_at`,
`source_as_of` and a `freshness_class` (`authoritative` for MY, `derived` for
GROUP, `stub` for other markets — mirroring `convex/lib/provenance.ts`).

## Files

| File | Purpose |
|------|---------|
| `ddl.sql` | Creates `raw_convex.facts` / `raw_convex.metric_definitions` |
| `sync.mjs` | Exports from Convex, generates `out/raw_convex_load.sql` |
| `fixtures/raw_convex_fixture.sql` | Local fixture (MY seed values + SG stubs) — no Convex needed |
| `../../convex/exportWarehouse.ts` | Paginated Convex export queries the script calls |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CONVEX_URL` | Yes (sync) | Convex deployment URL (`https://<name>.convex.cloud`). `NEXT_PUBLIC_CONVEX_URL` also works. |
| `DATABASE_URL` | Yes (load) | Neon connection string, e.g. `postgresql://user:pass@ep-xxx.neon.tech/pulse?sslmode=require` |

## Usage

```bash
# 1. One-time: create raw schema in Neon
psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/ddl.sql

# 2. Export from Convex and generate the load SQL
node --env-file=.env.local scripts/sync-convex-to-neon/sync.mjs

# 3a. Apply it yourself...
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/sync-convex-to-neon/out/raw_convex_load.sql

# 3b. ...or let the script shell out to psql
node --env-file=.env.local scripts/sync-convex-to-neon/sync.mjs --apply
```

The generated `out/` directory is disposable (add real Convex `_id`s and
values on every run) — don't commit it.

## No Convex credentials? Use the fixture

For local testing (Neon, local Postgres, or DuckDB with the Postgres
extension) you can load a small known-good fixture that mirrors the MY Personal Banking
seed (`convex/seed/personalBankingMalaysia.ts`, e.g. MY `income_total` 561.7 Apr YTD; synthetic demo data):

```bash
psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/ddl.sql
psql "$DATABASE_URL" -f scripts/sync-convex-to-neon/fixtures/raw_convex_fixture.sql
```

Then run dbt against it (see `dbt/README.md`).

## Alternative manual path

`npx convex export` produces a ZIP of JSONL documents per table. If you
prefer that route: extract `facts/documents.jsonl` and
`metricDefinitions/documents.jsonl`, then transform to the `ddl.sql` column
layout (snake_case, `updatedAt` → `updated_at_ms`) and `COPY` into Neon. The
script above is the supported path; the export ZIP is a fallback for audits.
