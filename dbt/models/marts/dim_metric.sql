select
    metric_key,
    label,
    domain,
    unit,
    sort_order,
    unit in ('lcy_m', 'lcy_b', 'sgd_m', 'sgd_b')  as is_money_metric,
    unit in ('pct', 'bps', 'ratio')               as is_ratio_metric,
    -- Ratios (e.g. cir_pct) are reported snapshots: never sum or average
    -- them across countries/periods. Recompute from components instead.
    unit not in ('pct', 'bps', 'ratio')           as is_additive_across_countries,
    metadata
from {{ ref('stg_convex__metric_definitions') }}
