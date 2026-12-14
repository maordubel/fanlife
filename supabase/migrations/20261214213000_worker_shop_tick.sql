-- The shop's heartbeat (owner, 14.12.2026: "turn the eBay store on fully and make us profits"). GitHub's hourly schedule ran the
-- shop check-up only five times in three days, so the eBay channel (listings, orders, tracking) and the full-print line (dressing
-- older products again with printed sleeves, mock-ups) also beat from here. The door does only owed work and throttles itself,
-- so it needs no secret (as marketing:book-tick).
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'marketing:shop-tick';
    perform cron.schedule('marketing:shop-tick', '41 * * * *',
      $q$select net.http_post(url := 'https://fanlife.dubelteam.com/api/shop/tick', body := '{}'::jsonb, timeout_milliseconds := 290000)$q$);
  end if;
end $$;
