select
    scenario,
    scenario_label
from (
    values
        ('actual', 'Actual'),
        ('budget', 'Budget / plan'),
        ('prior_ytd', 'Prior year YTD')
) as scenarios (scenario, scenario_label)
