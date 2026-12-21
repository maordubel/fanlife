"""Calls to action, as campaigns that rotate (owner, 21.12.2026: "add all kinds of campaigns — a call to enter the
site, a call to follow, a call to share with friends").

Every film carries three CTAs placed by the story, never stacked: a mid-film one at a natural pause (`mid`), the end
line (`end`, spoken) and the description block (`desc`). Each kind has several wordings; the picker takes a kind and a
wording the last films did not use (ledger.json 'cta'), so the channel never sounds like a loop. Every wording is about
the viewer and the club, never "smash that like button", never an invented giveaway.
"""
import json, os, random

SITE = 'https://fanlife.dubelteam.com'
CAMPAIGNS = {
 'share': {
   'end': ["Send this to the one person who still argues about {thing}.",
           "Somebody you know was there, or wishes they were. Send it to them.",
           "Share it with the {club} supporter who taught you the name {hero}."],
   'overlay': dict(kind='share', kicker='SEND IT TO', title='THE MATE WHO STILL TALKS ABOUT {thing_up}', text='Share · it takes one tap'),
   'desc': "📤 Know someone who still talks about {thing}? Send them this."},
 'site': {
   'end': ["Every final, every kit, every legend of {club} is waiting on FanLife. The link is in the description.",
           "The whole {club} archive, match by match, is on fanlife dot dubelteam dot com.",
           "Play the {club} gates on FanLife, and see how much of this night you remember."],
   'overlay': dict(kind='link', kicker='FANLIFE.DUBELTEAM.COM', title='{club_up} ARCHIVE', text='Every final · every kit · every legend.'),
   'desc': "▶ The {club} archive — matches, kits, legends, games: {site}/?utm_source=youtube&utm_campaign={slug}"},
 'follow': {
   'end': ["Subscribe to Football Stories. One night every week that a club never forgets.",
           "Follow Football Stories. Next week, another city, another night.",
           "If this night was yours, subscribe. We tell one a week."],
   'overlay': dict(kind='sub', text='FanLife · Football Stories · a new night every week'),
   'desc': "🔔 Subscribe to FanLife: Football Stories — the nights a club never forgets."},
 'comment': {
   'end': ["Tell us in the comments: {question}",
           "One line in the comments: {question}"],
   'overlay': None,
   'desc': "💬 {question} 👇"},
}


def plan(slug, ctx, seed=None):
    """Return {'mid': overlay dict, 'end': [lines], 'desc': [lines], 'kinds': [...]} for a film.
    ctx: club, thing (what people still argue about), hero, question."""
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ledger.json')
    led = json.load(open(p))['films'] if os.path.exists(p) else []
    last = [f.get('cta', {}) for f in led[-3:]]
    rnd = random.Random(seed or slug)
    c = dict(ctx); c.setdefault('site', SITE); c['slug'] = slug
    c['club_up'] = c.get('club', '').upper(); c['thing_up'] = c.get('thing', '').upper()
    mid_kind = next((k for k in ('share', 'site', 'follow') if all(l.get('mid') != k for l in last[-1:])), 'share')
    end_kind = rnd.choice([k for k in ('share', 'site', 'follow') if k != mid_kind])
    used = {l.get('end_line') for l in last}
    end_opts = [w for w in CAMPAIGNS[end_kind]['end'] if w not in used] or CAMPAIGNS[end_kind]['end']
    end_w = rnd.choice(end_opts)
    ov = dict(CAMPAIGNS[mid_kind]['overlay']); ov = {k: (v.format(**c) if isinstance(v, str) else v) for k, v in ov.items()}
    lines = [end_w.format(**c)]
    if c.get('question'):
        lines.append(rnd.choice(CAMPAIGNS['comment']['end']).format(**c))
    desc = [CAMPAIGNS[k]['desc'].format(**c) for k in ('comment', 'site', 'share', 'follow') if k != 'comment' or c.get('question')]
    return dict(mid=ov, mid_kind=mid_kind, end=lines, end_kind=end_kind, end_line=end_w, desc=desc)
