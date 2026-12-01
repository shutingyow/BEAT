{#-
    Static country dimension mirroring the Convex taxonomy.
    GROUP is a rollup scope, not a leaf market: additive SGD rollups should be
    computed from leaf countries, never by reading GROUP-coded rows alone.
-#}

select
    country_code,
    country_name,
    local_currency,
    is_leaf_market,
    default_provenance_class
from (
    values
        ('MY', 'Malaysia', 'MYR', true, 'authoritative'),
        ('SG', 'Singapore', 'SGD', true, 'stub'),
        ('TH', 'Thailand', 'THB', true, 'stub'),
        ('ID', 'Indonesia', 'IDR', true, 'stub'),
        ('VN', 'Vietnam', 'VND', true, 'stub'),
        ('GROUP', 'ASEAN Group (rollup)', 'SGD', false, 'derived')
) as countries (
    country_code,
    country_name,
    local_currency,
    is_leaf_market,
    default_provenance_class
)
