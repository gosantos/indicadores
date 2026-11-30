select
  count(*) as n,
  sum(value) as sum,
  avg(value) as mean,
  min(value) as min,
  max(value) as max
from observations
where dataset_id = :dataset_id
