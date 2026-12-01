select
    client_group,
    client_group_label,
    is_overlapping_with_all
from (
    values
        ('all', 'All book', false),
        ('acg', 'Affluent client group (ACG)', true),
        ('eacg', 'Emerging affluent client group (EACG)', true),
        ('hnw', 'High net worth (HNW)', true)
) as client_groups (client_group, client_group_label, is_overlapping_with_all)
