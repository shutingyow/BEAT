{#-
    Business shape (income statement view) with actual/budget/prior side by
    side. One row per country × segment × client_group × period × metric.

    YTD rows are reported snapshots — never derived by summing months.
    cir_pct is a reported ratio: only meaningful at a single country × period;
    never sum or average it across scopes.
-#}

with observations as (

    select *
    from {{ ref('fct_financial_metric_observation') }}
    where domain = 'business_shape'

)

select
    country_code,
    segment,
    client_group,
    period_key,
    period_type,
    period_start_date,
    is_reported_ytd_snapshot,
    metric_key,
    metric_label,
    unit,
    currency,
    is_ratio_metric,

    max(case when scenario = 'actual' then value_native end)     as actual_native,
    max(case when scenario = 'budget' then value_native end)     as budget_native,
    max(case when scenario = 'prior_ytd' then value_native end)  as prior_ytd_native,
    max(case when scenario = 'actual' then value_sgd_m end)      as actual_sgd_m,
    max(case when scenario = 'budget' then value_sgd_m end)      as budget_sgd_m,

    max(case when scenario = 'actual' then value_native end)
        - max(case when scenario = 'budget' then value_native end)
                                                                 as variance_native,

    case
        when bool_or(provenance_class = 'stub') then 'stub'
        when bool_or(provenance_class = 'derived') then 'derived'
        else 'authoritative'
    end                                                          as provenance_class,
    bool_or(provenance_class = 'stub')                           as has_stub_input,
    max(as_of)                                                   as as_of

from observations
group by
    country_code,
    segment,
    client_group,
    period_key,
    period_type,
    period_start_date,
    is_reported_ytd_snapshot,
    metric_key,
    metric_label,
    unit,
    currency,
    is_ratio_metric
