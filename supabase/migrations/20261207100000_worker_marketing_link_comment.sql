-- Plan v6 (7.12.2026): a post can carry its link in the first comment instead of the caption.
-- main.link = 'comment' → the caption ends with "Link in the first comment" and the first comment opens with the link.
-- Why: on Facebook and Instagram a link inside a Reel caption is not clickable and caption links cut reach; the
-- first comment is clickable on Facebook. Everything else in marketing.render is unchanged from the live function.
CREATE OR REPLACE FUNCTION marketing.render(p_id bigint)
 RETURNS TABLE(msg text, fixture_id text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  p marketing.posts; m jsonb; it jsonb; fmt text; fx record; local_day date;
  day_start timestamptz; url text; body text; hook text; caption text; used text[]; total int; ko text; slug text;
  in_comment boolean; cmt text;
begin
  select * into p from marketing.posts where id = p_id;
  select value into m from marketing.settings where key = 'meta';
  select max(x.day) into total from marketing.posts x;
  local_day := (p.send_at at time zone 'Europe/Athens')::date;
  day_start := local_day::timestamp at time zone 'Europe/Athens';
  select coalesce(array_agg(x.fixture_id), '{}') into used from marketing.posts x
   where x.fixture_id is not null and x.send_at >= day_start and x.send_at < p.send_at;
  fmt := p.format; it := p.main;
  select * into fx from marketing.pick_fixture('infinity'::timestamptz, 'infinity'::timestamptz);

  if p.kind = 'pre' then
    select * into fx from marketing.pick_fixture(p.send_at - interval '10 minutes', day_start + interval '24 hours', used);
  elsif p.kind = 'live' then
    select * into fx from marketing.pick_fixture(p.send_at - interval '45 minutes', p.send_at + interval '75 minutes', used);
  elsif p.kind = 'night' then
    select * into fx from marketing.pick_fixture(day_start, day_start + interval '24 hours') pf where pf.is_derby;
  end if;

  if p.kind in ('pre','live') then
    if fx.fixture_id is not null then it := p.variants -> fx.cat;
    else it := p.fallback; fmt := coalesce(p.fallback_format, p.format); end if;
  elsif p.kind = 'night' and fx.fixture_id is not null then
    it := p.fallback;
  end if;

  url := coalesce(it->>'url', m->'urls'->>(it->>'app'), m->'urls'->>'fanlife');
  if it->>'app' = 'fanlife' and fx.fixture_id is not null and fx.cat = 'club' then
    slug := coalesce(m->'clubs'->>fx.home, m->'clubs'->>fx.away);
    if slug is not null then url := url || '/clubs/' || slug; end if;
  end if;

  hook := it->>'hook'; body := it->>'body';
  if fx.fixture_id is not null then
    ko := to_char(fx.kickoff at time zone 'Europe/Athens', 'HH24:MI');
    hook := replace(replace(replace(replace(hook, '{home}', fx.home), '{away}', fx.away), '{league}', coalesce(fx.league,'')), '{kickoff}', ko);
    body := replace(replace(replace(replace(body, '{home}', fx.home), '{away}', fx.away), '{league}', coalesce(fx.league,'')), '{kickoff}', ko);
  end if;

  in_comment := coalesce(it->>'link', '') = 'comment';
  caption := left(hook || E'\n\n' || body
             || case when in_comment then E'\n\n🔗 Link in the first comment 👇' else E'\n\n👉 ' || url end || E'\n\n'
             || coalesce(it->>'tags', m->'tags'->>(it->>'app'), '#FANLIFE'), 2200);
  cmt := case when in_comment then '▶ ' || url || coalesce(E'\n\n' || nullif(it->>'comment', ''), '') else coalesce(it->>'comment', '') end;
  msg := '📅 <b>' || to_char(p.send_at at time zone 'Europe/Athens', 'Dy DD.MM · HH24:MI') || '</b>'
      || case when it->>'label' is not null then ' · ' || marketing.esc(it->>'label') else '' end
      || E'\n📌 ' || marketing.esc(m->'format_he'->>fmt) || ' · <b>' || marketing.esc(m->'names'->>(it->>'app')) || '</b> · '
      || marketing.esc(m->'platform'->>fmt)
      || case when fx.fixture_id is not null then E'\n⚽ Real match: ' || marketing.esc(fx.home || ' – ' || fx.away)
              || ' · ' || to_char(fx.kickoff at time zone 'Europe/Athens', 'DD.MM HH24:MI') else '' end
      || case when it->>'how' is not null then E'\n🎬 ' || marketing.esc(it->>'how') else '' end
      || E'\n\n👇 <b>Caption</b> — tap the box to copy\n<pre>' || marketing.esc(caption) || '</pre>'
      || case when cmt <> '' then E'\n💬 <b>' || marketing.esc(coalesce(it->>'comment_label', 'First comment'))
              || '</b> — tap to copy\n<pre>' || marketing.esc(left(cmt, 900)) || '</pre>' else '' end;
  fixture_id := fx.fixture_id;
  return next;
end $function$;
