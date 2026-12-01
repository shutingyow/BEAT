# Phase 1 dbt migration acceptance tests

## Purpose and release gate

This plan validates the Phase 1 BEAT move from Convex facts to dbt models, MetricFlow metrics, and the GraphQL data gateway. It is a cutover gate, not a smoke-test checklist.

Phase 1 passes only when:

1. `dbt source freshness`, `dbt build`, and semantic validation pass in the target environment.
2. Every required MetricFlow query returns the expected grain, values, units, and disclosure fields.
3. The GraphQL integration suite passes with fallback both enabled and disabled.
4. Convex parity has no unexplained differences.
5. Warm-path latency meets the limits below.

Any allowed difference from Convex must be listed in a checked-in parity exception file with metric, scope, old value, new value, reason, and approver. Group ratios currently produced by averaging country ratios are expected to need such an exception because Phase 1 must not preserve mathematically invalid aggregation.

## Test contract

The examples use these logical names. If implementation names differ, map them once in the acceptance harness rather than weakening individual assertions:

- source: `source('pulse_raw', 'facts')`
- canonical model: `fct_pulse_metric_values`
- metric catalog: `dim_pulse_metrics`
- semantic time dimension: `metric_time`
- gateway endpoint: `DBT_GRAPHQL_URL`
- valid bearer token: `DBT_GRAPHQL_TOKEN`
- legacy parity endpoint or fixture producer: current Convex query functions

The canonical grain is:

```text
country_code
+ segment
+ client_group
+ wealth_channel
+ wealth_unit
+ fee_type
+ product_line
+ metric_key
+ period_key
+ period_type
+ scenario
```

Optional grain fields must be normalized to the literal `all` in the canonical model. Nulls must not create a second representation of the same scope.

Allowed values:

```text
country_code:  MY, SG, TH, ID, VN, GROUP
segment:       personal_banking, private_banking, group
client_group:  all, affluent, emerging_affluent, hnw
scenario:      actual, budget, prior_ytd
period_type:   month, ytd
unit:          lcy_m, lcy_b, sgd_m, sgd_b, pct, bps, count, ratio
currency:      MYR, SGD, THB, IDR, VND
wealth_channel:private_wealth, retail_wealth, all
wealth_unit:   private_bank, private_client, affluent, emerging_affluent, all
freshness:     authoritative, stub, derived
```

`GROUP` is a derived scope. Leaf countries retain local currency for local-currency measures. Additive `GROUP` money measures are converted to SGD before summing. Percentages, basis points, and ratios are never summed or averaged unless the metric catalog defines an explicit weighted numerator and denominator.

## Required command sequence

Run from the future dbt project directory:

```bash
dbt deps
dbt source freshness --select source:pulse_raw
dbt build --select +fct_pulse_metric_values+
dbt parse
dbt sl validate
dbt test --select tag:phase1_acceptance
```

For a local MetricFlow installation, replace `dbt sl validate` with:

```bash
mf validate-configs
```

`dbt parse` must run first so MetricFlow reads the current manifest.

Run application checks from the BEAT repository root:

```bash
npx vitest run tests/integration/dbt-gateway.test.ts
npx vitest run tests/integration/dbt-convex-parity.test.ts
npx autocannon -c 10 -d 60 -H "Authorization=Bearer ${DBT_GRAPHQL_TOKEN}" \
  "${DBT_GRAPHQL_URL}/health"
```

CI must archive `target/sources.json`, `target/run_results.json`, MetricFlow CSV outputs, parity diffs, GraphQL test results, and the latency report.

## dbt generic tests

Put these tests on the source, canonical model, metric catalog, and semantic model YAML. Tag every item `phase1_acceptance`.

### Source tests

- Configure source freshness using the ingestion timestamp, not the business `as_of` date.
- Warn when the newest load is more than 24 hours old and error after 48 hours.
- Require non-null ingestion timestamp, source row identifier, metric key, period, scenario, value, unit, and provenance classification.
- Test source row identifier uniqueness if the ingestion contract supplies one.

Example:

```yaml
sources:
  - name: pulse_raw
    loaded_at_field: ingested_at
    freshness:
      warn_after: {count: 24, period: hour}
      error_after: {count: 48, period: hour}
    tables:
      - name: facts
        columns:
          - name: source_row_id
            data_tests: [not_null, unique]
          - name: metric_key
            data_tests: [not_null]
          - name: ingested_at
            data_tests: [not_null]
```

### Canonical model tests

- `not_null` on every canonical grain column, `value`, `unit`, `currency`, `as_of`, `freshness`, and `source_name`.
- `dbt_utils.unique_combination_of_columns` over the full canonical grain.
- `accepted_values` for every enum in the test contract.
- `relationships` from `metric_key` to `dim_pulse_metrics.metric_key`.
- `relationships` from `unit` to the metric catalog's declared unit where the adapter supports an expression test.
- `dbt_utils.expression_is_true` for finite numeric values.
- `dbt_utils.expression_is_true` for `as_of <= current_date`.

Example:

```yaml
models:
  - name: fct_pulse_metric_values
    data_tests:
      - dbt_utils.unique_combination_of_columns:
          combination_of_columns:
            - country_code
            - segment
            - client_group
            - wealth_channel
            - wealth_unit
            - fee_type
            - product_line
            - metric_key
            - period_key
            - period_type
            - scenario
          config:
            tags: [phase1_acceptance]
    columns:
      - name: country_code
        data_tests:
          - not_null
          - accepted_values:
              values: [MY, SG, TH, ID, VN, GROUP]
      - name: segment
        data_tests:
          - accepted_values:
              values: [personal_banking, private_banking, group]
      - name: client_group
        data_tests:
          - accepted_values:
              values: [all, affluent, emerging_affluent, hnw]
      - name: scenario
        data_tests:
          - accepted_values:
              values: [actual, budget, prior_ytd]
      - name: unit
        data_tests:
          - accepted_values:
              values: [lcy_m, lcy_b, sgd_m, sgd_b, pct, bps, count, ratio]
      - name: freshness
        data_tests:
          - accepted_values:
              values: [authoritative, stub, derived]
```

The metric catalog must also declare:

- `aggregation_type`: `additive`, `semi_additive`, or `non_additive`
- `numerator_metric_key` and `denominator_metric_key` for calculated ratios
- `expected_unit`
- `authoritative_scope` or an explicit `stub` designation

## singular SQL tests

Each query below must return zero rows. Store the implementation under `tests/` using the stated filename and add `tags: [phase1_acceptance]`.

### `assert_reported_ytd_not_additive.sql`

Reported YTD is a snapshot at each period, not a monthly flow. The semantic model must mark it non-additive over `metric_time`, choosing the latest period in a wider time window. This test prevents a pre-aggregated YTD row from being fed into a cumulative metric.

```sql
select f.*
from {{ ref('fct_pulse_metric_values') }} f
join {{ ref('dim_pulse_metrics') }} m using (metric_key)
where f.period_type = 'ytd'
  and m.time_aggregation not in ('latest', 'max_period')
```

An additional result test must query a multi-month range and assert that Apr-2026 YTD equals the Apr snapshot, not the sum of Feb, Mar, and Apr YTD snapshots.

### `assert_disclosure_complete.sql`

```sql
select *
from {{ ref('fct_pulse_metric_values') }}
where freshness is null
   or source_name is null
   or trim(source_name) = ''
   or (freshness = 'stub' and coalesce(disclosure_text, '') = '')
   or (country_code = 'GROUP' and freshness <> 'derived')
```

For a derived `GROUP` row, the gateway must also expose whether its contributing leaves contain authoritative data, stub data, or both. A mixed rollup cannot be labeled authoritative.

### `assert_leaf_local_currency.sql`

```sql
select *
from {{ ref('fct_pulse_metric_values') }}
where country_code in ('MY', 'SG', 'TH', 'ID', 'VN')
  and unit in ('lcy_m', 'lcy_b')
  and currency <> case country_code
    when 'MY' then 'MYR'
    when 'SG' then 'SGD'
    when 'TH' then 'THB'
    when 'ID' then 'IDR'
    when 'VN' then 'VND'
  end
```

### `assert_group_additive_sgd_rollup.sql`

Build an independent expected result from leaf rows and the effective-dated FX model. Compare it with materialized or queried `GROUP` rows for metrics marked `additive`.

```sql
with expected as (
  select
    f.segment,
    f.client_group,
    f.metric_key,
    f.period_key,
    f.period_type,
    f.scenario,
    sum(f.value * fx.rate_to_sgd) as expected_value
  from {{ ref('fct_pulse_metric_values') }} f
  join {{ ref('dim_pulse_metrics') }} m using (metric_key)
  join {{ ref('dim_fx_rates') }} fx
    on f.currency = fx.from_currency
   and f.period_key = fx.period_key
  where f.country_code <> 'GROUP'
    and m.aggregation_type = 'additive'
    and f.unit in ('lcy_m', 'lcy_b', 'sgd_m', 'sgd_b')
  group by 1, 2, 3, 4, 5, 6
),
actual as (
  select segment, client_group, metric_key, period_key, period_type, scenario, value
  from {{ ref('fct_pulse_metric_values') }}
  where country_code = 'GROUP'
)
select e.*, a.value as actual_value
from expected e
left join actual a using (
  segment, client_group, metric_key, period_key, period_type, scenario
)
where a.value is null
   or abs(a.value - e.expected_value) > 0.01
```

Normalize billions to millions before comparison when leaf units differ. `GROUP` output must use `SGD` with `sgd_m` or `sgd_b`.

### `assert_ratio_non_additive.sql`

```sql
select f.*
from {{ ref('fct_pulse_metric_values') }} f
join {{ ref('dim_pulse_metrics') }} m using (metric_key)
where f.country_code = 'GROUP'
  and f.unit in ('pct', 'bps', 'ratio')
  and (
    m.aggregation_type <> 'non_additive'
    or m.numerator_metric_key is null
    or m.denominator_metric_key is null
  )
```

The matching result test recomputes every supported group ratio as `sum(numerator) / sum(denominator)`. It must fail if the result equals an unweighted country average unless both values happen to be equal within `0.0001`.

### `assert_wealth_taxonomy_separation.sql`

```sql
select *
from {{ ref('fct_pulse_metric_values') }}
where (wealth_channel = 'private_wealth' and (
        segment <> 'private_banking'
        or wealth_unit not in ('private_bank', 'private_client', 'all')
        or client_group in ('affluent', 'emerging_affluent')
      ))
   or (wealth_channel = 'retail_wealth' and (
        wealth_unit in ('private_bank', 'private_client')
        or segment = 'private_banking'
      ))
   or (client_group = 'affluent' and wealth_unit not in ('affluent', 'all'))
   or (client_group = 'emerging_affluent' and wealth_unit not in ('emerging_affluent', 'all'))
```

Add fixture assertions that:

- Private Wealth `all` equals Private Bank plus Private Client only where the catalog marks the metric additive.
- Retail Wealth never includes Private Wealth rows.
- Affluent and Emerging Affluent filters return disjoint canonical rows.
- `GROUP` is a geographic rollup and is never interpreted as a client group.

### `assert_my_income_total_known_value.sql`

This check is conditional by design. Missing source data does not fail this test, but any matching row must reconcile.

```sql
select *
from {{ ref('fct_pulse_metric_values') }}
where country_code = 'MY'
  and segment = 'personal_banking'
  and client_group = 'all'
  and metric_key = 'income_total'
  and period_key = '2026-04'
  and period_type = 'ytd'
  and scenario = 'actual'
  and (
    unit <> 'lcy_m'
    or currency <> 'MYR'
    or abs(value - 561.7) > 0.0001
  )
```

### `assert_plan_variance.sql`

Create `int_pulse_plan_variance` by joining actual and budget on the full canonical grain excluding `scenario`.

```sql
select *
from {{ ref('int_pulse_plan_variance') }}
where abs(variance_amount - (actual_value - budget_value)) > 0.0001
   or (
     budget_value <> 0
     and abs(variance_pct - ((actual_value - budget_value) / abs(budget_value))) > 0.000001
   )
   or (budget_value = 0 and variance_pct is not null)
```

The model must preserve unit and currency. It must return null, not infinity, for percentage variance against zero budget. Missing actual or budget must remain visible as an incomplete pair and must not be coerced to zero.

## MetricFlow query tests

Save each query result as CSV and compare it with a checked-in expected fixture or an independently calculated SQL result. Do not validate MetricFlow by querying the same semantic model twice.

### Known MY value and YTD behavior

```bash
dbt sl query \
  --metrics income_total \
  --group-by country_code,segment,client_group,metric_time__month \
  --where "{{ Dimension('country_code') }} = 'MY' and {{ Dimension('period_type') }} = 'ytd' and {{ Dimension('scenario') }} = 'actual'" \
  --order-by metric_time__month \
  --csv target/acceptance/my_income_total_ytd.csv
```

If Apr-2026 exists, assert `income_total = 561.7` (synthetic seed value; see `convex/seed/personalBankingMalaysia.ts`), `currency = MYR`, and `unit = lcy_m`. A Jan-through-Apr query must return the latest reported YTD value for an Apr total. It must not sum YTD snapshots.

### Leaf and group money

Run `income_total`, `net_profit`, `deposits_total`, `aum_total`, and fee metrics at:

- country, month, scenario
- country, client group, month, scenario
- `GROUP`, month, scenario

Assert leaf values retain local currency. Assert `GROUP` additive values equal the independent FX-normalized SQL result and report SGD.

### Ratios

Query every metric with `pct`, `bps`, or `ratio` unit at country and `GROUP` grain. Country results must match the canonical leaf. `GROUP` must either:

1. use a declared numerator and denominator, or
2. return no metric with a clear unsupported-grain error.

An unweighted average is a failure.

### Plan variance

```bash
dbt sl query \
  --metrics income_total,income_total_budget,income_total_variance_amount,income_total_variance_pct \
  --group-by country_code,metric_time__month \
  --where "{{ Dimension('period_type') }} = 'ytd'" \
  --csv target/acceptance/income_total_plan_variance.csv
```

Assert amount and percentage formulas against independent SQL, including a zero-budget fixture and a missing-budget fixture.

### Taxonomy and disclosure

Run separate Private Wealth, Retail Wealth Affluent, and Retail Wealth Emerging Affluent queries. Assert:

- Private Wealth results contain only Private Bank, Private Client, or Private Wealth all-book rows.
- Retail Wealth results contain no Private Bank or Private Client rows.
- Affluent results contain no Emerging Affluent rows, and the reverse.
- MY Emerging Affluent is `authoritative`.
- SG, TH, ID, and VN Emerging Affluent demo rows are `stub` unless replaced by an approved source.
- `GROUP` is `derived` and reports the contributing disclosure mix.

## Convex semantic parity

Before cutover, export a frozen Convex fixture for every currently supported query scope:

- `getBusinessShape`
- `getMomentum`
- `getWealthMetrics`
- `getPrivateWealthMetrics`
- `getDepositNim`
- `getLoanNim`
- `getCreditCosts`
- `getMetricTimeseries`

Cover all available countries, `GROUP`, scenarios, period types, client groups, Private Wealth/Retail Wealth channels, and wealth units. Store request arguments and normalized response rows together.

Compare MetricFlow output after sorting by the canonical grain. Use these tolerances:

- counts: exact
- local-currency and SGD money: absolute difference at most `0.01`
- percentages and ratios: absolute difference at most `0.0001`
- basis points: absolute difference at most `0.01`
- labels, units, currencies, periods, scenarios, and disclosure: exact

The parity test must report missing rows, extra rows, metadata differences, and value differences separately. It must not ignore nulls or compare only totals.

Invalid legacy behavior is not grandfathered in. In particular, averaged `GROUP` ratios may differ only through an approved parity exception. The exception must point to the ratio test that proves the new result uses additive components.

## Application integration tests

Implement these in `tests/integration/dbt-gateway.test.ts`. Mock only the remote boundary. Keep response parsing, fallback selection, metadata mapping, and error handling real.

### Authentication

- Valid bearer token returns a successful GraphQL response.
- Missing token returns HTTP 401 and no data.
- Invalid or expired token returns HTTP 401 and no data.
- The gateway token never appears in server logs, client bundles, GraphQL errors, or fallback metadata.
- The browser cannot call the protected dbt gateway directly. BEAT server code owns the credential.

### GraphQL request and error handling

- A valid metric query maps values, scope, unit, currency, `as_of`, freshness, and disclosure into the existing BEAT tool response shape.
- GraphQL validation errors return a typed application error and do not fall back.
- A GraphQL HTTP 200 response with a non-empty `errors` array is treated as failure, even if `data` is partial.
- 400 and 422 request errors do not retry or fall back.
- 401 and 403 authentication errors do not retry or fall back.
- 429 and transient 5xx errors use bounded retry with jitter, then follow the configured fallback policy.
- Timeouts abort the upstream request. They do not leave background work running.
- Malformed JSON, missing required fields, unknown units, and unknown enum values fail schema validation.

### Fallback

Test with `DBT_FALLBACK_TO_CONVEX=true` and `false`.

- When enabled, network errors, timeouts, 429 after retry, and 5xx after retry may call the matching Convex function once.
- Authentication, authorization, validation, and bad-request failures never fall back.
- Every fallback response includes `dataSource: "convex"`, `fallbackUsed: true`, a machine-readable reason, and Convex provenance.
- A normal dbt response includes `dataSource: "dbt"` and `fallbackUsed: false`.
- If fallback is disabled or Convex also fails, return a typed 503. Do not return an empty success payload.
- The application must not merge partial dbt data with Convex data.
- Stub and derived disclosures survive both paths unchanged.

### Application parity

For a fixed request fixture, call the BEAT data adapter once with dbt selected and once with Convex selected. Compare the normalized tool result using the parity tolerances above. Include:

- MY Apr-2026 YTD business shape
- ASEAN `GROUP` income and plan variance
- one local-currency leaf per country
- Private Wealth all, Private Bank, and Private Client
- Retail Wealth Affluent and Emerging Affluent
- one additive money metric and one ratio
- authoritative, stub, and derived provenance

## Latency tests

Measure in the same region and deployment class intended for the demo. Run one warm-up minute, then five one-minute samples with 10 concurrent clients. Record gateway-only latency and end-to-end BEAT adapter latency separately.

Acceptance limits:

- GraphQL health or metadata query: warm p95 at most 500 ms.
- Single metric, one country, one period: warm p95 at most 1,000 ms.
- Dashboard query with up to 20 metric rows: warm p95 at most 1,500 ms.
- BEAT adapter end to end, excluding LLM time: warm p95 at most 2,000 ms.
- Error-to-Convex fallback: p95 at most 2,500 ms, including bounded retry.
- Error rate under normal load: less than 1 percent, with no authentication or schema-validation errors.

Use a representative GraphQL POST payload for metric latency, not only `/health`. Archive p50, p95, p99, throughput, error count, query variables, deployment region, cache state, and commit SHA. A cached run cannot substitute for the required cold-cache sample, which is reported separately but has no Phase 1 cutover threshold.

## Exit evidence

The release owner signs off only when the CI artifact contains:

- source freshness result and newest ingestion timestamp
- dbt generic and singular test results
- semantic validation output
- MetricFlow CSVs and independent expected results
- complete Convex parity diff plus approved exceptions
- GraphQL authentication, error, and fallback test report
- latency report with environment details
- explicit confirmation that no stub or mixed-source `GROUP` result is presented as authoritative
