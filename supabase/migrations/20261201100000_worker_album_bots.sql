-- THE ALBUM's house collectors (owner, 01.12.2026: "take some of our bots that are already registered and make them active
-- collectors, to start the competition").
--
-- FAN LIFE keeps its own list (worker_album_bot). It is filled ONCE here from the house accounts already registered in the shared
-- account (OFFSIDES' public bots); nothing in FAN LIFE reads that table again, and nothing is written to it. A house collector
-- plays by the album's own rules — one envelope a day at most, the same draw, the same pool, spares on the swap board — and shows
-- as `Collector #NNNNN` like everyone. Two things are kept for real fans only: a place among the first ten to finish a page, and
-- an award (a house collector never receives one). Each has a zeal (how many days a week he comes in), so the field spreads out.

create table if not exists public.worker_album_bot (
  user_id  uuid primary key,
  zeal     real not null check (zeal between 0.2 and 1),
  since    timestamptz not null default now(),
  active   boolean not null default true
);
alter table public.worker_album_bot enable row level security;
revoke all on public.worker_album_bot from anon, authenticated;

-- the first forty house accounts, chosen by a stable hash so the same forty are chosen on every run of this migration.
-- Only where OFFSIDES' table exists (the shared database); the local test database has no `offsides` schema (1.12.2026).
do $$
begin
  if to_regclass('offsides.profiles') is not null then
    execute $q$
      insert into public.worker_album_bot (user_id, zeal)
      select p.id, 0.35 + (('x' || substr(md5(p.id::text || 'album-zeal'), 1, 4))::bit(16)::int % 60) / 100.0
        from offsides.profiles p
       where p.is_bot and exists (select 1 from auth.users u where u.id = p.id)
       order by md5(p.id::text || 'fanlife-album-house')
       limit 40
      on conflict (user_id) do nothing
    $q$;
  end if;
end $$;

-- an award is for a fan, never for a house collector
create or replace function public.worker_album_is_bot(p_user uuid)
 returns boolean language sql stable security definer set search_path to 'public' as $function$
  select exists (select 1 from public.worker_album_bot where user_id = p_user)
$function$;

-- one house collector's day: open his album if he has none, then (by his zeal) one envelope, stuck in, and now and then a spare
-- put on the swap board for a sticker he misses. Everything a fan's day would do, nothing a fan's day could not.
create or replace function public.worker_album_bot_day(p_user uuid)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_book public.worker_album_book; v_today date := public.worker_album_today(); v_zeal real; v_r jsonb; v_wing text; v_give text; v_want text; v_i int;
begin
  select zeal into v_zeal from public.worker_album_bot where user_id = p_user and active;
  if not found then return jsonb_build_object('ok', false, 'error', 'not a house collector'); end if;
  select * into v_book from public.worker_album_book where user_id = p_user;
  if not found then
    select club into v_wing from public.worker_album_wing where open order by md5(p_user::text || club) limit 1;
    if v_wing is null then return jsonb_build_object('ok', false, 'error', 'no open club'); end if;
    -- he arrives with the album a collector of his zeal would have after a fortnight: 3 to 13 envelopes, spread across the house
    insert into public.worker_album_book (user_id, wing, cover, last_day, envelopes) values (p_user, v_wing, '{}'::jsonb, v_today, 3 + floor(v_zeal * 10)::int);
    for v_i in 0..(2 + floor(v_zeal * 10)::int) loop perform public.worker_album_issue(p_user, 'starter', v_i, v_i < 3); end loop;
  else
    if v_book.last_day = v_today or random() > v_zeal then return jsonb_build_object('ok', true, 'rest', true); end if;
    v_r := public.worker_album_issue(p_user, 'daily', 0, v_book.pity >= 4);
    update public.worker_album_book set last_day = v_today, envelopes = envelopes + 1,
      pity = case when exists (select 1 from jsonb_array_elements(coalesce(v_r->'fresh', '[]'::jsonb)) f where f = 'true'::jsonb) then 0 else least(pity + 1, 10) end
     where user_id = p_user;
  end if;
  update public.worker_album_envelope set opened_at = now() where user_id = p_user and opened_at is null;
  update public.worker_album_copy set stuck = true, stuck_at = coalesce(stuck_at, now()) where user_id = p_user and copies > 0 and not stuck;
  update public.worker_album_book b set best_week = greatest(b.best_week, (select count(*) from public.worker_album_copy c where c.user_id = p_user and c.stuck
           and c.stuck_at >= date_trunc('week', v_today)::timestamptz)) where b.user_id = p_user;

  -- now and then a spare goes on the swap board, for a sticker he misses (the swap functions' own limits apply)
  if random() < 0.15 and (select count(*) from public.worker_album_swap where user_id = p_user and status = 'open') < 4 then
    select c.sticker_id into v_give from public.worker_album_copy c join public.worker_album_sticker s on s.id = c.sticker_id
     where c.user_id = p_user and c.copies > 1 and not s.ace order by random() limit 1;
    select s.id into v_want from public.worker_album_pool() s
     where not exists (select 1 from public.worker_album_copy c where c.user_id = p_user and c.sticker_id = s.id and c.copies > 0) order by random() limit 1;
    if v_give is not null and v_want is not null then insert into public.worker_album_swap (user_id, give, want) values (p_user, v_give, v_want); end if;
  end if;
  return jsonb_build_object('ok', true);
end $function$;

-- the whole house, once a day (Europe/Athens morning; pg_cron runs in UTC — 08:13 UTC is 10:13 in Athens in winter)
create or replace function public.worker_album_bots_run()
 returns int language plpgsql security definer set search_path to 'public' as $function$
declare v_u uuid; v_n int := 0;
begin
  for v_u in select user_id from public.worker_album_bot where active order by random() loop
    begin perform public.worker_album_bot_day(v_u); v_n := v_n + 1;
    exception when others then null; end;
  end loop;
  return v_n;
end $function$;

-- awards: a house collector never receives one (rebuilt from 20261201090000: one line added at the top)
do $do$
declare v_def text;
begin
  select pg_get_functiondef('public.worker_album_award(uuid, text, text, text)'::regprocedure) into v_def;
  if position('worker_album_is_bot' in v_def) = 0 then
    v_def := replace(v_def, 'begin
  select * into v_rule from public.worker_album_award_rule(p_reason);',
      'begin
  if public.worker_album_is_bot(p_user) then return jsonb_build_object(''ok'', true, ''skipped'', ''house''); end if;
  select * into v_rule from public.worker_album_award_rule(p_reason);');
    execute v_def;
  end if;
end $do$;

revoke all on function public.worker_album_is_bot(uuid), public.worker_album_bot_day(uuid), public.worker_album_bots_run() from public, anon, authenticated;
grant execute on function public.worker_album_bots_run() to service_role;

-- the first ten of a page are real fans: a house collector who finishes a page is not written there
create or replace function public.worker_album_first_fans_only()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if public.worker_album_is_bot(new.user_id) then return null; end if;
  return new;
end $function$;
drop trigger if exists worker_album_first_fans_only on public.worker_album_first;
create trigger worker_album_first_fans_only before insert on public.worker_album_first
  for each row execute function public.worker_album_first_fans_only();

-- the house's first day now, then every morning
select public.worker_album_bots_run();
do $do$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $x$select cron.unschedule(jobid) from cron.job where jobname = 'marketing:album-bots'$x$;
    execute $x$select cron.schedule('marketing:album-bots', '13 8 * * *', 'select public.worker_album_bots_run()')$x$;
  end if;
end $do$;
