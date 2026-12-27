/**
 * LIFE · WHO ASKS — the generator of `lib/life/hood/story/givers-map.ts` (owner, 19.12.2026, ledger question 10;
 * rule life-story-variety).
 *
 *   node --import tsx scripts/life/story/givers.ts          writes the map and prints the spread
 *
 * For every mission of the written life it chooses the person it belongs to: somebody who is THERE at the mission's age
 * (`giverHere`: the cast book's years, the street's four all life), whose world matches what the mission is about (its
 * words, its place, the games its ways play), the screenplay's own person kept where the screenplay names one, and the
 * load spread so no one person carries the life (the top four under 40% of every mission). Kept as written: the spine's
 * chapters, the screenplay's shared chapters (their own person), the driving lessons, and the week's standing work (their lines are written in the body's own mouth), a line that only its
 * speaker can say ("my knees", "my seat"), and the missions another branch is editing now (`HELD`). `PIN` is the hand
 * pass: a mission whose person is obvious to a reader and not to the scorer.
 * Deterministic: the same data, the same map. The test (tests/life-story-givers.test.ts) holds the map to the data.
 */
import {writeFileSync} from 'node:fs'
import {MISSIONS} from '@/lib/life/hood/story/director'
import type {Mission} from '@/lib/life/hood/story/types'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {chapterOf} from '@/lib/life/hood/story/script'
import {pathSceneOf} from '@/lib/life/hood/story/script/paths'
import {BIOS, bioMissionId} from '@/lib/life/hood/story/script/bio'
import {TRACKS, stationId, trackOfMission} from '@/lib/life/hood/story/tracks'
import {bodyWayAct as wayAct} from '@/lib/life/hood/story/way-acts'
import {isCore} from '@/lib/life/hood/story/order'
import {GIVERS, STREET_GIVERS, giverHere, giverPresence, type Domain} from '@/lib/life/hood/story/givers'

export const OUT = 'lib/life/hood/story/givers-map.ts'

/** missions another branch is changing now (claude/life-pilots-abc): their person stays as written */
const HELD: ReadonlySet<string> = new Set(['the-way-in', 'hta-how-many', 'the-same-step'])
/** the screenplay's identities that are one of the street's four by another name (THE WORKER's names) */
const IDENTITY: Readonly<Record<string, string>> = {kobi: 'dad', ofir: 'mate', shopkeeper: 'kiosk', batya: 'neighbour', pogi: 'mate'}
/** a line only its own speaker can say */
const OWN_MOUTH = /\b(my knees|my seat|my chair|my kitchen|my window|at my age|my armchair|my son|my boy|my scarf|my steps|from my chair|my card|my season card|sit where i sit|your father and i|i’m your|i am your)\b/i

/** what each world is about, read in a mission's own words */
const WORLD: Readonly<Record<Domain, RegExp>> = {
  ultras: /\bwall\b|banner|tifo|flare|chant|song|sing|drum|capo|crew|display|mosaic|choreo|curva|ultra|paint|flag|megaphone|the end\b|behind the goal|terrace|stand up|smoke|roll|letters/,
  hall: /\bhall\b|basket|hoop|court|chairs|free throw|rebound/,
  press: /paper|fanzine|zine|print|press|photo|camera|picture|record|archive|programme|letter|column|interview|journalist|report|headline|page|proof|issue|editor|caption/,
  radio: /radio|dial|battery|batteries|signal|static|commentary|frequency|aerial|phone-in|on air|broadcast/,
  music: /\bband\b|music|guitar|bass|encore|gig|soundcheck|melody|record player|tune|singer|song/,
  away: /away|\bbus\b|coach|train|trip|abroad|flight|minibus|road|station|platform|taxi|ferry|journey|border|passport|hotel|the list|seat on the|convoy/,
  tickets: /ticket|turnstile|queue|gate|season card|seat number|tout|box office|stub/,
  kiosk: /kiosk|coin|money|till|price|stall|shop|sticker|album|packet|change|counter|crisps|sweets/,
  pitch: /pitch|trial|boots|kick|penalty|goal|training|team|their own match|\bball\b|dust|left foot|winger|keeper|cones/,
  school: /school|class|teacher|exam|homework|chalk|desk|lesson|bell|playground/,
  family: /\bdad\b|father|\bmum\b|mother|child|little one|cousin|family|son\b|daughter|grandad|nephew|kids|baby|sunday/,
  home: /home|kitchen|table|cupboard|drawer|\bbox\b|armchair|window|balcony|stairs|door|flat|neighbour|pot\b/,
  civic: /vote|meeting|committee|bucket|members|leaflet|volunteer|help|community|food|collect|petition|council|charity|trust|owners|fund/,
  work: /\bjob\b|work|shift|office|business|boss|deal|sponsor|agent|contract|colleague|wage|interview|client|meeting room|overtime/,
  friends: /friend|mate\b|together|old crew|catch up|drink|café|cafe|wedding|birthday|evening|night out/,
  rival: /rival|derby|bet\b|other lot|their fans|their end|other side|the enemy|their colours/,
  'terrace-old': /old|years ago|first time|back then|veteran|the steps|used to|history|remember|memory|always stood/,
  street: /corner|street|wall|kerb|lamp|alley|shortcut|block/,
  drive: /drive|driving|car\b|lesson|wheel|licence|parking|indicator|mirror|theory|engine/,
}
/** a game of the hands belongs to the worlds of the people who play it */
const ACT_WORLD = new Map<string, Set<string>>()
for (const g of GIVERS) for (const a of g.acts) { const s = ACT_WORLD.get(a) ?? new Set(); s.add(g.id); ACT_WORLD.set(a, s) }

/** the screenplay's own person for a mission (a station's, a chapter's, a path scene's, a biography's), as a giver id */
function authored(m: Mission): string | null {
  const t = trackOfMission(m.id), st = t?.stations.find(x => stationId(t, x) === m.id)
  const bio = BIOS.find(b => bioMissionId(b.id) === m.id)
  const who = st?.giver[0] ?? chapterOf(m.id)?.giver[0] ?? (pathSceneOf(m.id) as {giver?: [string, string]} | null)?.giver?.[0] ?? bio?.giver[0] ?? null
  if (!who) return null
  if (who === 'elder') return m.age <= 12 ? 'veteran' : m.age <= 22 ? 'barry' : 'neighbour'
  if (who === 'mum') return 'rachel'
  return IDENTITY[who] ?? who
}
/** the hand pass: who obviously asks it (only a person who is there at that age) */
const PIN: Readonly<Record<string, string>> = {
  // (and who stood beside them asks what he asked: they were read, line by line, with these people)
  'organiser-shift': 'freddy', 'away-somewhere': 'metuki', 'move-up-square': 'freddy', 'turn-to-duty': 'freddy', 'steward-spots': 'freddy', 'ul01-wrong-song': 'crowd-dudu', 'md14-three-rows': 'crowd-dudu', 'cel-two-names': 'freddy', 'ul02-marker': 'crowd-dudu', 'life-adaptor': 'freddy', 'display-second-half': 'crowd-dudu', 'curator-opening': 'crowd-erez', 'md03-warmup': 'coach', 'away-exits': 'lina', 'return-quiet': 'yevgeny', 'ul06-gate': 'rachel', 'r-reg-s4': 'yosef', 'steward-escort': 'crowd-inbal', 'draw-jackets-cup': 'vendor', 'm09-wind': 'crowd-dudu', 'cup-school-bag': 'amit', 'r-comm-s4': 'roma', 'scout-bad-day': 'soko', 'md16-whistle': 'keren', 'r-way-s2': 'metuki', 'r-ter-s4': 'crowd-erez', 'local-uni': 'yaron', 'r-way-s4': 'uli', 'street-five-marks': 'amit', 'r-abroad-s3': 'freddy', 'display-wrong-end': 'crowd-dudu',
  // the right voice (27.12.2026, rule life-they-come-themselves): whoever asks now says it with his own mouth, so all 315 were read
  // against the person who says them; each of these went to somebody who can say every line of it, a man where the ways say "him"
  'no-ticket-money': 'usher', 'night-four-ways': 'usher', 'md12-back': 'usher', 'm20-barrys-step': 'yosef', 'local-oly': 'uli', 'f25-ordinary': 'crowd-noam', 'ata-first-page': 'dad', 'zri-through-the-window': 'dad', 'cup-the-final': 'usher', 'local-zri': 'veteran', 'ata-dont-throw': 'yaron', 'fen-side-a': 'liron', 'm15-espresso': 'fan-azoulay', 'found-morning': 'yaron', 'life-three-chairs': 'dad', 'm11-wall': 'asaf', 'move-down': 'kiosk', 'aek-return-it': 'mate', 'par-empty-side': 'mate', 'm04-last-square': 'amit', 'aek-leaves-early': 'mate', 'bio-kiosk': 'kiosk', 'fen-breaths': 'yaron', 'return-empty-corner': 'dad', 'hpt-wall': 'efi', 'aek-wall': 'mate', 'par-wall': 'mate', 'kiosk-reserved': 'kiosk', 'par-you-explain': 'dor', 'r-dist-s1': 'crowd-lior', 'life-tuesday': 'kiosk', 'lost-ball': 'mate', 'radio-aerial': 'neighbour', 'other-half': 'dad', 'pao-circle': 'dad', 'cel-postcard': 'dad', 'par-chalk': 'dad', 'par-when-to-cheer': 'mate', 'par-after-the-lead': 'dad', 'raj-stamp': 'dad', 'raj-empty-bench': 'dad', 'raj-two-sides': 'mate', 'r-create-s1': 'freddy', 'md02-green': 'dad', 'md05-kickoff': 'dad', 'pao-first-to-see': 'dad', 'hta-two-gates': 'dad', 'draw-the-window': 'kiosk', 'pao-first-look': 'freddy', 'zri-six-marks': 'freddy', 'radio-late-sub': 'liron', 'bio-yard': 'mate', 'm07-chalk': 'dad', 'm08-dust-pitch': 'mate', 'train-two-names': 'mate', 'street-shutters': 'crowd-dudu', 'home-return-shift': 'kiosk', 'fen-busy-line': 'liron', 'player-recording': 'dad', 'local-hta': 'dad', 'cel-way-home': 'metuki', 'intl-two-languages': 'crowd-inbal', 'r-abroad-s1': 'yaron', 'ata-other-city': 'crowd-lior', 'hpt-but-we-won': 'dad', 'm05-gold': 'dad', 'good-tickets': 'crowd-dudu', 'pao-the-chair': 'liron', 'pao-the-roof': 'liron', 'hta-the-roof': 'liron', 'fen-unsent': 'yaron', 'pao-wall': 'efi', 'f07-holder': 'amit', 'f05-after': 'amit', 'f12-face': 'soko', 'f08-table': 'keren', 'f10-way': 'organiser', 'f11-last': 'crowd-dudu', 'f14-evening': 'keren', 'f15-trusted': 'yosef', 'f16-bigger': 'uli', 'f17-almost': 'yevgeny', 'f18-diary': 'efi', 'f20-picture': 'crowd-shani', 'f21-place': 'tamar', 'f22-left': 'crowd-inbal', 'f23-not-kept': 'gur-katamin', 'street-the-name': 'veteran', 'street-two-homes': 'melanie', 'arc-d-lost-child': 'lina',
  // the people who were on paper and never met (27.12.2026, rule life-they-come-themselves): in sixty lives of the two pilots none of
  // these had ever been offered, or one life in ten; each is given a thing of his own world that every life passes
  'the-older-lot': 'crowd-erez', 'arc-e-ledger': 'metuki', 'arc-b-commentary': 'freddy', 'agent-big-number': 'roma', 'm18-loupe': 'fan-azoulay', 'arc-f-tournament': 'fan-erez-haifa', 'one-more-seat': 'tamar', 'arc-f-exhibition': 'michal', 'nobody-went-home-thing': 'crowd-maya', 'crowd-the-ticket': 'crowd-noam', 'forty-seconds': 'gur-katamin', 'm19-ghost-hall': 'yonatan', 'found-yeses': 'crowd-inbal', 'md08-goal': 'veteran',
  // the last bus of an away night is the organiser's: his bus, his list (the games on the way changed, the asker did not)
  'm10-rival-bus': 'organiser',
  // one coat, two men, twenty-three years: both nights are his mate's
  'pao-other-side': 'mate', 'pao-same-coat': 'mate',
  // the approved script's own evenings (half-scarf.ts): the kitchen is his mother's, the running is his friend's,
  // and the paper is brought by the friend who reads
  'half-a-loaf': 'rachel', 'wrong-shirt': 'mate', 'the-photo': 'amit', 'rubber-band': 'mate',
  // the grown nights (grown-nights.ts): the drummer lent the drum, the gate organiser counts his people, the hall is Efi's, the
  // answer in print is Amit's; his mother sends them off and hears the key; the friend from the service holds the row
  'happy-city': 'keren', 'lent-drum': 'melamed', 'forty-people': 'asaf', 'our-own-wall': 'efi', 'wet-socks': 'crowd-inbal', 'f24-elsewhere': 'crowd-maya', 'f27-favour': 'kiosk', 'until-morning': 'amit', 'the-small-lamp': 'rachel', 'count-them-back': 'rachel',
  // the nights of the twelve lives (lives-nights.ts): his friend carried the tin, and knew; the drummer lends the drum; the page is
  // Amit's, the bus is Keren's; Dad is the one who looked away; his mother hears the bag; whoever sat beside him at the microphone
  'a-third-short': 'mate', 'two-minutes': 'melamed', 'one-phone-box': 'amit', 'the-back-seat': 'keren', 'under-the-board': 'mate', 'this-ones-on-me': 'dad', 'bag-under-the-bed': 'rachel', 'seventeen-keys': 'efi', 'ul08-loud-one': 'rachel', 'md19-morning': 'rachel',
  // read line by line (24.12.2026): what only he can say stays in his mouth, whoever's world its words belong to. Dad's own
  // photo, stories, car and first folding chair; the kiosk man closing his own shop; the mother who grounds him
  'old-photo': 'dad', 'dads-stories': 'dad', 'hpt-final': 'dad', 'hpt-scarf': 'dad', 'cel-folding-chair': 'dad', 'raj-after-a-loss': 'dad',
  'ul07-dads-car': 'dad', 'display-lift-home': 'dad', 'famend-door': 'dad', 'local-din': 'dad', 'home-second-lid': 'dad', 'm01-frequency': 'dad',
  'bio-family': 'dad', 'cup-static': 'dad', 'move-out': 'dad', 'oly-fold': 'dad',
  'the-shutters': 'kiosk', 'm03-rafis-bank': 'kiosk', 'local-cel': 'kiosk',
  'grounded': 'rachel', 'home-small-boots': 'rachel',
  'the-banner': 'asaf', 'their-banner': 'yevgeny', 'the-end': 'yevgeny', 'stand-through-it': 'yosef',
  'the-room': 'neighbour', 'the-vote': 'neighbour', 'the-bucket': 'crowd-inbal', 'drive-own-car': 'uli',
  // every named person asks something of his own world (owner: "none left without missions")
  'life-the-song': 'yonatan', 'f26-one-evening': 'neta-katamin', 'civic-their-money': 'michal', 'stp-next-hands': 'michal',
  'm21-alexs-shift': 'adam', 'badge-duty': 'crowd-inbal', 'the-arts-page': 'amit',
  'm22-dads-pace': 'dad', 'train-last-sub': 'coach', 'kit-dry-top': 'coach', 'kit-practice-shirt': 'coach',
  // the band's drummer counts the kids in; the old-verse singer asks who is left of the people
  'coach-rotate': 'gur-katamin', 'r-dist-s4': 'crowd-noam',
  // the screenplay's own: the mate's three passes on the dust pitch (the coach then asks the last defensive job)
  'md22-three-passes': 'mate',
  // Dad's side is Dad's; the way's third leg is the driver's (two beats one life would meet twice otherwise)
  'fen-dads-side': 'dad', 'r-way-s3': 'uli',
  // the Hapoel canon stations ask in the screenplay's own mouths (rule life-playable-screenplay): Efi hands over the hall's
  // stall in 1993, Ofir (the mate) asks for the 1999 minibus, Kobi (Dad) for the crowd of 13 May and the Double's gate
  'hta-cup-stall': 'efi', 'hta-sixteen-years': 'mate', 'hta-four-days': 'dad', 'hta-the-double': 'dad',
  // the story overhaul (22.12.2026) rewrote words, not people: whoever asked before still asks
  'fen-agreed-ring': 'veteran',
  // the trial of the script (24.12.2026): the shift's own man, the one bench he taps, the results nobody else keeps, the kitchen calendar
  'train-debut': 'mate', 'md20-bench': 'coach', 'gang-results': 'amit', 'loyal-waited': 'kiosk', 'home-the-seat': 'barry',
  'm12-paycheck': 'kiosk', 'home-a-sentence': 'keren', 'home-two-keys': 'keren', 'street-two-witnesses': 'keren', 'm13-one-chair': 'keren', 'm17-two-circles': 'rachel',
  // and who asks beside them stays who asked: a pin never moves another mission's person (one exception, 25.12.2026:
  // `gang-after-loss` is Keren's, the one who starts the tune, and no longer the neighbour's)
  'away-other-table': 'fan-azoulay', 'bio-crew': 'crowd-dudu', 'bio-maker': 'crowd-dudu', 'bus-envelope': 'asaf', 'gang-after-loss': 'keren', 'home-red-wall': 'crowd-dudu', 'home-two-bars': 'asaf', 'intl-names': 'uli', 'kit-close-the-bag': 'amit', 'local-par': 'crowd-shani', 'm02-left-foot': 'mate', 'm23-eye-level': 'mate', 'md15-last-stretch': 'barry', 'r-dist-s2': 'lina', 'r-owner-s1': 'freddy', 'r-owner-s2': 'crowd-inbal', 'r-ter-s5': 'uli', 'ul04-shove': 'crowd-limor', 'ul05-banner': 'melamed', 'agent-last-chair': 'alex', 'kit-bag': 'kiosk', 'pay-back': 'kiosk', 'curator-hanger': 'crowd-erez', 'move-up-across': 'yaron', 'raj-wall': 'mate', 'sponsor-patch': 'nico', 'r-abroad-s4': 'dad',
  // the roof (24.12.2026): the neighbour with the ladder; the three whose load it moved keep who they had
  'aek-six-results': 'amit', 'fanzine-proof': 'amit', 'hpt-rotterdam': 'barry', 'liaison-explain': 'metuki', 'md18-way-out': 'crowd-aliza', 'oly-unfold':
  'crowd-maya', 'pao-call-me': 'roma', 'r-comm-s1': 'crowd-inbal', 'stp-backwards': 'amit', 'zri-two-witnesses': 'crowd-shani',
  // the court's story ruling (25.12.2026): nobody asks for what is not his, and a man who has gone away hands out no work
  'coach-cones': 'yosef', 'coach-step-back': 'yosef', 'r-story-s4': 'yevgeny', 'kit-wear-it': 'rachel', 'ata-third-drawing': 'amit', 'doc-screening': 'crowd-shani', 'md17-photo': 'amit',
  // who asks stays who asked when the games were matched to the lines (24.12.2026): a way's game never moves its person 'curator-opening': 'crowd-erez', 'r-owner-s3': 'crowd-inbal', 'r-abroad-s2': 'roma',
}

const words = (m: Mission): string => [m.id.replace(/-/g, ' '), STORY_WORDS[`story.m.${m.id}.title`], STORY_WORDS[`story.m.${m.id}.offer`], STORY_WORDS[`story.m.${m.id}.c`],
  ...m.approaches.map(a => `${a.id.replace(/-/g, ' ')} ${STORY_WORDS[`story.m.${m.id}.a.${a.id}`] ?? ''}`), STORY_WORDS[`story.m.${m.id}.aftermath`]].filter(Boolean).join(' ').toLowerCase()

/** the screenplay's person is kept when the mission is of his world (a press man asked for a training drill competes) */
function fits(id: string, m: Mission): boolean {
  const g = GIVERS.find(x => x.id === id), text = words(m)
  return !!g && (g.domain.some(d => WORLD[d].test(text)) || m.approaches.some(a => { const w = wayAct(m, a.id); return !!w && g.acts.includes(w.act) }))
}

export function assign(): {map: Record<string, string>; why: Record<string, string>} {
  const map: Record<string, string> = {}, why: Record<string, string> = {}
  const load = new Map<string, number>()
  const put = (m: Mission, g: string, w: string) => { map[m.id] = g; why[m.id] = w; load.set(g, (load.get(g) ?? 0) + 1) }
  // the fixed ones first, so the spread is counted against them
  const free: Mission[] = []
  for (const m of MISSIONS) {
    const own = authored(m)
    const offer = STORY_WORDS[`story.m.${m.id}.offer`] ?? ''
    if (HELD.has(m.id)) put(m, own && giverHere(own, m.age) ? own : m.giver, 'held')
    else if (PIN[m.id] && giverHere(PIN[m.id]!, m.age)) put(m, PIN[m.id]!, 'pin')
    else if (m.kind === 'main' || m.kind === 'standing' || m.prep || m.id.startsWith('drive-')) put(m, m.giver, m.kind === 'main' ? 'spine' : m.prep ? 'big-night' : 'standing')
    // the screenplay's shared chapters (the opening morning, F01–F12) keep the person the screenplay gives them
    else if (isCore(m.id)) put(m, own && giverHere(own, m.age) ? own : m.giver, 'shared')
    else if (OWN_MOUTH.test(offer)) put(m, own && giverHere(own, m.age) ? own : m.giver, 'own-mouth')
    else if (own && !(STREET_GIVERS as readonly string[]).includes(own) && giverHere(own, m.age) && fits(own, m)) put(m, own, 'screenplay')
    else free.push(m)
  }
  // the rest by world, place, games and spread, youngest first (the years where few are there are filled first)
  free.sort((a, b) => a.age - b.age || a.id.localeCompare(b.id))
  for (const m of free) {
    const text = words(m), own = authored(m)
    const acts = m.approaches.map(a => wayAct(m, a.id)?.act).filter((x): x is NonNullable<typeof x> => !!x)
    let best: {g: string; s: number} | null = null
    for (const g of GIVERS) {
      if (!giverHere(g.id, m.age)) continue
      const hits = g.domain.reduce((n, d) => n + (WORLD[d].test(text) ? (d === g.domain[0] ? 2 : 1) : 0), 0)
      const games = acts.filter(a => ACT_WORLD.get(a)?.has(g.id)).length
      const place = giverPresence(g.id)!.at === m.place ? 1 : 0
      const street = (STREET_GIVERS as readonly string[]).includes(g.id)
      const kept = own === g.id ? (street ? 1.5 : 4) : 0
      const n = load.get(g.id) ?? 0
      // the street's four carry the spine already: each one more costs them more; a cast person's twelfth costs too
      const spread = street ? 0.22 * n : 0.3 * Math.max(0, n - 9)
      const s = 3 * hits + 1.5 * games + 1.5 * place + kept - spread
      if (!hits && !games && !kept) continue
      if (!best || s > best.s || (s === best.s && g.id < best.g)) best = {g: g.id, s}
    }
    put(m, best?.g ?? m.giver, best ? 'world' : 'body')
  }
  return {map, why}
}

if (process.argv[1] && /givers\.ts$/.test(process.argv[1])) {
  const {map, why} = assign()
  const body = Object.entries(map).filter(([id, g]) => MISSIONS.find(m => m.id === id)!.giver !== g).sort(([a], [b]) => a.localeCompare(b))
  writeFileSync(OUT, [
    '/**',
    ' * LIFE · the hood — WHO ASKS, mission by mission (generated by `scripts/life/story/givers.ts`; do not edit by hand: edit',
    ' * the generator\'s PIN / HELD lists and run it again). Only the missions whose asker is not the body that carries them',
    ' * are listed; every other mission is asked by its own body (`givers.ts → byOf`). Rule life-story-variety.',
    ' */',
    'export const GIVEN_BY: Readonly<Record<string, string>> = {',
    ...body.map(([id, g]) => `  '${id}': '${g}',`),
    '}', '',
  ].join('\n'))
  const n = new Map<string, number>()
  for (const g of Object.values(map)) n.set(g, (n.get(g) ?? 0) + 1)
  const top = [...n].sort((a, b) => b[1] - a[1])
  const total = Object.keys(map).length
  console.log(`${total} missions · ${n.size} givers · top four ${top.slice(0, 4).reduce((s, [, c]) => s + c, 0)} (${Math.round(100 * top.slice(0, 4).reduce((s, [, c]) => s + c, 0) / total)}%)`)
  console.log(top.map(([g, c]) => `${g} ${c}`).join(' · '))
  const w = new Map<string, number>(); for (const v of Object.values(why)) w.set(v, (w.get(v) ?? 0) + 1); console.log([...w].map(([k, v]) => `${k} ${v}`).join(' · '))
  if (process.argv.includes('--list')) for (const m of MISSIONS) console.log(`${m.id}\t${m.age}\t${m.giver}\t→ ${map[m.id]}\t(${why[m.id]})\t${(STORY_WORDS[`story.m.${m.id}.title`] ?? '').slice(0, 40)}`)
}
