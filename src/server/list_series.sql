select
  s.id,
  s.code,
  s.slug,
  s.name,
  s.short_name,
  s.unit,
  s.kind,
  s.frequency,
  s.color,
  s.description,
  s.synced_at,
  count(o.date) as n,
  min(o.date) as first_date,
  max(o.date) as last_date
from series s
left join observations o on o.series_id = s.id
group by s.id
order by s.position
