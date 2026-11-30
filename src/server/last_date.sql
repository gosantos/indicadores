select max(date) as last_date
from observations
where series_id = :series_id
