-- LIFE × THE ALBUM (17.12.2026): a player the hero met in LIFE and who signed for him puts that man's sticker, signed, into
-- the fan's real album. The database decides from the fan's own cloud save of that life (worker_life_save), never from
-- the browser's word: a `signed:<sticker id>` story flag names the meeting. One signed copy per man for ever, three a week.
-- Additive only: no table is changed; the ledger is worker_album_award (reason 'life_signed', ref = the sticker id).
create or replace function public.worker_life_signed_claim(p_club text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_user uuid := auth.uid(); v_flags jsonb; v_new text[] := '{}'; v_id text; v_week timestamptz;
begin
  if v_user is null then return jsonb_build_object('ok', false, 'why', 'signed-out'); end if;
  if p_club is null or p_club !~ '^[a-z0-9-]{2,40}$' then return jsonb_build_object('ok', false, 'why', 'club'); end if;
  if not exists (select 1 from public.worker_album_book where user_id = v_user) then return jsonb_build_object('ok', true, 'skipped', 'no album'); end if;
  select body #> '{story,state,flags}' into v_flags from public.worker_life_save where user_id = v_user and club = p_club;
  if v_flags is null or jsonb_typeof(v_flags) <> 'object' then return jsonb_build_object('ok', true, 'new', '[]'::jsonb); end if;
  perform pg_advisory_xact_lock(hashtext('album-award:' || v_user::text));
  v_week := date_trunc('week', public.worker_album_today())::timestamptz;
  for v_id in
    select s.id from jsonb_object_keys(v_flags) k
      join public.worker_album_sticker s on s.id = substr(k, 8)
     where k like 'signed:%' and s.club = p_club and s.active and not s.ace and (s.opens is null or s.opens <= public.worker_album_today())
     order by s.slot
  loop
    exit when (select count(*) from public.worker_album_award where user_id = v_user and reason = 'life_signed' and created_at >= v_week) >= 3;
    insert into public.worker_album_award (user_id, reason, ref) values (v_user, 'life_signed', v_id) on conflict do nothing;
    if found then
      insert into public.worker_album_copy (user_id, sticker_id, copies, stuck, best, first_at) values (v_user, v_id, 1, false, 'silver', now())
        on conflict (user_id, sticker_id) do update set copies = public.worker_album_copy.copies + 1,
          best = case when public.worker_album_copy.best = 'gold' then 'gold' else 'silver' end;
      v_new := v_new || v_id;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'new', to_jsonb(v_new));
end $function$;

-- the stickers this fan had signed in LIFE (the album draws the signature on them)
create or replace function public.worker_album_signed()
 returns text[] language sql stable security definer set search_path to 'public' as $function$
  select coalesce(array_agg(ref order by created_at), '{}') from public.worker_album_award where user_id = auth.uid() and reason = 'life_signed'
$function$;

revoke all on function public.worker_life_signed_claim(text), public.worker_album_signed() from public, anon;
grant execute on function public.worker_life_signed_claim(text), public.worker_album_signed() to authenticated;
