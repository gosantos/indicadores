select
  (select count(*) from datasets) as datasets,
  (select count(*) from observations) as observations,
  (select avg(value) from observations) as overall_mean
