insert into series (code, slug, name, short_name, unit, kind, frequency, color, description, position)
values (:code, :slug, :name, :short_name, :unit, :kind, :frequency, :color, :description, :position)
on conflict (slug) do update set
  code = excluded.code,
  name = excluded.name,
  short_name = excluded.short_name,
  unit = excluded.unit,
  kind = excluded.kind,
  frequency = excluded.frequency,
  color = excluded.color,
  description = excluded.description,
  position = excluded.position
returning id
