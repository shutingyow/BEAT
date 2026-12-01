{#-
    Canonical fact: one row per metric observation.
    Grain: observation_key (country × segment × client_group × wealth scope ×
    period × scenario × metric). This is the model the semantic layer binds to.
-#}

select
    observation_key,
    convex_id,

    country_code,
    segment,
    client_group,
    wealth_channel,
    wealth_unit,
    fee_type,
    product_line,

    period_key,
    period_type,
    period_start_date,
    period_end_date,
    is_reported_ytd_snapshot,

    scenario,
    metric_key,
    metric_label,
    domain,
    unit,
    metric_sort_order,

    currency,
    value_native,
    value_sgd_m,
    is_money_metric,
    is_ratio_metric,

    provenance_class,
    as_of,
    source_updated_at,
    extraction_run_id,
    extracted_at,
    source_as_of

from {{ ref('int_facts_enriched') }}
