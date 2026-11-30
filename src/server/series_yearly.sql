select
  substr(date, 1, 4) as year,
  count(*) as n,
  min(value) as low,
  max(value) as high,
  avg(value) as mean,
  max(case when rn_last = 1 then value end) as close
from (
  select
    date,
    value,
    row_number() over (partition by substr(date, 1, 4) order by date desc) as rn_last
  from observations
  where series_id = :series_id
)
group by year
order by year desc
