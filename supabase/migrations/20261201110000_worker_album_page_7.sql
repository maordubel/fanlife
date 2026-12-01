-- THE ALBUM's page 7 (owner, 01.12.2026: "do it" — the next page, on its date). Six more men a club from the stickers already
-- pressed for every squad (content/manual/album-page-7.json); each keeps the number printed on him (HTA–103).
--
-- 1. A squad's own numbers run past 100, so the slot check widens to 999 and the aces move to 901+ (nobody held one yet: checked
--    live on 01.12.2026 — no copy, no envelope, no swap names an ace; the rename touches no fan's album).
-- 2. Page 7 is edition 2, so the edition-1 sync (worker_album_catalog_sync) never switches it off. Its rows wait with
--    active = false and their opening day; at midnight Athens time the job switches on every row whose day has come.
-- 3. A whole club is every active sticker of the club, whichever edition (rebuilt from 20261201090000, one line changed).

alter table public.worker_album_sticker drop constraint if exists worker_album_sticker_slot_check;
alter table public.worker_album_sticker add constraint worker_album_sticker_slot_check check (slot between 1 and 999);
alter table public.worker_album_sticker add column if not exists opens date;

update public.worker_album_sticker set id = club || ':' || (slot + 800), slot = slot + 800, updated_at = now()
 where ace and slot < 900
   and not exists (select 1 from public.worker_album_copy c where c.sticker_id = worker_album_sticker.id)
   and not exists (select 1 from public.worker_album_swap w where w.give = worker_album_sticker.id or w.want = worker_album_sticker.id);

insert into public.worker_album_sticker (id, club, edition, slot, page, person_id, record_id, name, active, ace, opens, updated_at) values
  ('aek-athens:66','aek-athens',2,66,7,'pl_c0e407379c','aek-athens:p-fa653eca406c93','Traianos Dellas',false,false,date '2026-12-15',now()),
  ('aek-athens:222','aek-athens',2,222,7,'pl_208662a1fa','aek-athens:p-dh-8676013b74d5','Harold Moukoudi',false,false,date '2026-12-15',now()),
  ('aek-athens:236','aek-athens',2,236,7,'pl_67691f1b1d','aek-athens:p-dh-01e448074bd4','Filipe Relvas',false,false,date '2026-12-15',now()),
  ('aek-athens:240','aek-athens',2,240,7,'pl_fe5ad5cbfc','aek-athens:p-dh-670a9ea40337','Razvan Marin',false,false,date '2026-12-15',now()),
  ('aek-athens:260','aek-athens',2,260,7,'pl_06411a9683','aek-athens:p-328df000222d1d','Nikos Kostenoglou',false,false,date '2026-12-15',now()),
  ('aek-athens:262','aek-athens',2,262,7,'pl_7d8adfb013','aek-athens:p-066df1052defe1','Petros Mantalos',false,false,date '2026-12-15',now()),
  ('al-ahly:64','al-ahly',2,64,7,'pl_5ee142b40b','al-ahly:p-mg-a171ccf1efd9','Mohamed Hany',false,false,date '2026-12-15',now()),
  ('al-ahly:67','al-ahly',2,67,7,'pl_8bd820865c','al-ahly:p-mg-5871c19e3115','Mohamed Hamdy Sharaf',false,false,date '2026-12-15',now()),
  ('al-ahly:68','al-ahly',2,68,7,'pl_a2f96fd969','al-ahly:p-mg-25f092120bfc','Amr El Solia',false,false,date '2026-12-15',now()),
  ('al-ahly:70','al-ahly',2,70,7,'pl_696af44de8','al-ahly:p-mg-77359b7e2826','Aliou Dieng',false,false,date '2026-12-15',now()),
  ('al-ahly:75','al-ahly',2,75,7,'pl_4307e2f9fd','al-ahly:p-mg-970e6626231d','Ali Maâloul',false,false,date '2026-12-15',now()),
  ('al-ahly:76','al-ahly',2,76,7,'pl_95ce7ac2e5','al-ahly:p-mg-c66c5727fbbf','Emam Ashour',false,false,date '2026-12-15',now()),
  ('celtic:40','celtic',2,40,7,'pl_03dcdcfb51','celtic:p-dh-37a9d6105c4e','John Hughes',false,false,date '2026-12-15',now()),
  ('celtic:52','celtic',2,52,7,'pl_dd230c07f6','celtic:p-4c519397e2cdbd','Danny McGrain',false,false,date '2026-12-15',now()),
  ('celtic:170','celtic',2,170,7,'pl_2b782a44b2','celtic:p-dh-cacde2478fd4','Georgios Samaras',false,false,date '2026-12-15',now()),
  ('celtic:196','celtic',2,196,7,'pl_c347e8c920','celtic:p-120e626233c582','Callum McGregor',false,false,date '2026-12-15',now()),
  ('celtic:202','celtic',2,202,7,'pl_ad5ce2def3','celtic:wv-1618b622f2','Mikael Lustig',false,false,date '2026-12-15',now()),
  ('celtic:334','celtic',2,334,7,'pl_b601f3a105','celtic:p-4972b535d25054','Roy Aitken',false,false,date '2026-12-15',now()),
  ('hapoel-petah-tikva:39','hapoel-petah-tikva',2,39,7,'pl_74d88e1f5a','hapoel-petah-tikva:wv-b0614557a2','Gábor Márton',false,false,date '2026-12-15',now()),
  ('hapoel-petah-tikva:49','hapoel-petah-tikva',2,49,7,'pl_6594efb0d6','hapoel-petah-tikva:wv-ca9788b791','Djakaridja Koné',false,false,date '2026-12-15',now()),
  ('hapoel-petah-tikva:55','hapoel-petah-tikva',2,55,7,'pl_26afd85f99','hapoel-petah-tikva:wv-dda3debde6','Daniel Addo',false,false,date '2026-12-15',now()),
  ('hapoel-petah-tikva:72','hapoel-petah-tikva',2,72,7,'pl_63611051af','hapoel-petah-tikva:wv-9b4e86c071','Avi Rikan',false,false,date '2026-12-15',now()),
  ('hapoel-petah-tikva:75','hapoel-petah-tikva',2,75,7,'pl_a37be03e63','hapoel-petah-tikva:wv-77566fee5d','Matan Peleg',false,false,date '2026-12-15',now()),
  ('hapoel-petah-tikva:80','hapoel-petah-tikva',2,80,7,'pl_5b60142e8e','hapoel-petah-tikva:wv-b4ba5bd5bb','Roy Nawi',false,false,date '2026-12-15',now()),
  ('hapoel-tel-aviv:56','hapoel-tel-aviv',2,56,7,'pl_8960058708','p_0b04f3bfc5','Itay Shechter',false,false,date '2026-12-15',now()),
  ('hapoel-tel-aviv:103','hapoel-tel-aviv',2,103,7,'pl_a906cb1654','p_8b7e2d4cee','Shiye Feigenbaum',false,false,date '2026-12-15',now()),
  ('hapoel-tel-aviv:105','hapoel-tel-aviv',2,105,7,'pl_005edac39a','p_c324982118','Yaakov Ekhoiz',false,false,date '2026-12-15',now()),
  ('hapoel-tel-aviv:108','hapoel-tel-aviv',2,108,7,'pl_35b4912c11','p_75ef40e9c5','Maurice Jano',false,false,date '2026-12-15',now()),
  ('hapoel-tel-aviv:121','hapoel-tel-aviv',2,121,7,'pl_0248ffd258','p_7664d34669','Shimon Gershon',false,false,date '2026-12-15',now()),
  ('hapoel-tel-aviv:125','hapoel-tel-aviv',2,125,7,'pl_63919f4d1e','p_f76834937e','Pini Balili',false,false,date '2026-12-15',now()),
  ('maccabi-haifa:37','maccabi-haifa',2,37,7,'pl_bd6c1fbb63','maccabi-haifa:p-u-d4e371346028b823','Taleb Tawatha',false,false,date '2026-12-15',now()),
  ('maccabi-haifa:40','maccabi-haifa',2,40,7,'pl_f8c19fb057','maccabi-haifa:p-u-42de79a94d939a41','Sun Menachem',false,false,date '2026-12-15',now()),
  ('maccabi-haifa:43','maccabi-haifa',2,43,7,'pl_e377196f14','maccabi-haifa:p-u-8aaffcdc3ebdb169','Rami Gershon',false,false,date '2026-12-15',now()),
  ('maccabi-haifa:53','maccabi-haifa',2,53,7,'pl_2033ae9bb3','maccabi-haifa:p-u-9c73e1b13968c67b','Daniel Sundgren',false,false,date '2026-12-15',now()),
  ('maccabi-haifa:55','maccabi-haifa',2,55,7,'pl_cfd1f8203d','maccabi-haifa:p-u-e041edbc62b64fad','Pierre Cornud',false,false,date '2026-12-15',now()),
  ('maccabi-haifa:66','maccabi-haifa',2,66,7,'pl_71ee741a11','maccabi-haifa:p-u-46b0c40846071f2d','Guy Melamed',false,false,date '2026-12-15',now()),
  ('olympiacos:48','olympiacos',2,48,7,'pl_101d8bd857','olympiacos:r26-karataidis','Kyriakos Karataidis',false,false,date '2026-12-15',now()),
  ('olympiacos:63','olympiacos',2,63,7,'pl_842b06a79e','olympiacos:wv-d5dda284f4','Georgios Anatolakis',false,false,date '2026-12-15',now()),
  ('olympiacos:186','olympiacos',2,186,7,'pl_09e8ab9fc7','olympiacos:wv-ae98a06f9e','Andreas Bouchalakis',false,false,date '2026-12-15',now()),
  ('olympiacos:228','olympiacos',2,228,7,'pl_0b48c9febc','olympiacos:wv-8b06c402e7','Panagiotis Retsos',false,false,date '2026-12-15',now()),
  ('olympiacos:251','olympiacos',2,251,7,'pl_121e04ed33','olympiacos:r26-tzolakis','Konstantinos Tzolakis',false,false,date '2026-12-15',now()),
  ('olympiacos:307','olympiacos',2,307,7,'pl_f4e0cacfb8','olympiacos:wv-017959cdf1','Santiago Hezze',false,false,date '2026-12-15',now()),
  ('panathinaikos:38','panathinaikos',2,38,7,'pl_1d8742737d','panathinaikos:wv-22dff88662','Anthimos Kapsis',false,false,date '2026-12-15',now()),
  ('panathinaikos:42','panathinaikos',2,42,7,'pl_19b679ad8e','panathinaikos:dimitris-saravakos','Dimitris Saravakos',false,false,date '2026-12-15',now()),
  ('panathinaikos:187','panathinaikos',2,187,7,'pl_3bbb813451','panathinaikos:giorgos-kyriakopoulos','Giorgos Kyriakopoulos',false,false,date '2026-12-15',now()),
  ('panathinaikos:209','panathinaikos',2,209,7,'pl_1089deadb2','panathinaikos:loukas-vyntra','Loukas Vyntra',false,false,date '2026-12-15',now()),
  ('panathinaikos:236','panathinaikos',2,236,7,'pl_36220f4ff9','panathinaikos:rene-henriksen','René Henriksen',false,false,date '2026-12-15',now()),
  ('panathinaikos:256','panathinaikos',2,256,7,'pl_018054bbb8','panathinaikos:takis-fyssas','Takis Fyssas',false,false,date '2026-12-15',now()),
  ('raja-casablanca:38','raja-casablanca',2,38,7,'pl_ed20e84ad4','raja-casablanca:p-mg-21abffde6999','Mustapha El Haddaoui',false,false,date '2026-12-15',now()),
  ('raja-casablanca:40','raja-casablanca',2,40,7,'pl_c853dbf7c2','raja-casablanca:p-mg-241128ab563e','Salaheddine Bassir',false,false,date '2026-12-15',now()),
  ('raja-casablanca:70','raja-casablanca',2,70,7,'pl_fa0625643c','raja-casablanca:p-mg-0b88331d28d1','Aymen Barkok',false,false,date '2026-12-15',now()),
  ('raja-casablanca:73','raja-casablanca',2,73,7,'pl_01aab405c7','raja-casablanca:p-mg-37a184e32e4f','Hicham Aboucherouane',false,false,date '2026-12-15',now()),
  ('raja-casablanca:74','raja-casablanca',2,74,7,'pl_890f2b68e1','raja-casablanca:p-mg-940af6a2b4eb','Mohamed Armoumen',false,false,date '2026-12-15',now()),
  ('raja-casablanca:75','raja-casablanca',2,75,7,'pl_4edcca2a22','raja-casablanca:p-mg-4f759431b4c4','Youssef Rossi',false,false,date '2026-12-15',now()),
  ('st-pauli:42','st-pauli',2,42,7,'pl_6e1ba70079','dfb-44363','Franz Gerber',false,false,date '2026-12-15',now()),
  ('st-pauli:49','st-pauli',2,49,7,'pl_94692f17d3','st-pauli:wv-80a0c4e497','Joachim Philipkowski',false,false,date '2026-12-15',now()),
  ('st-pauli:76','st-pauli',2,76,7,'pl_1a8b643cc8','st-pauli:p-dh-c895e38bafb2','Zlatan Bajramović',false,false,date '2026-12-15',now()),
  ('st-pauli:77','st-pauli',2,77,7,'pl_457e37df5d','st-pauli:wv-835824ea0d','Andreas Mayer',false,false,date '2026-12-15',now()),
  ('st-pauli:85','st-pauli',2,85,7,'pl_8b3c4a70a1','st-pauli:p-dh-5e36764d590f','Michél Mazingu Dinzey',false,false,date '2026-12-15',now()),
  ('st-pauli:184','st-pauli',2,184,7,'pl_16b84574fd','st-pauli:wv-0ba4a00886','Dietmar Demuth',false,false,date '2026-12-15',now()),
  ('wydad-casablanca:38','wydad-casablanca',2,38,7,'pl_b9c3a62b15','wydad-casablanca:p-mg-11ff4956797f','Noureddine Naybet',false,false,date '2026-12-15',now()),
  ('wydad-casablanca:39','wydad-casablanca',2,39,7,'pl_2b1e219d22','wydad-casablanca:p-mg-d3d3d2ff31b7','Youssef Fertout',false,false,date '2026-12-15',now()),
  ('wydad-casablanca:40','wydad-casablanca',2,40,7,'pl_60105f00e2','wydad-casablanca:p-mg-7b247f36430c','Abdelmajid Bouyboud',false,false,date '2026-12-15',now()),
  ('wydad-casablanca:44','wydad-casablanca',2,44,7,'pl_627d7ed852','wydad-casablanca:p-mg-5a2c84a064bc','Issam El Adoua',false,false,date '2026-12-15',now()),
  ('wydad-casablanca:55','wydad-casablanca',2,55,7,'pl_1c76c41a1a','wydad-casablanca:p-mg-b1c7f391a5df','Yahia Attiyat Allah',false,false,date '2026-12-15',now()),
  ('wydad-casablanca:58','wydad-casablanca',2,58,7,'pl_c2900d7549','wydad-casablanca:p-mg-66b75eea462c','Hakim Ziyech',false,false,date '2026-12-15',now()),
  ('zrinjski-mostar:38','zrinjski-mostar',2,38,7,'pl_6faf559b3a','zrinjski-mostar:r26-sulejman-smajic','Sulejman Smajić',false,false,date '2026-12-15',now()),
  ('zrinjski-mostar:51','zrinjski-mostar',2,51,7,'pl_a5966fbb15','zrinjski-mostar:mario-ticinovic','Mario Tičinović',false,false,date '2026-12-15',now()),
  ('zrinjski-mostar:57','zrinjski-mostar',2,57,7,'pl_1ac0083e90','zrinjski-mostar:marko-maric','Marko Marić',false,false,date '2026-12-15',now()),
  ('zrinjski-mostar:63','zrinjski-mostar',2,63,7,'pl_2b49855a06','zrinjski-mostar:r26-ivan-jukic','Ivan Jukić',false,false,date '2026-12-15',now()),
  ('zrinjski-mostar:66','zrinjski-mostar',2,66,7,'pl_3225113c55','zrinjski-mostar:mateo-susic','Mateo Sušić',false,false,date '2026-12-15',now()),
  ('zrinjski-mostar:70','zrinjski-mostar',2,70,7,'pl_ede88de10b','zrinjski-mostar:toni-sunjic','Toni Šunjić',false,false,date '2026-12-15',now())
on conflict (id) do update set page = excluded.page, person_id = excluded.person_id, record_id = excluded.record_id, name = excluded.name,
  opens = excluded.opens, active = (excluded.opens <= public.worker_album_today()), updated_at = now();

-- the page opens: every waiting row whose day has come
create or replace function public.worker_album_pages_open()
 returns int language plpgsql security definer set search_path to 'public' as $function$
declare v_n int;
begin
  update public.worker_album_sticker set active = true, updated_at = now()
   where not active and not ace and opens is not null and opens <= public.worker_album_today();
  get diagnostics v_n = row_count;
  return v_n;
end $function$;
revoke all on function public.worker_album_pages_open() from public, anon, authenticated;
grant execute on function public.worker_album_pages_open() to service_role;

-- a minute after midnight in Athens (22:01 UTC in winter, 21:01 in summer: both run, the second finds nothing to do)
do $do$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $x$select cron.unschedule(jobid) from cron.job where jobname = 'marketing:album-pages-open'$x$;
    execute $x$select cron.schedule('marketing:album-pages-open', '1 21,22 * * *', 'select public.worker_album_pages_open()')$x$;
  end if;
end $do$;

-- a whole club is every active sticker of the club, whichever edition: page 7 counts toward the club's ace
do $do$
declare v_def text;
begin
  select pg_get_functiondef('public.worker_album_stick(text)'::regprocedure) into v_def;
  if position('s.club = v_s.club and s.active and not s.ace and s.edition = v_s.edition' in v_def) > 0 then
    execute replace(v_def, 's.club = v_s.club and s.active and not s.ace and s.edition = v_s.edition', 's.club = v_s.club and s.active and not s.ace');
  end if;
end $do$;
