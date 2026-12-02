-- THE ALBUM 2 (01.12.2026): aces, awards and the quiet race. Stages 1–2 of the owner's approved plan; nothing here takes money.
--
-- Aces: two or three stars per club on real faces only (content/manual/album-aces.json), kept as edition 90 rows with `ace = true`. An ace is never
--   drawn, never picked, never traded in or swapped: it is won (a page or a club made whole, a Manager title, a Rumble streak),
--   and it goes straight into its gold frame on the page of the man's own years. Its rarity is the real count of collectors who hold it.
-- Awards: every achievement on FAN LIFE that the database can see pays an envelope through ONE function, worker_album_award.
--   Each prize is keyed (user, reason, ref) so the same deed never pays twice, and capped per day/week/month.
-- The race: when a sticker was stuck, the best week, the first ten to finish each page, and this week's club race.
--
-- Rebuilt from the live definitions read on 01.12.2026 (pg_get_functiondef), changed only where marked "ace" or "award".

-- ------------------------------------------------------------------ columns and tables
alter table public.worker_album_sticker add column if not exists ace boolean not null default false;
alter table public.worker_album_copy    add column if not exists stuck_at timestamptz;
alter table public.worker_album_book    add column if not exists best_week smallint not null default 0;
-- the black-marker X a fan draws over a man he cannot stand (owner, 01.12.2026): his own album only, undone any time
alter table public.worker_album_copy    add column if not exists crossed boolean not null default false;
update public.worker_album_copy set stuck_at = first_at where stuck and stuck_at is null;
create index if not exists worker_album_copy_stuck_at on public.worker_album_copy (stuck_at) where stuck;

alter table public.worker_album_envelope drop constraint if exists worker_album_envelope_kind_check;
alter table public.worker_album_envelope add constraint worker_album_envelope_kind_check
  check (kind = any (array['daily','starter','bonus','pick','trade','swap','coupon','reward']));

create table if not exists public.worker_album_award (
  user_id    uuid not null,
  reason     text not null check (reason ~ '^[a-z0-9_]{2,40}$'),
  ref        text not null check (length(ref) between 1 and 120),
  envelope   uuid,
  created_at timestamptz not null default now(),
  primary key (user_id, reason, ref)
);
create index if not exists worker_album_award_window on public.worker_album_award (user_id, reason, created_at);

create table if not exists public.worker_album_first (
  club    text not null,
  page    smallint not null,
  place   smallint not null check (place between 1 and 10),
  user_id uuid not null,
  at      timestamptz not null default now(),
  primary key (club, page, place),
  unique (club, page, user_id)
);

alter table public.worker_album_award enable row level security;
alter table public.worker_album_first enable row level security;
revoke all on public.worker_album_award, public.worker_album_first from anon, authenticated;

-- ------------------------------------------------------------------ the aces (edition 90; page 20 is never drawn as a page)
insert into public.worker_album_sticker (id, club, edition, slot, page, person_id, record_id, name, active, ace, updated_at) values
  ('hapoel-tel-aviv:101','hapoel-tel-aviv',90,101,20,'pl_5c50316169','p_d5b6d6ee0a','Moshe Sinai',true,true,now()),
  ('hapoel-tel-aviv:102','hapoel-tel-aviv',90,102,20,'pl_24eed6093f','p_5f3ad834a6','Gidon Tish',true,true,now()),
  ('hapoel-tel-aviv:103','hapoel-tel-aviv',90,103,20,'pl_a3a0da73ab','p_2cc60c0e20','Salim Toama',true,true,now()),
  ('zrinjski-mostar:101','zrinjski-mostar',90,101,20,'pl_82edeeb6f1','zrinjski-mostar:nardin-mulahusejnovic','Nardin Mulahusejnović',true,true,now()),
  ('zrinjski-mostar:102','zrinjski-mostar',90,102,20,'pl_806388380d','zrinjski-mostar:r26-ognjen-todorovic','Ognjen Todorović',true,true,now()),
  ('hapoel-petah-tikva:101','hapoel-petah-tikva',90,101,20,'pl_b4008496c2','hapoel-petah-tikva:r26-rafi-cohen-gk','Rafi Cohen',true,true,now()),
  ('hapoel-petah-tikva:102','hapoel-petah-tikva',90,102,20,'pl_610f51c917','hapoel-petah-tikva:r26-itzhak-vissoker','Yitzhak Vissoker',true,true,now()),
  ('panathinaikos:101','panathinaikos',90,101,20,'pl_576c8c46f7','panathinaikos:giorgos-karagounis','Giorgos Karagounis',true,true,now()),
  ('panathinaikos:102','panathinaikos',90,102,20,'pl_6e5d098fc2','panathinaikos:antonis-nikopolidis','Antonis Nikopolidis',true,true,now()),
  ('aek-athens:101','aek-athens',90,101,20,'pl_f7544dce6a','aek-athens:p-46c0ff1549ef2d','Demis Nikolaidis',true,true,now()),
  ('aek-athens:102','aek-athens',90,102,20,'pl_90f19259eb','aek-athens:p-2cef59e24a5992','Thomas Mavros',true,true,now()),
  ('celtic:101','celtic',90,101,20,'pl_83542659d7','celtic:p-f9f9d9206e0593','Henrik Larsson',true,true,now()),
  ('celtic:102','celtic',90,102,20,'pl_6ed005ffba','celtic:p-bba452e5216b39','Billy McNeill',true,true,now()),
  ('st-pauli:101','st-pauli',90,101,20,'pl_a79f368f04','st-pauli:wv-608e53af93','Holger Stanislawski',true,true,now()),
  ('st-pauli:102','st-pauli',90,102,20,'pl_b947066947','st-pauli:wv-2b3aa662d5','Klaus Thomforde',true,true,now()),
  ('olympiacos:101','olympiacos',90,101,20,'pl_c18d42a8a9','olympiacos:r26-rivaldo','Rivaldo',true,true,now()),
  ('olympiacos:102','olympiacos',90,102,20,'pl_3cc7728e69','olympiacos:r26-djordjevic','Predrag Djordjevic',true,true,now()),
  ('olympiacos:103','olympiacos',90,103,20,'pl_8d32903a41','olympiacos:r26-fortounis','Kostas Fortounis',true,true,now()),
  ('raja-casablanca:101','raja-casablanca',90,101,20,'pl_a43e7fa427','raja-casablanca:p-mg-601e2994fe00','Said Ghandi',true,true,now()),
  ('raja-casablanca:102','raja-casablanca',90,102,20,'pl_39610f6b33','raja-casablanca:p-mg-342be4ab1aab','Mustapha Khalif',true,true,now()),
  ('wydad-casablanca:101','wydad-casablanca',90,101,20,'pl_0f90811cbe','wydad-casablanca:p-mg-c9e863a2577d','Aziz Bouderbala',true,true,now()),
  ('wydad-casablanca:102','wydad-casablanca',90,102,20,'pl_61db26c62e','wydad-casablanca:p-mg-144a8cc17e08','Fadel Jilal',true,true,now()),
  ('al-ahly:101','al-ahly',90,101,20,'pl_0a079b5187','al-ahly:p-mg-ec5ebe2cf877','Mahmoud El Khatib',true,true,now()),
  ('al-ahly:102','al-ahly',90,102,20,'pl_d72b74fc7b','al-ahly:p-mg-60ac6c7935e8','Mohamed Aboutrika',true,true,now()),
  ('al-ahly:103','al-ahly',90,103,20,'pl_4e256aaaa5','al-ahly:p-mg-cd8a94cb5f64','Hossam Hassan',true,true,now()),
  ('atalanta:101','atalanta',90,101,20,'pl_60638ade07','atalanta:p-u-9f452b2dfbe6a27c','Josip Iličić',true,true,now()),
  ('atalanta:102','atalanta',90,102,20,'pl_d79ab8015e','atalanta:p-u-a5d8cc4cc513d576','Duván Zapata',true,true,now()),
  ('maccabi-haifa:101','maccabi-haifa',90,101,20,'pl_e19a7efc5a','maccabi-haifa:p-u-b9e3924824fdf221','Yaniv Katan',true,true,now()),
  ('maccabi-haifa:102','maccabi-haifa',90,102,20,'pl_408cd698f6','maccabi-haifa:p-u-9ef0aad3fd3ffa9f','Alon Harazi',true,true,now())
on conflict (id) do update set person_id = excluded.person_id, record_id = excluded.record_id, name = excluded.name,
  active = true, ace = true, updated_at = now();

-- ------------------------------------------------------------------ ace: the pool never holds an ace
create or replace function public.worker_album_pool()
 returns setof public.worker_album_sticker language sql stable security definer set search_path to 'public' as $function$
  select s.* from public.worker_album_sticker s
   where s.active and not s.ace
     and (s.club in (select club from public.worker_album_wing where open)
          or not exists (select 1 from public.worker_album_wing where open))
$function$;

-- ace: a pick never chooses an ace
create or replace function public.worker_album_pick(p_sticker text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_book public.worker_album_book;
begin
  select * into v_book from public.worker_album_book where user_id = v_user for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'Open your album first.'); end if;
  if v_book.picks < 1 then return jsonb_build_object('ok', false, 'error', 'No pick to spend — five collecting days in a week earn one.'); end if;
  if not exists (select 1 from public.worker_album_sticker where id = p_sticker and active and not ace) then return jsonb_build_object('ok', false, 'error', 'No such sticker.'); end if;
  if exists (select 1 from public.worker_album_copy where user_id = v_user and sticker_id = p_sticker and copies > 0) then return jsonb_build_object('ok', false, 'error', 'You already hold that sticker.'); end if;
  perform public.worker_album_give(v_user, p_sticker, 'base');
  update public.worker_album_book set picks = picks - 1 where user_id = v_user;
  return jsonb_build_object('ok', true, 'sticker', p_sticker);
end $function$;

-- ace: five spares never buy an ace, and an ace is never one of the five
create or replace function public.worker_album_trade(p_give text[], p_want text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_id text; v_spare int;
begin
  if p_give is null or array_length(p_give, 1) <> 5 then return jsonb_build_object('ok', false, 'error', 'Give exactly five spare copies.'); end if;
  if not exists (select 1 from public.worker_album_sticker where id = p_want and active and not ace) then return jsonb_build_object('ok', false, 'error', 'No such sticker.'); end if;
  if exists (select 1 from public.worker_album_sticker where id = any(p_give) and ace) then return jsonb_build_object('ok', false, 'error', 'An ace is never traded.'); end if;
  if exists (select 1 from public.worker_album_copy where user_id = v_user and sticker_id = p_want and copies > 0) then return jsonb_build_object('ok', false, 'error', 'You already hold that sticker.'); end if;
  for v_id in select unnest(p_give) group by 1 loop
    select copies - 1 into v_spare from public.worker_album_copy where user_id = v_user and sticker_id = v_id for update;
    if coalesce(v_spare, 0) < (select count(*) from unnest(p_give) g where g = v_id) then
      return jsonb_build_object('ok', false, 'error', 'Only spare copies can be traded in — one of each stays in your album.');
    end if;
  end loop;
  update public.worker_album_copy c set copies = c.copies - g.n
    from (select x as id, count(*)::smallint n from unnest(p_give) x group by x) g
   where c.user_id = v_user and c.sticker_id = g.id;
  perform public.worker_album_give(v_user, p_want, 'base');
  insert into public.worker_album_envelope (user_id, day, kind, seq, wing, stickers, variants, fresh)
  values (v_user, public.worker_album_today(), 'trade', (select count(*) from public.worker_album_envelope where user_id = v_user and day = public.worker_album_today() and kind = 'trade'),
          split_part(p_want, ':', 1), array[p_want], array['base'], array[true]);
  return jsonb_build_object('ok', true, 'sticker', p_want);
end $function$;

-- ace: an ace is never offered on the swap board (the wanted side already comes from the pool)
create or replace function public.worker_album_swap_offer(p_give text, p_want text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_id uuid;
begin
  if not exists (select 1 from public.worker_album_book where user_id = v_user) then return jsonb_build_object('ok', false, 'error', 'Open your album first.'); end if;
  if not exists (select 1 from public.worker_album_pool() where id = p_want) or not exists (select 1 from public.worker_album_sticker where id = p_give and active and not ace) then
    return jsonb_build_object('ok', false, 'error', 'No such sticker.'); end if;
  if public.worker_album_free_spares(v_user, p_give) < 1 then return jsonb_build_object('ok', false, 'error', 'Only a spare copy can be offered — one of each stays in your album.'); end if;
  if exists (select 1 from public.worker_album_copy where user_id = v_user and sticker_id = p_want and copies > 0) then return jsonb_build_object('ok', false, 'error', 'You already hold that sticker.'); end if;
  if (select count(*) from public.worker_album_swap where user_id = v_user and status = 'open') >= 12 then return jsonb_build_object('ok', false, 'error', 'Twelve open swaps at a time — cancel one first.'); end if;
  if exists (select 1 from public.worker_album_swap where user_id = v_user and status = 'open' and give = p_give and want = p_want) then return jsonb_build_object('ok', false, 'error', 'That swap is already on the board.'); end if;
  insert into public.worker_album_swap (user_id, give, want) values (v_user, p_give, p_want) returning id into v_id;
  return jsonb_build_object('ok', true, 'swap', v_id);
end $function$;

-- ------------------------------------------------------------------ award: the prize table, and the one door every achievement pays through
-- prize: 'envelope' two from the whole album (one sure to be new) · 'club' two from the fan's club (one sure to be new) ·
--        'ace' an ace of that club he lacks, then a club envelope beside it (no ace left: the club envelope alone)
-- window/cap: how often the reason may pay (day/week/month/ever) and how many times inside the window
create or replace function public.worker_album_award_rule(p_reason text)
 returns table (prize text, win text, cap int) language sql immutable set search_path to 'public' as $function$
  select r.prize, r.win, r.cap from (values
    ('page_complete',   'club',     'ever',  1000),
    ('club_complete',   'ace',      'ever',  100),
    ('manager_title',   'ace',      'week',  2),
    ('trivia_perfect',  'envelope', 'day',   1),
    ('rumble_streak5',  'club',     'week',  1),
    ('market_listing',  'envelope', 'month', 3)
  ) r(reason, prize, win, cap) where r.reason = p_reason
$function$;

create or replace function public.worker_album_award(p_user uuid, p_reason text, p_ref text, p_club text default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_rule record; v_book public.worker_album_book; v_today date := public.worker_album_today(); v_from timestamptz;
        v_club text; v_ids text[] := '{}'; v_var text[] := '{}'; v_fresh boolean[] := '{}'; v_ace text; v_id text; v_v text; v_env uuid; v_n int;
begin
  select * into v_rule from public.worker_album_award_rule(p_reason);
  if not found then return jsonb_build_object('ok', false, 'error', 'unknown reason'); end if;
  select * into v_book from public.worker_album_book where user_id = p_user;
  if not found then return jsonb_build_object('ok', true, 'skipped', 'no album'); end if;
  if p_ref is null or length(p_ref) < 1 then return jsonb_build_object('ok', false, 'error', 'no ref'); end if;
  perform pg_advisory_xact_lock(hashtext('album-award:' || p_user::text));
  if exists (select 1 from public.worker_album_award where user_id = p_user and reason = p_reason and ref = left(p_ref, 120)) then
    return jsonb_build_object('ok', true, 'already', true); end if;
  v_from := case v_rule.win when 'day' then v_today::timestamptz when 'week' then date_trunc('week', v_today)::timestamptz
                            when 'month' then date_trunc('month', v_today)::timestamptz else '-infinity'::timestamptz end;
  if (select count(*) from public.worker_album_award where user_id = p_user and reason = p_reason and created_at >= v_from) >= v_rule.cap then
    return jsonb_build_object('ok', true, 'capped', true); end if;

  v_club := coalesce(p_club, v_book.wing);
  if v_rule.prize = 'ace' then
    select s.id into v_ace from public.worker_album_sticker s
     where s.ace and s.active and s.club = v_club
       and not exists (select 1 from public.worker_album_copy c where c.user_id = p_user and c.sticker_id = s.id and c.copies > 0)
     order by s.slot limit 1;
  end if;
  if v_ace is not null then v_ids := array[v_ace]; end if;
  if v_rule.prize in ('club', 'ace') then
    select v_ids || coalesce(array_agg(id), '{}') into v_ids from (
      (select s.id from public.worker_album_pool() s where s.club = v_club
         and not exists (select 1 from public.worker_album_copy c where c.user_id = p_user and c.sticker_id = s.id and c.copies > 0)
       order by random() limit 1)
      union all
      (select s.id from public.worker_album_pool() s where s.club = v_club order by random() limit 1)) x;
    if coalesce(array_length(v_ids, 1), 0) < 2 then v_ids := v_ids || public.worker_album_draw(p_user, 2, true); end if;
  else
    v_ids := public.worker_album_draw(p_user, 2, true);
  end if;
  select array_agg(distinct x) into v_ids from unnest(v_ids) x;
  if coalesce(array_length(v_ids, 1), 0) = 0 then return jsonb_build_object('ok', false, 'error', 'The album has no stickers yet.'); end if;
  -- the ace last, so it is the last card turned over in the packet
  select array_agg(x order by coalesce(x = v_ace, false)) into v_ids from unnest(v_ids) x;

  foreach v_id in array v_ids loop
    v_v := case when v_id = v_ace then 'gold' else public.worker_album_variant() end;
    v_var := v_var || v_v;
    v_fresh := v_fresh || public.worker_album_give(p_user, v_id, v_v);
  end loop;
  -- an ace goes straight onto the Aces page
  if v_ace is not null then update public.worker_album_copy set stuck = true, stuck_at = coalesce(stuck_at, now()) where user_id = p_user and sticker_id = v_ace; end if;

  select count(*) into v_n from public.worker_album_envelope where user_id = p_user and day = v_today and kind = 'reward';
  insert into public.worker_album_envelope (user_id, day, kind, seq, wing, stickers, variants, fresh)
  values (p_user, v_today, 'reward', v_n, split_part(v_ids[1], ':', 1), v_ids, v_var, v_fresh) returning id into v_env;
  insert into public.worker_album_award (user_id, reason, ref, envelope) values (p_user, p_reason, left(p_ref, 120), v_env);
  return jsonb_build_object('ok', true, 'envelope', v_env, 'reason', p_reason, 'ace', v_ace);
end $function$;

-- ------------------------------------------------------------------ stick: remember when, and pay for a page or a club made whole
create or replace function public.worker_album_stick(p_sticker text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_s public.worker_album_sticker; v_was boolean; v_week int; v_place int; v_out jsonb := '[]'::jsonb; v_r jsonb;
begin
  select c.stuck into v_was from public.worker_album_copy c where c.user_id = v_user and c.sticker_id = p_sticker and c.copies > 0;
  if not found then return jsonb_build_object('ok', false, 'error', 'You do not hold that sticker yet.'); end if;
  update public.worker_album_copy set stuck = true, stuck_at = coalesce(stuck_at, now()) where user_id = v_user and sticker_id = p_sticker;
  if v_was then return jsonb_build_object('ok', true, 'sticker', p_sticker); end if;

  select * into v_s from public.worker_album_sticker where id = p_sticker;
  if v_s.ace then return jsonb_build_object('ok', true, 'sticker', p_sticker); end if;

  -- the best week (the quiet race against yourself)
  select count(*) into v_week from public.worker_album_copy
   where user_id = v_user and stuck and stuck_at >= date_trunc('week', public.worker_album_today())::timestamptz;
  update public.worker_album_book set best_week = greatest(best_week, v_week) where user_id = v_user;

  -- a page made whole: an envelope, and a place among the first ten
  if not exists (select 1 from public.worker_album_sticker s where s.club = v_s.club and s.page = v_s.page and s.active and not s.ace and s.edition = v_s.edition
                  and not exists (select 1 from public.worker_album_copy c where c.user_id = v_user and c.sticker_id = s.id and c.stuck)) then
    v_r := public.worker_album_award(v_user, 'page_complete', v_s.club || ':' || v_s.page, v_s.club);
    v_out := v_out || jsonb_build_object('page', v_s.page, 'club', v_s.club, 'award', v_r);
    select count(*) + 1 into v_place from public.worker_album_first where club = v_s.club and page = v_s.page;
    if v_place <= 10 then
      insert into public.worker_album_first (club, page, place, user_id) values (v_s.club, v_s.page, v_place, v_user) on conflict do nothing;
    end if;
    -- the whole club: an ace
    if not exists (select 1 from public.worker_album_sticker s where s.club = v_s.club and s.active and not s.ace and s.edition = v_s.edition
                    and not exists (select 1 from public.worker_album_copy c where c.user_id = v_user and c.sticker_id = s.id and c.stuck)) then
      v_r := public.worker_album_award(v_user, 'club_complete', v_s.club, v_s.club);
      v_out := v_out || jsonb_build_object('club', v_s.club, 'whole', true, 'award', v_r);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'sticker', p_sticker, 'made', v_out);
end $function$;

-- ------------------------------------------------------------------ the quiet race: what one collector sees about himself and the album
create or replace function public.worker_album_standing()
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_book public.worker_album_book; v_week timestamptz := date_trunc('week', public.worker_album_today())::timestamptz;
        v_mine int; v_n int; v_below int; v_this int;
begin
  select * into v_book from public.worker_album_book where user_id = v_user;
  if not found then return jsonb_build_object('ok', true, 'book', false); end if;
  select count(*) into v_mine from public.worker_album_copy c join public.worker_album_sticker s on s.id = c.sticker_id where c.user_id = v_user and c.stuck and not s.ace;
  select count(*) into v_this from public.worker_album_copy where user_id = v_user and stuck and stuck_at >= v_week;
  select count(*), count(*) filter (where n < v_mine) into v_n, v_below from (
    select b.user_id, (select count(*) from public.worker_album_copy c join public.worker_album_sticker s on s.id = c.sticker_id where c.user_id = b.user_id and c.stuck and not s.ace) n
      from public.worker_album_book b) t;
  return jsonb_build_object('ok', true, 'book', true,
    'stuck', v_mine, 'thisWeek', v_this, 'bestWeek', greatest(v_book.best_week, v_this),
    'collectors', v_n,
    -- a share is said only once there are enough collectors for it to mean something
    'ahead', case when v_n >= 5 then round(100.0 * v_below / greatest(v_n - 1, 1))::int else null end,
    'firsts', coalesce((select jsonb_agg(jsonb_build_object('club', f.club, 'page', f.page, 'place', f.place) order by f.at)
                          from public.worker_album_first f where f.user_id = v_user), '[]'::jsonb),
    'race', coalesce((select jsonb_agg(jsonb_build_object('club', r.wing, 'stuck', r.n) order by r.n desc, r.wing)
                        from (select b.wing, count(*)::int n from public.worker_album_copy c join public.worker_album_book b on b.user_id = c.user_id
                               where c.stuck and c.stuck_at >= v_week group by b.wing) r), '[]'::jsonb),
    'awards', coalesce((select jsonb_agg(jsonb_build_object('reason', a.reason, 'at', a.created_at) order by a.created_at desc)
                          from (select reason, created_at from public.worker_album_award where user_id = v_user order by created_at desc limit 12) a), '[]'::jsonb));
end $function$;

-- what the whole album says, signed in or not: who finished each page first, and how many hold each ace
create or replace function public.worker_album_hall()
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select jsonb_build_object('ok', true,
    'aces', coalesce((select jsonb_object_agg(s.id, (select count(*) from public.worker_album_copy c where c.sticker_id = s.id and c.copies > 0))
                        from public.worker_album_sticker s where s.ace and s.active), '{}'::jsonb),
    'firsts', coalesce((select jsonb_agg(jsonb_build_object('club', f.club, 'page', f.page, 'place', f.place, 'who', public.worker_album_who(f.user_id)) order by f.club, f.page, f.place)
                          from public.worker_album_first f), '[]'::jsonb))
$function$;


-- ------------------------------------------------------------------ award: a listing on the market (owner: "whoever lists on the market gets a gift envelope")
-- A trigger on FAN LIFE's own table, never on auth.users. A failure of the album never stops a listing.
create or replace function public.worker_album_award_listing()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if (new.for_sale or new.for_trade) and (tg_op = 'INSERT' or not (coalesce(old.for_sale, false) or coalesce(old.for_trade, false))) then
    begin perform public.worker_album_award(new.user_id, 'market_listing', new.id::text);
    exception when others then null; end;
  end if;
  return new;
end $function$;
drop trigger if exists worker_album_award_listing on public.worker_collector_item;
create trigger worker_album_award_listing after insert or update of for_sale, for_trade on public.worker_collector_item
  for each row execute function public.worker_album_award_listing();

-- ------------------------------------------------------------------ Royal Rumble results, recorded on the server (owner, 01.12.2026: "solve the recording of Rumble wins")
-- One row per collector, so it never grows past them: played, won, the current run and the best run, and the keys of the last
-- 300 matches he played. A match counts ONCE — the same solo deal (s:<seed>), lived deal (l:<seed>) or live room (r:<room>)
-- submitted again is a replay and changes nothing, so a lost deal cannot be played again until it is won.
create table if not exists public.worker_rumble_streak (
  user_id    uuid primary key,
  played     integer not null default 0,
  won        integer not null default 0,
  run        smallint not null default 0,
  best       smallint not null default 0,
  recent     text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.worker_rumble_streak enable row level security;
revoke all on public.worker_rumble_streak from anon, authenticated;

create or replace function public.worker_rumble_result(p_user uuid, p_key text, p_won boolean)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_row public.worker_rumble_streak; v_award jsonb;
begin
  if p_key is null or p_key !~ '^[slr]:[0-9a-f-]{1,40}$' then return jsonb_build_object('ok', false, 'error', 'bad key'); end if;
  insert into public.worker_rumble_streak (user_id) values (p_user) on conflict do nothing;
  select * into v_row from public.worker_rumble_streak where user_id = p_user for update;
  if p_key = any(v_row.recent) then return jsonb_build_object('ok', true, 'replay', true, 'run', v_row.run); end if;
  update public.worker_rumble_streak set
    played = played + 1, won = won + case when p_won then 1 else 0 end,
    run = case when p_won then least(run + 1, 999) else 0 end,
    best = greatest(best, case when p_won then least(run + 1, 999) else 0 end),
    recent = (array[p_key] || recent)[1:300], updated_at = now()
   where user_id = p_user returning * into v_row;
  if p_won and v_row.run > 0 and v_row.run % 5 = 0 then
    v_award := public.worker_album_award(p_user, 'rumble_streak5', to_char(public.worker_album_today(), 'IYYY-IW'));
  end if;
  return jsonb_build_object('ok', true, 'run', v_row.run, 'best', v_row.best, 'won', v_row.won, 'played', v_row.played, 'award', v_award);
end $function$;

-- ------------------------------------------------------------------ me: a reward envelope says what it was won for (rebuilt from the live definition)
create or replace function public.worker_album_me()
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid(); v_book public.worker_album_book; v_today date := public.worker_album_today();
begin
  select * into v_book from public.worker_album_book where user_id = v_user;
  if not found then return jsonb_build_object('ok', true, 'book', null, 'today', v_today); end if;
  return jsonb_build_object('ok', true, 'today', v_today,
    'book', jsonb_build_object('wing', v_book.wing, 'cover', v_book.cover, 'picks', v_book.picks, 'weekDays', case when v_book.week_start = date_trunc('week', v_today)::date then v_book.week_days else 0 end,
      'claimedToday', v_book.last_day = v_today, 'envelopes', v_book.envelopes, 'since', v_book.created_at),
    'copies', coalesce((select jsonb_agg(jsonb_build_array(sticker_id, copies, stuck, best, crossed)) from public.worker_album_copy where user_id = v_user and copies > 0), '[]'::jsonb),
    'waiting', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'kind', e.kind, 'stickers', e.stickers, 'variants', e.variants, 'fresh', e.fresh,
                                  'why', (select a.reason from public.worker_album_award a where a.envelope = e.id and a.user_id = v_user limit 1)) order by e.created_at)
                          from public.worker_album_envelope e where e.user_id = v_user and e.opened_at is null), '[]'::jsonb));
end $function$;

-- ------------------------------------------------------------------ the X: a fan crosses out (or rubs out) a stuck sticker in his own album; an ace is never crossed
create or replace function public.worker_album_cross(p_sticker text, p_on boolean)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := public.worker_album_uid();
begin
  if exists (select 1 from public.worker_album_sticker where id = p_sticker and ace) then return jsonb_build_object('ok', false, 'error', 'An ace stays as he is.'); end if;
  update public.worker_album_copy set crossed = coalesce(p_on, false) where user_id = v_user and sticker_id = p_sticker and stuck;
  if not found then return jsonb_build_object('ok', false, 'error', 'Stick him in first.'); end if;
  return jsonb_build_object('ok', true, 'sticker', p_sticker, 'crossed', coalesce(p_on, false));
end $function$;

-- ------------------------------------------------------------------ grants
revoke all on function public.worker_album_award_rule(text), public.worker_album_award(uuid, text, text, text),
  public.worker_album_standing(), public.worker_album_hall() from public, anon, authenticated;
grant execute on function public.worker_album_award(uuid, text, text, text) to service_role;
revoke all on function public.worker_album_award_listing(), public.worker_rumble_result(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.worker_rumble_result(uuid, text, boolean) to service_role;
revoke all on function public.worker_album_cross(text, boolean) from public, anon;
grant execute on function public.worker_album_cross(text, boolean) to authenticated;
grant execute on function public.worker_album_standing() to authenticated;
grant execute on function public.worker_album_hall() to anon, authenticated;
