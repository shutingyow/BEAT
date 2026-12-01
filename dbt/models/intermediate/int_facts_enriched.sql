{#-
    Enriches raw facts with metric definitions, FX conversion to SGD, and
    provenance classification.

    Grain: one row per (country, segment, client_group, wealth_channel,
    wealth_unit, fee_type, product_line, period_key, period_type, scenario,
    metric_key). Enforced by the unique test on observation_key.

    IMPORTANT — reported YTD snapshots:
    period_type = 'ytd' rows are source-reported cumulative snapshots as
    seeded in Convex. They are preserved verbatim and must NEVER be derived
    by summing monthly rows, and never summed across period_keys.
-#}

with facts as (

    select * from {{ ref('stg_convex__facts') }}

),

definitions as (

    select * from {{ ref('stg_convex__metric_definitions') }}

),

fx as (

    select * from {{ ref('fx_rates_to_sgd') }}

),

enriched as (

    select
        md5(
            concat_ws(
                '|',
                facts.country_code,
                facts.segment,
                facts.client_group,
                coalesce(facts.wealth_channel, 'none'),
                coalesce(facts.wealth_unit, 'none'),
                coalesce(facts.fee_type, 'none'),
                coalesce(facts.product_line, 'none'),
                facts.period_key,
                facts.period_type,
                facts.scenario,
                facts.metric_key
            )
        )                                                   as observation_key,

        facts.convex_id,
        facts.country_code,
        facts.segment,
        facts.client_group,
        facts.wealth_channel,
        facts.wealth_unit,
        facts.fee_type,
        facts.product_line,

        facts.period_key,
        facts.period_type,
        to_date(facts.period_key || '-01', 'YYYY-MM-DD')    as period_start_date,
        (
            to_date(facts.period_key || '-01', 'YYYY-MM-DD')
            + interval '1 month' - interval '1 day'
        )::date                                             as period_end_date,
        facts.period_type = 'ytd'                           as is_reported_ytd_snapshot,

        facts.scenario,
        facts.metric_key,
        definitions.label                                   as metric_label,
        definitions.domain,
        definitions.unit,
        definitions.sort_order                              as metric_sort_order,

        facts.currency,
        facts.value                                         as value_native,

        -- Money metrics normalised to SGD millions using the FX seed.
        -- Non-money units (pct, bps, count, ratio) stay null: they are not
        -- currency-convertible and must not be aggregated as money.
        case
            when definitions.unit in ('lcy_m', 'sgd_m')
                then facts.value * fx.rate_to_sgd
            when definitions.unit in ('lcy_b', 'sgd_b')
                then facts.value * 1000 * fx.rate_to_sgd
        end                                                 as value_sgd_m,

        definitions.unit in ('lcy_m', 'lcy_b', 'sgd_m', 'sgd_b')
                                                            as is_money_metric,
        definitions.unit in ('pct', 'bps', 'ratio')         as is_ratio_metric,

        -- Provenance: prefer the sync-time classification; fall back to the
        -- country convention used in convex/lib/provenance.ts.
        coalesce(
            facts.freshness_class,
            case
                when facts.country_code = 'MY' then 'authoritative'
                when facts.country_code = 'GROUP' then 'derived'
                else 'stub'
            end
        )                                                   as provenance_class,

        facts.as_of,
        facts.source_updated_at,
        facts.extraction_run_id,
        facts.extracted_at,
        facts.source_as_of

    from facts
    inner join definitions
        on facts.metric_key = definitions.metric_key
    left join fx
        on facts.currency = fx.currency_code

)

select * from enriched
