-- Broken Collective's heartbeat asks the server every five minutes only while an order is being made.
-- One shipped order kept it knocking 288 times a day (about 250 server seconds, 27.12.2026), and server
-- seconds are the free tier (rule cloud-free-tier). A shipped order only waits for a letter: once an hour.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'marketing:book-tick';
    perform cron.schedule('marketing:book-tick', '*/5 * * * *',
      $q$select net.http_post(url := 'https://fanlife.dubelteam.com/api/book/tick', body := '{}'::jsonb, timeout_milliseconds := 110000)
         where exists (select 1 from public.worker_book_orders where created_at > now() - interval '60 days'
           and (status in ('paid','printing') or (status in ('shipped','done') and extract(minute from now()) < 5)))$q$);
  end if;
end $$;
