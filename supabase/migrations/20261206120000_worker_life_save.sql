-- LIFE: the cloud save (owner, 6.12.2026: "a reliable save — cloud and browser; progress and the personal album follow the
-- player across devices"). One row per account and club. The browser is always written first and the game never waits
-- on this; the cloud copy is pushed behind it when the player is signed in.
--
-- Conflict-safe: every write names the revision it was based on. If the cloud moved on meanwhile (another device), the
-- write is refused and the current copy is returned, so the client chooses (lib/life/hood/cloud.ts → choose: the life
-- that has lived further wins; the other is kept in `prev`). The last three replaced copies stay in `prev`, so a bad
-- write can be walked back. The body is the game's own save (story state: flags, bonds = relationships, keeps =
-- ownership, done = history; the album's found stickers), capped at 96 kB.
--
-- No trigger on auth.users; RLS on with no policies: the table is reached only through the two functions below.
-- Free tier: one small row per player per club (a few kB); no growth per minute or per match.

create table if not exists public.worker_life_save (
  user_id    uuid not null references auth.users(id) on delete cascade,
  club       text not null check (club ~ '^[a-z0-9-]{2,48}$'),
  rev        integer not null default 0 check (rev >= 0),
  body       jsonb not null,
  prev       jsonb not null default '[]'::jsonb,
  device     text,
  saved_at   timestamptz not null default now(),
  primary key (user_id, club),
  constraint worker_life_save_body_size check (pg_column_size(body) <= 98304)
);
alter table public.worker_life_save enable row level security;
revoke all on public.worker_life_save from anon, authenticated;

-- the signed-in player's save for a club: {rev, body, saved_at} or null
create or replace function public.worker_life_save_get(p_club text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select case when auth.uid() is null then null else
    (select jsonb_build_object('rev', s.rev, 'body', s.body, 'saved_at', s.saved_at)
       from public.worker_life_save s where s.user_id = auth.uid() and s.club = p_club) end
$function$;

-- write when the cloud is still at p_base; otherwise refuse and hand back what is there
create or replace function public.worker_life_save_put(p_club text, p_base integer, p_body jsonb, p_device text default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_uid uuid := auth.uid(); v_row public.worker_life_save;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signed-out'); end if;
  if p_club !~ '^[a-z0-9-]{2,48}$' or jsonb_typeof(p_body) <> 'object' then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  if pg_column_size(p_body) > 98304 then return jsonb_build_object('ok', false, 'why', 'too-big'); end if;
  select * into v_row from public.worker_life_save where user_id = v_uid and club = p_club for update;
  if not found then
    if coalesce(p_base, 0) <> 0 then
      return jsonb_build_object('ok', false, 'why', 'conflict', 'rev', 0, 'body', null);
    end if;
    insert into public.worker_life_save (user_id, club, rev, body, device) values (v_uid, p_club, 1, p_body, left(p_device, 64));
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;
  if v_row.rev <> coalesce(p_base, -1) then
    return jsonb_build_object('ok', false, 'why', 'conflict', 'rev', v_row.rev, 'body', v_row.body, 'saved_at', v_row.saved_at);
  end if;
  update public.worker_life_save
     set rev = v_row.rev + 1, body = p_body, device = left(p_device, 64), saved_at = now(),
         prev = (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
                   select x from jsonb_array_elements(jsonb_build_array(jsonb_build_object('rev', v_row.rev, 'body', v_row.body, 'saved_at', v_row.saved_at)) || v_row.prev) with ordinality as t(x, n)
                   order by n limit 3) q)
   where user_id = v_uid and club = p_club;
  return jsonb_build_object('ok', true, 'rev', v_row.rev + 1);
end
$function$;

revoke all on function public.worker_life_save_get(text) from public, anon;
revoke all on function public.worker_life_save_put(text, integer, jsonb, text) from public, anon;
grant execute on function public.worker_life_save_get(text) to authenticated;
grant execute on function public.worker_life_save_put(text, integer, jsonb, text) to authenticated;
