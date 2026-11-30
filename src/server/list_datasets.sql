select
  d.id,
  d.name,
  d.unit,
  d.created_at,
  count(o.id) as n,
  avg(o.value) as mean,
  min(o.value) as min,
  max(o.value) as max
from datasets d
left join observations o on o.dataset_id = d.id
group by d.id
order by d.created_at desc, d.id desc
