select date, value
from observations
where series_id = :series_id and date >= :from
order by date
