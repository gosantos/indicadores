insert into observations (series_id, date, value)
values (:series_id, :date, :value)
on conflict (series_id, date) do update set value = excluded.value
