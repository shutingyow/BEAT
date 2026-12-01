-- ACG and EACG are mutually exclusive client groups: whenever a wealth_unit
-- is acg or eacg, the row's client_group must match it exactly (an acg-scoped
-- fact must never be tagged eacg, and vice versa).
-- Returns violating rows (test fails when any row is returned).

select
    observation_key,
    country_code,
    segment,
    client_group,
    wealth_channel,
    wealth_unit,
    metric_key
from {{ ref('fct_financial_metric_observation') }}
where wealth_unit in ('acg', 'eacg')
  and client_group != wealth_unit
