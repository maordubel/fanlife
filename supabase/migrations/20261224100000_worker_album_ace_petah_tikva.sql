-- THE ALBUM: an ace always wears a real face (docs/rules/album-aces-awards.md). Every picture found under Rafi Cohen's name shows
-- another man of the same name, so Hapoel Petah Tikva's first ace becomes Najwan Ghrayib (HPT-14), whose own photograph the club has.
-- Same id, same slot: a collector who won the ace keeps it. Runs twice without harm.
update public.worker_album_sticker
   set person_id = 'pl_26a1365e3d', record_id = 'hapoel-petah-tikva:wv-e89760c09f', name = 'Najwan Ghrayib', updated_at = now()
 where id = 'hapoel-petah-tikva:901' and ace and person_id = 'pl_b4008496c2';
