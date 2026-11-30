select id, code, slug, name, short_name, unit, kind, frequency, color, description, synced_at
from series
where slug = :slug
