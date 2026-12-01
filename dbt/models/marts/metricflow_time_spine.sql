{{ config(materialized='table') }}

select
    generated_date::date as date_day
from generate_series(
    date '2024-01-01',
    date '2027-12-31',
    interval '1 day'
) as t (generated_date)
