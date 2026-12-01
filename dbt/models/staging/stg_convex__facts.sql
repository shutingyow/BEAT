with source as (

    select * from {{ source('raw_convex', 'facts') }}

)

select
    convex_id,
    country_code,
    segment,
    client_group,
    period_key,
    period_type,
    scenario,
    metric_key,
    value::numeric                          as value,
    wealth_channel,
    wealth_unit,
    fee_type,
    product_line,
    currency,
    as_of::date                             as as_of,
    to_timestamp(updated_at_ms / 1000.0)    as source_updated_at,
    extraction_run_id,
    extracted_at,
    source_as_of::date                      as source_as_of,
    freshness_class
from source
