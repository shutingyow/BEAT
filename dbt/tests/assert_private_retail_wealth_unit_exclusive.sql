-- Private Wealth and Retail Wealth scopes must stay mutually exclusive:
--   * private_wealth rows (private banking) may only use private_bank / private_client / all wealth units
--     and never carry Personal Banking client groups (affluent / emerging_affluent).
--   * retail_wealth rows may only use affluent / emerging_affluent / all wealth units.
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
        wealth_channel = 'private_wealth'
        and (
            wealth_unit not in ('private_bank', 'private_client', 'all')
            or client_group in ('affluent', 'emerging_affluent')
            or segment != 'private_banking'
        )
    )
    or (
        wealth_channel = 'retail_wealth'
        and wealth_unit not in ('affluent', 'emerging_affluent', 'all')
    )
  )
