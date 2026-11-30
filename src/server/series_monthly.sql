-- Last observation of each month, for long ranges of daily series.
select date, value
from (
  select
    date,
    value,
    row_number() over (partition by substr(date, 1, 7) order by date desc) as rn
  from observations
  where series_id = :series_id and date >= :from
)
where rn = 1
order by date
