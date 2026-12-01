with source as (

    select * from {{ source('raw_convex', 'metric_definitions') }}

)

select
    convex_id,
    metric_key,
    label,
    domain,
    unit,
    sort_order,
    metadata,
    extraction_run_id,
    extracted_at
from source
