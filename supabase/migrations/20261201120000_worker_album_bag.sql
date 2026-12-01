-- THE ALBUM: the swap bag, and an ace that is never also a regular sticker (owner, 01.12.2026).
--
-- 1. The swap bag replaces "choose what you want": you drop a spare into the bag and you get, at random, a spare another collector
--    dropped. If the bag holds one of somebody else's, the two change hands at once (preferring one you still miss); otherwise yours
--    waits there and the next collector who drops gets it, and you get theirs. Each side gets the new sticker as a small packet to
--    open. The spare leaves your album the moment it goes in (one of each always stays); a waiting one can be taken back.
--    The old give-for-want board stays readable for the offers already on it; nothing new is offered there.
-- 2. A man with an ace is ace-only: his regular sticker is never drawn, picked, traded for or dropped in the bag, and it does not
--    count toward his page — the frame is his ace's, won or waiting. Copies already held stay where they are (nothing is deleted).

-- ------------------------------------------------------------------ an ace-only man
create or replace function public.worker_album_ace_only(p_sticker text)
 returns boolean language sql stable security definer set search_path to 'public' as $function$
  select exists (select 1 from public.worker_album_sticker s join public.worker_album_sticker a
                   on a.ace and a.active and a.club = s.club and a.person_id = s.person_id
                 where s.id = p_sticker and not s.ace)
$function$;

create or replace function public.worker_album_pool()
 returns setof public.worker_album_sticker language sql stable security definer set search_path to 'public' as $function$
  select s.* from public.worker_album_sticker s
   where s.active and not s.ace
     and not exists (select 1 from public.worker_album_sticker a where a.ace and a.active and a.club = s.club and a.person_id = s.person_id)
     and (s.club in (select club from public.worker_album_wing where open)
          or not exists (select 1 from public.worker_album_wing where open))
$function$;

-- pick and trade: an ace-only man is never picked or bought with spares (rebuilt from the live definitions, one condition added)
do $do$
declare v_def text;
begin
  select pg_get_functiondef('public.worker_album_pick(text)'::regprocedure) into v_def;
  if position('worker_album_ace_only' in v_def) = 0 then
    execute replace(v_def, 'where id = p_sticker and active and not ace)', 'where id = p_sticker and active and not ace) or public.worker_album_ace_only(p_sticker)');
  end if;
  select pg_get_functiondef('public.worker_album_trade(text[], text)'::regprocedure) into v_def;
  if position('worker_album_ace_only' in v_def) = 0 then
    execute replace(v_def, 'where id = p_want and active and not ace)', 'where id = p_want and active and not ace) or public.worker_album_ace_only(p_want)');
  end if;
  -- a page or a club made whole counts the stickers a fan can collect: never an ace-only man's regular sticker
  select pg_get_functiondef('public.worker_album_stick(text)'::regprocedure) into v_def;
  if position('worker_album_ace_only' in v_def) = 0 then
    v_def := replace(v_def, 's.active and not s.ace and s.edition = v_s.edition', 's.active and not s.ace and not public.worker_album_ace_only(s.id) and s.edition = v_s.edition');
    v_def := replace(v_def, 's.club = v_s.club and s.active and not s.ace
', 's.club = v_s.club and s.active and not s.ace and not public.worker_album_ace_only(s.id)
');
    execute v_def;
  end if;
end $do$;

-- ------------------------------------------------------------------ the swap bag
create table if not exists public.worker_album_bag (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null,
  sticker    text not null references public.worker_album_sticker(id) on delete cascade,
  dropped_at timestamptz not null default now(),
  taken_by   uuid,
  got        text,
  closed_at  timestamptz
);
create index if not exists worker_album_bag_open on public.worker_album_bag (dropped_at) where taken_by is null and closed_at is null;
create index if not exists worker_album_bag_user on public.worker_album_bag (user_id, dropped_at desc);
alter table public.worker_album_bag enable row level security;
revoke all on public.worker_album_bag from anon, authenticated;

-- a small packet holding one swapped sticker (kind 'swap', as the old board's)
create or replace function public.worker_album_bag_packet(p_user uuid, p_sticker text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_fresh boolean; v_day date := public.worker_album_today();
begin
  v_fresh := public.worker_album_give(p_user, p_sticker, 'base');
  insert into public.worker_album_envelope (user_id, day, kind, seq, wing, stickers, variants, fresh)
  values (p_user, v_day, 'swap', (select count(*) from public.worker_album_envelope where user_id = p_user and day = v_day and kind = 'swap'),
          split_part(p_sticker, ':', 1), array[p_sticker], array['base'], array[v_fresh]);
end $function$;

-- drop one spare; the core used by fans and by the house collectors alike
create or replace function public.worker_album_bag_drop_for(p_user uuid, p_give text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_open public.worker_album_bag; v_mine uuid;
begin
  if not exists (select 1 from public.worker_album_book where user_id = p_user) then return jsonb_build_object('ok', false, 'error', 'Open your album first.'); end if;
  if not exists (select 1 from public.worker_album_sticker where id = p_give and active and not ace) or public.worker_album_ace_only(p_give) then
    return jsonb_build_object('ok', false, 'error', 'That one cannot go in the bag.'); end if;
  if public.worker_album_free_spares(p_user, p_give) < 1 then return jsonb_build_object('ok', false, 'error', 'Only a spare goes in the bag — one of each stays in your album.'); end if;
  if (select count(*) from public.worker_album_bag where user_id = p_user and taken_by is null and closed_at is null) >= 10 then
    return jsonb_build_object('ok', false, 'error', 'Ten of yours are already waiting in the bag.'); end if;
  -- the spare leaves the album now (escrow)
  update public.worker_album_copy set copies = copies - 1 where user_id = p_user and sticker_id = p_give;

  -- somebody else's spare already waiting? prefer one this collector misses, otherwise any
  select b.* into v_open from public.worker_album_bag b
   where b.taken_by is null and b.closed_at is null and b.user_id <> p_user
   order by (exists (select 1 from public.worker_album_copy c where c.user_id = p_user and c.sticker_id = b.sticker and c.copies > 0)), random()
   limit 1 for update skip locked;

  if v_open.id is null then
    insert into public.worker_album_bag (user_id, sticker) values (p_user, p_give) returning id into v_mine;
    return jsonb_build_object('ok', true, 'waiting', true, 'bag', v_mine);
  end if;

  -- the two change hands: he gets mine, I get his
  update public.worker_album_bag set taken_by = p_user, got = p_give, closed_at = now() where id = v_open.id;
  insert into public.worker_album_bag (user_id, sticker, taken_by, got, closed_at) values (p_user, p_give, v_open.user_id, v_open.sticker, now());
  perform public.worker_album_bag_packet(p_user, v_open.sticker);
  perform public.worker_album_bag_packet(v_open.user_id, p_give);
  return jsonb_build_object('ok', true, 'got', v_open.sticker, 'from', public.worker_album_who(v_open.user_id));
end $function$;

create or replace function public.worker_album_bag_drop(p_give text)
 returns jsonb language sql security definer set search_path to 'public' as $function$
  select public.worker_album_bag_drop_for(public.worker_album_uid(), p_give)
$function$;

-- take back one of yours still waiting
create or replace function public.worker_album_bag_take_back(p_bag uuid)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_row public.worker_album_bag;
begin
  update public.worker_album_bag set closed_at = now() where id = p_bag and user_id = v_user and taken_by is null and closed_at is null returning * into v_row;
  if v_row.id is null then return jsonb_build_object('ok', false, 'error', 'It has already been swapped.'); end if;
  update public.worker_album_copy set copies = copies + 1 where user_id = v_user and sticker_id = v_row.sticker;
  return jsonb_build_object('ok', true, 'sticker', v_row.sticker);
end $function$;

-- what the bag shows one collector: his spares waiting, what he got lately, and how full the bag is
create or replace function public.worker_album_bag_board()
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid();
begin
  return jsonb_build_object('ok', true,
    'inBag', (select count(*) from public.worker_album_bag where taken_by is null and closed_at is null),
    'waiting', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'sticker', sticker, 'at', dropped_at) order by dropped_at desc)
                          from public.worker_album_bag where user_id = v_user and taken_by is null and closed_at is null), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('gave', r.sticker, 'got', r.got, 'at', r.closed_at) order by r.closed_at desc)
                          from (select sticker, got, closed_at from public.worker_album_bag
                                 where user_id = v_user and taken_by is not null order by closed_at desc limit 8) r), '[]'::jsonb));
end $function$;

revoke all on function public.worker_album_ace_only(text), public.worker_album_bag_packet(uuid, text), public.worker_album_bag_drop_for(uuid, text),
  public.worker_album_bag_drop(text), public.worker_album_bag_take_back(uuid), public.worker_album_bag_board() from public, anon, authenticated;
grant execute on function public.worker_album_bag_drop(text), public.worker_album_bag_take_back(uuid), public.worker_album_bag_board() to authenticated;

-- the house collectors drop spares in the bag now and then, so it is never empty (rebuilt in place: the board offer becomes a drop)
do $do$
declare v_def text;
begin
  if to_regprocedure('public.worker_album_bot_day(uuid)') is not null then
    select pg_get_functiondef('public.worker_album_bot_day(uuid)'::regprocedure) into v_def;
    if position('worker_album_bag_drop_for' in v_def) = 0 then
      v_def := replace(v_def, 'if v_give is not null and v_want is not null then insert into public.worker_album_swap (user_id, give, want) values (p_user, v_give, v_want); end if;',
                              'if v_give is not null then perform public.worker_album_bag_drop_for(p_user, v_give); end if;');
      v_def := replace(v_def, 'if random() < 0.15 and (select count(*) from public.worker_album_swap where user_id = p_user and status = ''open'') < 4 then',
                              'if random() < 0.35 and (select count(*) from public.worker_album_bag where user_id = p_user and taken_by is null and closed_at is null) < 3 then');
      execute v_def;
    end if;
  end if;
end $do$;

-- retention: a finished swap is history; after 60 days the albums already hold what it moved
do $do$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $x$select cron.unschedule(jobid) from cron.job where jobname = 'marketing:album-bag-sweep'$x$;
    execute $x$select cron.schedule('marketing:album-bag-sweep', '29 3 * * *', 'delete from public.worker_album_bag where closed_at is not null and closed_at < now() - interval ''60 days''')$x$;
  end if;
end $do$;
