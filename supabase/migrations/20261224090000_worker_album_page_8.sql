-- THE ALBUM's page 8 and the LIFE season page (docs/rules/album-in-the-hand.md).
--
-- 1. Page 8 is edition 3: six more men a club from the stickers already pressed for every squad (content/manual/album-page-8.json),
--    each on the number printed on him. The rows wait with active = false; marketing:album-pages-open switches them on at
--    midnight Athens time on 15.01.2027, exactly as page 7 opened. Nothing a fan holds is touched.
-- 2. A season's page completed in LIFE is worth one envelope of that club, once a week. The site asks only after reading the
--    fan's own cloud save; the ledger (user, reason, ref) pays a page once.

insert into public.worker_album_sticker (id, club, edition, slot, page, person_id, record_id, name, active, ace, opens, updated_at) values
  ('aek-athens:100','aek-athens',3,100,8,'pl_d87f40660a','aek-athens:p-dh-408fc78cfecd','Ismael Blanco',false,false,date '2027-01-15',now()),
  ('aek-athens:189','aek-athens',3,189,8,'pl_95fc1b2696','aek-athens:p-dh-154f86c63b79','Marko Livaja',false,false,date '2027-01-15',now()),
  ('aek-athens:224','aek-athens',3,224,8,'pl_24e927777a','aek-athens:p-dh-6757046f3f4a','Orbelin Pineda',false,false,date '2027-01-15',now()),
  ('aek-athens:228','aek-athens',3,228,8,'pl_158e23928b','aek-athens:p-dh-db8f33e80355','Aboubakary Koita',false,false,date '2027-01-15',now()),
  ('aek-athens:229','aek-athens',3,229,8,'pl_e88645d911','aek-athens:p-dh-444ba7eec1b7','Alberto Brignoli',false,false,date '2027-01-15',now()),
  ('aek-athens:238','aek-athens',3,238,8,'pl_536a220c29','aek-athens:p-dh-fa2ff6f11aeb','Luka Jovic',false,false,date '2027-01-15',now()),
  ('al-ahly:50','al-ahly',3,50,8,'pl_5860a469af','al-ahly:p-mg-9a327ed9781d','Hassan Mostafa',false,false,date '2027-01-15',now()),
  ('al-ahly:52','al-ahly',3,52,8,'pl_99e3676443','al-ahly:p-mg-a5cff63c591f','Sherif Ekramy',false,false,date '2027-01-15',now()),
  ('al-ahly:57','al-ahly',3,57,8,'pl_76d2b45084','al-ahly:p-mg-57073af01c84','Mohamed El-Shenawy',false,false,date '2027-01-15',now()),
  ('al-ahly:65','al-ahly',3,65,8,'pl_2f3e0e05a9','al-ahly:p-mg-0da9f3455a7b','Ramadan Sobhi',false,false,date '2027-01-15',now()),
  ('al-ahly:69','al-ahly',3,69,8,'pl_52f0f3a713','al-ahly:p-mg-cc71c8356f4f','Walid Azaro',false,false,date '2027-01-15',now()),
  ('al-ahly:71','al-ahly',3,71,8,'pl_289189feb2','al-ahly:p-mg-9c339b4c2cfc','Achraf Dari',false,false,date '2027-01-15',now()),
  ('celtic:125','celtic',3,125,8,'pl_80de4e5a49','celtic:wv-85cc2a5c4a','Stiliyan Petrov',false,false,date '2027-01-15',now()),
  ('celtic:132','celtic',3,132,8,'pl_ed12cb4532','celtic:p-dh-b1288de63a0f','Bobo Balde',false,false,date '2027-01-15',now()),
  ('celtic:189','celtic',3,189,8,'pl_969bbd1e8a','celtic:wv-45ef5b8914','Emilio Izaguirre',false,false,date '2027-01-15',now()),
  ('celtic:212','celtic',3,212,8,'pl_b0ddebb941','celtic:p-dh-aee10d0f265f','Craig Sinclair Gordon',false,false,date '2027-01-15',now()),
  ('celtic:220','celtic',3,220,8,'pl_faf404cbfa','celtic:p-dh-39606aaa622b','Ryan Christie',false,false,date '2027-01-15',now()),
  ('celtic:260','celtic',3,260,8,'pl_bc2e625791','celtic:wv-c216c51539','Daizen Maeda',false,false,date '2027-01-15',now()),
  ('hapoel-petah-tikva:45','hapoel-petah-tikva',3,45,8,'pl_f84cff49db','hapoel-petah-tikva:wv-9c6e0584d8','Omri Kende',false,false,date '2027-01-15',now()),
  ('hapoel-petah-tikva:57','hapoel-petah-tikva',3,57,8,'pl_0cd82bd883','hapoel-petah-tikva:wv-ef32a298a5','Liroy Zhairi',false,false,date '2027-01-15',now()),
  ('hapoel-petah-tikva:61','hapoel-petah-tikva',3,61,8,'pl_0040f37cf3','hapoel-petah-tikva:wv-7d32bc3b8f','Florin Achim',false,false,date '2027-01-15',now()),
  ('hapoel-petah-tikva:66','hapoel-petah-tikva',3,66,8,'pl_2a1675dc38','hapoel-petah-tikva:wv-754fd774ac','Itay Shechter',false,false,date '2027-01-15',now()),
  ('hapoel-petah-tikva:76','hapoel-petah-tikva',3,76,8,'pl_32863d796b','hapoel-petah-tikva:wv-55db99408c','André Teixeira',false,false,date '2027-01-15',now()),
  ('hapoel-petah-tikva:79','hapoel-petah-tikva',3,79,8,'pl_087b46754b','hapoel-petah-tikva:wv-91ddaa1a72','Richard Boateng',false,false,date '2027-01-15',now()),
  ('hapoel-tel-aviv:42','hapoel-tel-aviv',3,42,8,'pl_ceb01c8750','p_3efab145df','Shay Abutbul',false,false,date '2027-01-15',now()),
  ('hapoel-tel-aviv:46','hapoel-tel-aviv',3,46,8,'pl_de02f2a93e','p_4ede2d4c2f','Gil Vermouth',false,false,date '2027-01-15',now()),
  ('hapoel-tel-aviv:106','hapoel-tel-aviv',3,106,8,'pl_08e19d686e','p_6dbf159c8d','Shabtai Yahbas',false,false,date '2027-01-15',now()),
  ('hapoel-tel-aviv:113','hapoel-tel-aviv',3,113,8,'pl_3df2acd0aa','p_3fc7f6fcf1','Avi Azoulay',false,false,date '2027-01-15',now()),
  ('hapoel-tel-aviv:115','hapoel-tel-aviv',3,115,8,'pl_9d066b27d0','p_7c9ce04140','Eyal Ben Ami',false,false,date '2027-01-15',now()),
  ('hapoel-tel-aviv:132','hapoel-tel-aviv',3,132,8,'pl_481a21ae7b','p_3c34db1727','Ygal Antebi',false,false,date '2027-01-15',now()),
  ('maccabi-haifa:44','maccabi-haifa',3,44,8,'pl_e355923710','maccabi-haifa:p-u-981499ff40628ce7','Yarden Shua',false,false,date '2027-01-15',now()),
  ('maccabi-haifa:48','maccabi-haifa',3,48,8,'pl_f8dc060c01','maccabi-haifa:p-u-9cc32b7f09c60fd1','Mahmoud Jaber',false,false,date '2027-01-15',now()),
  ('maccabi-haifa:50','maccabi-haifa',3,50,8,'pl_8d0a0f0a34','maccabi-haifa:p-u-0fb44bdbfb886b94','Ori Dahan',false,false,date '2027-01-15',now()),
  ('maccabi-haifa:56','maccabi-haifa',3,56,8,'pl_d181654feb','maccabi-haifa:p-u-4e3c179630073984','Anan Khalaili',false,false,date '2027-01-15',now()),
  ('maccabi-haifa:58','maccabi-haifa',3,58,8,'pl_9b8f351997','maccabi-haifa:p-u-d3a3edb197bb0ee9','Goni Naor',false,false,date '2027-01-15',now()),
  ('maccabi-haifa:60','maccabi-haifa',3,60,8,'pl_1606dca96a','maccabi-haifa:p-u-87d2cb77631cbeb5','Itamar Nitzan',false,false,date '2027-01-15',now()),
  ('olympiacos:52','olympiacos',3,52,8,'pl_6b8ec01e92','olympiacos:wv-7df4864972','Georgios Amanatidis',false,false,date '2027-01-15',now()),
  ('olympiacos:75','olympiacos',3,75,8,'pl_2a6ff81d8b','olympiacos:wv-2357f83676','Christos Patsatzoglou',false,false,date '2027-01-15',now()),
  ('olympiacos:149','olympiacos',3,149,8,'pl_406c310a7e','olympiacos:wv-3f1e9bc247','Giannis Maniatis',false,false,date '2027-01-15',now()),
  ('olympiacos:170','olympiacos',3,170,8,'pl_703c680f01','olympiacos:wv-e72224e81c','Javier Saviola',false,false,date '2027-01-15',now()),
  ('olympiacos:298','olympiacos',3,298,8,'pl_ddd4e9fa31','olympiacos:wv-d7f5e2e892','Christos Mouzakitis',false,false,date '2027-01-15',now()),
  ('olympiacos:306','olympiacos',3,306,8,'pl_1ded0d27b7','olympiacos:wv-b8622af405','Rodinei',false,false,date '2027-01-15',now()),
  ('panathinaikos:41','panathinaikos',3,41,8,'pl_97de943a1f','panathinaikos:wv-bd4461243e','Velimir Zajec',false,false,date '2027-01-15',now()),
  ('panathinaikos:56','panathinaikos',3,56,8,'pl_d4a1c62658','panathinaikos:michalis-konstantinou','Michalis Konstantinou',false,false,date '2027-01-15',now()),
  ('panathinaikos:61','panathinaikos',3,61,8,'pl_b9242ca8b4','panathinaikos:wv-ef3cd74d43','Alexandros Tziolis',false,false,date '2027-01-15',now()),
  ('panathinaikos:73','panathinaikos',3,73,8,'pl_dcdedac222','panathinaikos:gilberto-silva','Gilberto Silva',false,false,date '2027-01-15',now()),
  ('panathinaikos:75','panathinaikos',3,75,8,'pl_c116e6ecf8','panathinaikos:djibril-cisse','Djibril Cisse',false,false,date '2027-01-15',now()),
  ('panathinaikos:142','panathinaikos',3,142,8,'pl_90470ce9cc','panathinaikos:wv-852dcf28a9','Anass Zaroury',false,false,date '2027-01-15',now()),
  ('raja-casablanca:42','raja-casablanca',3,42,8,'pl_80005d09a2','raja-casablanca:p-mg-537c1a16d330','Abdelilah Fahmi',false,false,date '2027-01-15',now()),
  ('raja-casablanca:48','raja-casablanca',3,48,8,'pl_bcf09a1bd0','raja-casablanca:p-mg-e75988d531bb','Soufiane Alloudi',false,false,date '2027-01-15',now()),
  ('raja-casablanca:52','raja-casablanca',3,52,8,'pl_4d11259abc','raja-casablanca:p-mg-2e5fdb4cda0c','Khalid Fouhami',false,false,date '2027-01-15',now()),
  ('raja-casablanca:63','raja-casablanca',3,63,8,'pl_0c3da6be85','raja-casablanca:p-mg-0fdf057d425c','Jamal Harkass',false,false,date '2027-01-15',now()),
  ('raja-casablanca:66','raja-casablanca',3,66,8,'pl_024c27e9d9','raja-casablanca:p-mg-3a78a718b5e8','Roger Aholou',false,false,date '2027-01-15',now()),
  ('raja-casablanca:69','raja-casablanca',3,69,8,'pl_2d8bb7a20a','raja-casablanca:p-mg-2dbad8459427','Víctor Ábrego',false,false,date '2027-01-15',now()),
  ('st-pauli:52','st-pauli',3,52,8,'pl_e332713004','st-pauli:p-dh-9137da24cc0f','Michael Dahms',false,false,date '2027-01-15',now()),
  ('st-pauli:68','st-pauli',3,68,8,'pl_bd9e1ee882','st-pauli:wv-2db6f883e8','Dirk Dammann',false,false,date '2027-01-15',now()),
  ('st-pauli:122','st-pauli',3,122,8,'pl_8592846b27','st-pauli:wv-0e86154ecc','Fabio Morena',false,false,date '2027-01-15',now()),
  ('st-pauli:128','st-pauli',3,128,8,'pl_2fdf8f4cb7','st-pauli:p-dh-65a51462f7b8','Charles Takyi',false,false,date '2027-01-15',now()),
  ('st-pauli:173','st-pauli',3,173,8,'pl_9146f088c5','st-pauli:p-dh-302215fd092a','Connor Metcalfe',false,false,date '2027-01-15',now()),
  ('st-pauli:175','st-pauli',3,175,8,'pl_ff9cd35061','st-pauli:p-dh-f7b404c01c3e','Danel Sinani',false,false,date '2027-01-15',now()),
  ('wydad-casablanca:42','wydad-casablanca',3,42,8,'pl_a7e5650062','wydad-casablanca:p-mg-096b25b68141','Abdelilah Saber',false,false,date '2027-01-15',now()),
  ('wydad-casablanca:47','wydad-casablanca',3,47,8,'pl_eceef526e6','wydad-casablanca:p-mg-662b00e8ebf4','Mohamed Armoumen',false,false,date '2027-01-15',now()),
  ('wydad-casablanca:48','wydad-casablanca',3,48,8,'pl_2be66d6dcd','wydad-casablanca:p-mg-418083f3b2fe','Yassine Bounou',false,false,date '2027-01-15',now()),
  ('wydad-casablanca:51','wydad-casablanca',3,51,8,'pl_46fb55b049','wydad-casablanca:p-mg-26b8d1599f0e','Jamel Aït Ben Idir',false,false,date '2027-01-15',now()),
  ('wydad-casablanca:52','wydad-casablanca',3,52,8,'pl_ea169a8d4d','wydad-casablanca:p-mg-70f5b94f0464','Achraf Bencharki',false,false,date '2027-01-15',now()),
  ('wydad-casablanca:53','wydad-casablanca',3,53,8,'pl_e902bff09c','wydad-casablanca:p-mg-6c580793cf00','Achraf Dari',false,false,date '2027-01-15',now()),
  ('zrinjski-mostar:39','zrinjski-mostar',3,39,8,'pl_12d15a4505','zrinjski-mostar:r26-luka-modric','Luka Modrić',false,false,date '2027-01-15',now()),
  ('zrinjski-mostar:44','zrinjski-mostar',3,44,8,'pl_99bad3bdf3','zrinjski-mostar:wv-bf36d5bb75','Mario Barić',false,false,date '2027-01-15',now()),
  ('zrinjski-mostar:46','zrinjski-mostar',3,46,8,'pl_4d1f552d42','zrinjski-mostar:wv-7c84a030e7','Saša Kajkut',false,false,date '2027-01-15',now()),
  ('zrinjski-mostar:50','zrinjski-mostar',3,50,8,'pl_8e194a82fa','zrinjski-mostar:wv-5b553737e6','Luis Ibáñez',false,false,date '2027-01-15',now()),
  ('zrinjski-mostar:56','zrinjski-mostar',3,56,8,'pl_4868d1ed7c','zrinjski-mostar:wv-d5ebe9a0dd','Anton Maglica',false,false,date '2027-01-15',now()),
  ('zrinjski-mostar:58','zrinjski-mostar',3,58,8,'pl_aed5585725','zrinjski-mostar:wv-562f3496ad','Frano Mlinar',false,false,date '2027-01-15',now())

on conflict (id) do update set page = excluded.page, person_id = excluded.person_id, record_id = excluded.record_id, name = excluded.name,
  opens = excluded.opens, active = (excluded.opens <= public.worker_album_today()), updated_at = now();

create or replace function public.worker_album_award_rule(p_reason text)
 returns table(prize text, win text, cap integer)
 language sql
 immutable
 set search_path to 'public'
as $function$
  select r.prize, r.win, r.cap from (values
    ('page_complete',   'club',     'ever',  1000),
    ('club_complete',   'ace',      'ever',  100),
    ('manager_title',   'ace',      'week',  2),
    ('trivia_perfect',  'envelope', 'day',   1),
    ('rumble_streak5',  'club',     'week',  1),
    ('market_listing',  'envelope', 'month', 3),
    ('life_page',       'club',     'week',  1)
  ) r(reason, prize, win, cap) where r.reason = p_reason
$function$;
