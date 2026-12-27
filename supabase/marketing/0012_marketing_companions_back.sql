-- DUBID and OFFSIDES are back in the plan (owner, 27.12.2026: "bring the posts back"), after the freeze of 16.11.2026.
-- One live slot a day each, Athens time: 13:30 DUBID (a round that opened and was not announced yet) and 15:00 OFFSIDES
-- (today's matches with an open arena). Both are composed at send time from live data and stay quiet when there is
-- nothing to say. Feed and story. To the end of the season. Running it twice adds nothing.
insert into marketing.posts (day, send_at, format, kind, main, status)
select 0, ((d::date + s.t) at time zone 'Europe/Athens'), 'post', s.kind,
       jsonb_build_object('app', s.kind, 'label', s.label, 'hook', '(' || s.kind || ': composed at send time)', 'body', '', 'visual', 'live ' || s.kind,
         'kit', jsonb_build_object('t', 'L-CARD', 'to', '["feed","story"]'::jsonb, 'data', jsonb_build_object('hook', s.kind))), 'pending'
  from generate_series(date '2026-12-28', date '2027-05-31', interval '1 day') d
 cross join (values ('dubid', time '13:30', 'DUBID round'), ('offsides', time '15:00', 'OFFSIDES today')) s(kind, t, label)
 where not exists (select 1 from marketing.posts p where p.kind = s.kind and p.status <> 'skipped'
                     and (p.send_at at time zone 'Europe/Athens')::date = d::date)
   and ((d::date + s.t) at time zone 'Europe/Athens') > now()
on conflict (send_at) do nothing;
