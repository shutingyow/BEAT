{#-
    Plan variance across all domains, limited to metrics that have both an
    actual and a budget observation for the same scope.

    variance_pct / plan_attainment_pct are computed on native values (same
    currency per scope, so ratios are FX-safe). For cost-type metrics
    (expenses, credit_costs) a negative variance is favourable — sign
    interpretation is left to the consumer.
-#}

with observations as (

    select *
    from {{ ref('fct_financial_metric_observation') }}
    where scenario in ('actual', 'budget')

),

pivoted as (

    select
        country_code,
        segment,
        client_group,
        wealth_channel,
        wealth_unit,
        period_key,
        period_type,
        period_start_date,
        is_reported_ytd_snapshot,
        domain,
        metric_key,
        metric_label,
        unit,
        currency,
        is_ratio_metric,

        max(case when scenario = 'actual' then value_native end)  as actual_native,
        max(case when scenario = 'budget' then value_native end)  as budget_native,
        max(case when scenario = 'actual' then value_sgd_m end)   as actual_sgd_m,
        max(case when scenario = 'budget' then value_sgd_m end)   as budget_sgd_m,

        case
            when bool_or(provenance_class = 'stub') then 'stub'
            when bool_or(provenance_class = 'derived') then 'derived'
            else 'authoritative'
        end                                                       as provenance_class,
        max(as_of)                                                as as_of

    from observations
    group by
        country_code,
        segment,
        client_group,
        wealth_channel,
        wealth_unit,
        period_key,
        period_type,
        period_start_date,
        is_reported_ytd_snapshot,
        domain,
        metric_key,
        metric_label,
        unit,
        currency,
        is_ratio_metric

)

select
    *,
    actual_native - budget_native                                  as variance_amount,
    round(
        (actual_native - budget_native)
            / nullif(abs(budget_native), 0) * 100,
        1
    )                                                              as variance_pct,
    round(actual_native / nullif(budget_native, 0) * 100, 1)       as plan_attainment_pct
from pivoted
where actual_native is not null
  and budget_native is not null
