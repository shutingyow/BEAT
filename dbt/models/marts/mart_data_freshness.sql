{#-
    Freshness & provenance coverage per country × segment × domain.
    Powers "how stale/stubby is this answer?" disclosure in agent responses:
    anything with stub_observation_count > 0 must be disclosed as illustrative.
-#}

with observations as (

    select * from {{ ref('fct_financial_metric_observation') }}

)

select
    country_code,
    segment,
    domain,

    count(*)                                                       as observation_count,
    count(*) filter (where provenance_class = 'authoritative')     as authoritative_observation_count,
    count(*) filter (where provenance_class = 'stub')              as stub_observation_count,
    count(*) filter (where provenance_class = 'derived')           as derived_observation_count,
    round(
        count(*) filter (where provenance_class = 'stub')::numeric
            / nullif(count(*), 0) * 100,
        1
    )                                                              as stub_coverage_pct,

    max(as_of)                                                     as latest_as_of,
    min(as_of)                                                     as earliest_as_of,
    max(extracted_at)                                              as latest_extracted_at,
    max(source_updated_at)                                         as latest_source_updated_at,
    (max(extracted_at)::date - max(as_of))                         as as_of_lag_days_at_extraction

from observations
group by
    country_code,
    segment,
    domain
