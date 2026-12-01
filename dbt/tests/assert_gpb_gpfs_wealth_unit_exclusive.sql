-- GPB and GPFS wealth scopes must stay mutually exclusive:
--   * gpb rows (private banking) may only use pb / pcg / all wealth units
--     and never carry PFS client groups (acg / eacg).
--   * gpfs rows may only use acg / eacg / all wealth units.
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
where wealth_channel is not null
  and (
    (
        wealth_channel = 'gpb'
        and (
            wealth_unit not in ('pb', 'pcg', 'all')
            or client_group in ('acg', 'eacg')
            or segment != 'private_banking'
        )
    )
    or (
        wealth_channel = 'gpfs'
        and wealth_unit not in ('acg', 'eacg', 'all')
    )
  )
