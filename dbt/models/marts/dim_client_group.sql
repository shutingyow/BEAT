select
    client_group,
    client_group_label,
    is_overlapping_with_all
from (
    values
        ('all', 'All book', false),
        ('affluent', 'Affluent', true),
        ('emerging_affluent', 'Emerging Affluent', true),
        ('hnw', 'High net worth (HNW)', true)
) as client_groups (client_group, client_group_label, is_overlapping_with_all)
