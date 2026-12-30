/**
 * LIFE · THE PROPS CHECK (owner, 24.12.2026: "a check that goes word by word and confirms there is a graphic element that
 * carries the story … like the match ticket, like its stub, and everything we have in the story").
 *
 *   node --import tsx scripts/life/story/props.ts      writes docs/life/props.md and docs/life/props.json
 *
 * Mechanical only. It reads every printed English line of the story through the game's own loader (`i18n/lines.ts →
 * screenLines`, the acts of a mission as ledger.ts walks them), finds the things a hand could hold (`lib/life/hood/
 * thingWords.ts`, the table the game itself draws from), and says for each node of the story what carries the thing:
 *   object   drawn on the glass: beside the words of the line, on its card, in the bag or the Box (it asks the same functions
 *            the screens ask, `saidThing.ts` and `keepArt.ts`, so a line the game would not draw is not counted)
 *   act      the hands do it: the mini-game of one of that node's ways is about the thing
 *   model    it stands in the room the mission plays in (`gold/interiors.json`), or lies in the street to be picked up
 *   nothing  the word alone. Listed, never rounded up.
 * What no table knows is listed too (`residue`): a frequent word after an article that is neither a thing nor said not to be one.
 * The check reads data. It does not look at a screen, and it does not say a drawing is good.
 */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {screenLines} from '@/lib/life/hood/i18n/lines'
import {MISSIONS} from '@/lib/life/hood/story/director'
import type {Mission} from '@/lib/life/hood/story/types'
import {DRAMAS} from '@/lib/life/hood/story/drama'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {AFTER, MEMORIES} from '@/lib/life/hood/story/remember'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {beatsOf} from '@/lib/life/hood/speech/speech'
import {enLine, thingOfAnswer, thingOnCard, thingsOfBeats} from '@/lib/life/hood/saidThing'
import {ITEM_ART, KEEP_ART, insertOf, keepArt} from '@/lib/life/hood/keepArt'
import {THINGS, thingsIn} from '@/lib/life/hood/thingWords'
import {screenKeys} from './ledger'
import {introGoalKey} from '@/lib/life/hood/acts/shell'
import '@/lib/life/hood/acts/acts'

export const OUT_MD = 'docs/life/props.md', OUT_JSON = 'docs/life/props.json'
export type How = 'object' | 'act' | 'model' | 'nothing'
export type Pair = {node: string; thing: string; lines: number; how: How; by: string; /** one line that names it */ at: string}

/** what each game puts in his hands. Only what the game itself draws; a game about people or roads has no row */
export const ACT_SHOWS: Readonly<Record<string, readonly string[]>> = {
  'radio-dial': ['radio'], 'first-voice': ['radio'], 'longer-than-you': ['scarf', 'radio'], 'over-the-hats': ['ball'], 'before-the-street': ['paper'], 'half-the-yard': ['scarf'], 'one-ear': ['radio', 'ball'], 'till-the-glass': ['tape', 'ball'], 'packet-open': ['packet', 'sticker', 'album'], 'coin-count': ['coin', 'money'], 'first-touch': ['ball'], 'street-football': ['ball'], 'penalty-wall': ['ball'], 'ball-back': ['ball'], 'dust-trials': ['ball'], 'chalk-goal': ['chalk', 'ball'],
  'banner-crew': ['banner', 'bedsheet', 'paint'], 'cloth-roll': ['banner', 'bedsheet', 'paint'], 'tifo-mosaic': ['mosaic-sheet', 'sheet', 'banner'], 'mosaic-raise': ['mosaic-sheet', 'sheet', 'banner'],
  'spot-the-shirt': ['shirt'], 'shirt-rescue': ['shirt'], 'shirt-memory': ['shirt'], 'kit-detective': ['shirt'], 'crest-kit': ['shirt', 'badge'], 'cuff-roll': ['shirt'],
  'sticker-triangle': ['sticker', 'album'], 'swap-wall': ['sticker', 'album'], 'lost-scarf': ['scarf'], 'programme-hunt': ['programme'], 'ticket-desk': ['ticket', 'two-tickets', 'card'], 'pocket-check': ['key', 'keys', 'ticket', 'two-tickets', 'card', 'coin'],
  'phone-call': ['phone', 'wall-phone', 'mobile', 'receiver'], 'one-exposure': ['camera', 'photo', 'picture'], 'print-room': ['poster', 'newspaper'], 'press-night': ['poster', 'newspaper'], 'fanzine-deadline': ['fanzine'], 'leaflet-ledger': ['leaflet', 'ledger'],
  'keepsake-give': ['scarf', 'key', 'envelope'], 'drum-tempo': ['drum'], 'gate-flare': ['flare'], 'touchline-mic': ['microphone'], 'cup-table': ['cup', 'cups'], 'tile-flick': ['bottle', 'cap'], 'crate-shift': ['bottle', 'box', 'crate'], 'guarantee-sign': ['pen', 'sheet'], 'three-yeses': ['list'], 'late-shift': ['tray', 'plate'], 'bus-fare': ['coin', 'tray'],
  // built in the 3D scene of the game (lib/life/rush-render/acts: ultras.ts, roof.ts, panes.ts and those named below)
  'raid-slip': ['torch'], sneak: ['torch'], 'march-walk': ['drum', 'flag', 'flare'], march: ['drum', 'flag', 'flare'], 'derby-eve': ['drum'], wake: ['drum'], 'roof-run': ['ladder'], roof: ['ladder'], 'three-windows': ['phone', 'mobile', 'banner', 'pot'], three: ['phone', 'mobile', 'banner', 'pot'], panes: ['phone', 'mobile', 'banner', 'pot'],
  // (throng.ts, flight.ts, turn.ts, hush.ts: his father's bag among the legs, the bag in the market, the tin for what fell, the beam and the ball under the stand)
  'through-crowd': ['bag', 'scarf', 'newspaper'], throng: ['bag', 'scarf', 'newspaper'], 'two-minutes': ['scarf'], square: ['scarf'], 'run-for-it': ['bag', 'drum'], flight: ['bag', 'drum'], 'turn-and-take': ['tin'], turn: ['tin'], 'hold-tongue': ['torch', 'ball'], hush: ['torch', 'ball'],
}
/** the picture as it was before 24.12.2026: five small signs a written beat could hold out, four painted things in the bag, his shirt */
const BEFORE = {keeps: new Set(['box', 'album', 'ticket', 'shirt']), items: new Set(['battery', 'paper', 'ticket', 'sticker'])}

/** the lines that are the story (the shop's prices, the map's labels and the settings are not) */
const STORY = /^(story\.(m|s|s1|mem|miss|moment|narr|heist|pay|canon|play|end|gold|call|entry|promise|path|track|turn|idle|giver|act|act3d|keep|item)|dr|hood\.(scene|cb|ultra|echo|say|home|clue|reveal|venue|gesture)|feel|sp)\./

type Way = 'game' | 'bubble' | 'answer' | 'card' | 'banner' | 'dialog' | 'thing' | 'word'
/** where a line is printed, by its key: the screens that draw a thing beside it, or `word` (a button, a title, a caption) */
function wayOf(k: string): Way {
  if (/^story\.(keep|item)\./.test(k)) return 'thing'
  if (/^story\.m\.[^.]+\.aftermath/.test(k)) return 'card'
  if (/^story\.m\.[^.]+\.(offer|again|done|skip|c|z)$/.test(k) || /^story\.m\.[^.]+\.offer\./.test(k) || /^story\.(s|turn|idle)\./.test(k)) return 'bubble'
  if (/^hood\.(say)\./.test(k) || /^hood\.ultra\.[^.]+\.(ask|left)$/.test(k) || /^dr\.(.+\.)?l\d+$/.test(k) || /^story\.moment\.[^.]+\.(ask|[^.]+\.say)$/.test(k)) return 'bubble'
  if (/^story\.m\.[^.]+\.(a|c|z)\.[^.]+$/.test(k) || /^dr\.[^.]+\.c\.[^.]+(\.short)?$/.test(k) || /^hood\.ultra\.[^.]+\.(yes|no)$/.test(k) || /^story\.moment\.[^.]+\.[^.]+$/.test(k) || (/^hood\.scene\.[^.]+\.[^.]+$/.test(k) && !/\.(see|kicker|title|say)$/.test(k))) return 'answer'
  if (/^dr\..+\.(note|stay)$/.test(k) || /^dr\..+\.act\.[a-z]+$/.test(k) || /^hood\.(cb\.[^.]+\.stay|echo)\./.test(k)) return 'banner'
  if (/^hood\.scene\..+\.say$/.test(k) || /^story\.miss\.[^.]+$/.test(k)) return 'dialog'
  // the street's own strips and slips: his voice, a miss's echo, the way into a place, a gesture, what a scene leaves; a line said over a film
  if (/^feel\.(cb|v|n|seed|echo)\./.test(k) || /^story\.(play|path|canon\.cb|entry\.how|entry\.who\.line)(\.|$)/.test(k) || /^hood\.(clue\.|ultra\.[^.]+\.(good|poor)$)/.test(k) || /^hood\.(reveal|gesture)\./.test(k) || /^hood\.scene\..+\.(after|see)$/.test(k) || /^story\.(narr|entry\.bridge)\./.test(k) || /^story\.call\.lead\.(clean|part|slip)$/.test(k)) return 'banner'
  // what is asked before a game, and what the coins go on, are talks like any other (Talk.tsx)
  if (/^story\.call\..+\.(ask\d*|left|again|not-asked)$/.test(k) || /^feel\.(spend\..+\.line|bargain\.(price|no|ok|thanks))$/.test(k) || /^story\.heist\.(table|.+\.word)$/.test(k)) return 'bubble'
  if (/^story\.call\..+\.(yes|no)$/.test(k) || /^feel\.spend\./.test(k) || /^feel\.bargain\./.test(k)) return 'answer'
  // Dad's list and the last card (TableCard.tsx, EndCard.tsx)
  if (/^story\.heist\.((q|a)\.|[^.]+\.first$)/.test(k) || /^story\.end\.(line|became|wealth|love|kids|company)\./.test(k)) return 'banner'
  if (/^story\.(act|act3d)\./.test(k)) return 'game'
  return 'word'
}
/**
 * The mini-game's own cards (GlassShell.tsx): before it (the job, else its title, else a cut of its film), after it (what came
 * of it), in the pause (the guide), and over a head in the game. One thing a card, so a second one in it is still a word.
 */
function gameThing(k: string): string | null {
  const own = thingOnCard(null, k)?.id ?? null
  if (!own) return null
  // before it: one thing for the whole card (a version's words end with its name, or carry it before the word)
  const m = /^story\.act\.([^.]+)(\..+?)?\.(?:title|cut\.\d)(\.[^.]+)?$/.exec(k)
  if (m) {
    const at = `story.act.${m[1]}${m[2] ?? ''}`, v = m[3] ?? '', goal = m[2] || v ? null : thingOnCard(null, introGoalKey(m[1]! as never))?.id
    return goal ?? thingOnCard(null, `${at}.title${v}`, `${at}.title`, ...[1, 2, 3].flatMap(n => [`${at}.cut.${n}${v}`, `${at}.cut.${n}`]))?.id ?? null
  }
  if (k === introGoalKey(k.split('.')[2]! as never)) return own
  // after it and in the pause; over a head only in a game in the street. A cue, a control, a meter, a call under the thumb is printed with no drawing
  return /^story\.act\..+\.(story(\..+)?|stat|detail)$/.test(k) || /^story\.act3d\.(stat\.|[^.]+\.say\.)/.test(k) ? own : null
}

type Room = {place: string; props: {object: string}[]}
const ROOMS = (JSON.parse(readFileSync('lib/life/hood/gold/interiors.json', 'utf8')) as {rooms: Room[]}).rooms
const idsIn = (text: string | null | undefined): string[] => (text ? thingsIn(text).map(f => f.thing.id) : [])
const inRoom = new Map<string, Set<string>>()
for (const r of ROOMS) { const s = inRoom.get(r.place) ?? new Set<string>(); for (const p of r.props) for (const t of idsIn(p.object)) s.add(t); inRoom.set(r.place, s) }

const actsOf = (m: Mission): string[] => [...new Set(m.approaches.flatMap(a => [wayAct(m, a.id)?.act ?? '', ...a.steps.map(s => (s.do === 'talk' ? actAfterSay(s.say) ?? '' : ''))]).filter(Boolean))]
const keptBy = (m: Mission): string[] => [...m.aftermath, ...m.approaches.flatMap(a => a.effects)].flatMap(e => ('keep' in e ? [e.keep] : []))

export type Report = {
  lines: number; naming: number; nodes: number; pairs: Pair[]; before: Record<How, number>
  things: {id: string; nodes: number; object: number; act: number; model: number; nothing: number}[]
  keeps: {id: string; look: string}[]; items: {id: string; look: string}[]; residue: [string, number][]
}

export function propsReport(): Report {
  const all = Object.keys(screenLines()).filter(k => STORY.test(k) && enLine(k))
  /* which node a line belongs to: the mission that says it, the drama, the scene, the person, the game */
  const home = new Map<string, string>(), missions = new Map(MISSIONS.map(m => [m.id, m]))
  for (const m of MISSIONS) for (const k of screenKeys(m)) if (!home.has(k)) home.set(k, m.id)
  /* a line said the way his life makes it stands where the line it replaces stood; an after-line is on the card */
  const instead = new Map<string, string>(MEMORIES.map(m => [m.to, m.key])), after = new Map<string, string>(AFTER.map(a => [a.key, a.mission]))
  const nodeOf = (k: string): string => {
    const p = k.split('.'), base = instead.get(k), at = home.get(k) ?? (base ? home.get(base) : undefined) ?? after.get(k)
    if (at) return `mission ${at}`
    if (p[0] === 'story' && p[1] === 'm') return `mission ${p[2]}`
    if (p[0] === 'dr') return `drama ${p[1]}`
    if (p[0] === 'story' && (p[1] === 'act' || p[1] === 'act3d')) return `game ${p[2]}`
    if (p[0] === 'story' && p[1] === 'miss') return `mission ${p[2]}`
    return `${p.slice(0, 2).join('.')} ${p[2] ?? ''}`.trim()
  }
  type Row = {lines: number; how: How; by: string; was: How; at: string}
  const nodes = new Map<string, Map<string, Row>>(), rank: Record<How, number> = {object: 3, act: 2, model: 1, nothing: 0}
  const put = (node: string, thing: string, how: How, by: string, was: How, line: string | null) => {
    const n = nodes.get(node) ?? new Map<string, Row>(); nodes.set(node, n)
    const r = n.get(thing) ?? {lines: 0, how: 'nothing' as How, by: '', was: 'nothing' as How, at: line ?? ''}; n.set(thing, r)
    if (line) r.lines++
    if (rank[how] > rank[r.how]) { r.how = how; r.by = by }
    if (rank[was] > rank[r.was]) r.was = was
  }
  let lines = 0, naming = 0
  for (const k of all) {
    if (k.startsWith('sp.')) continue // the beats of a written line are read with the line they stand for
    const en = enLine(k)!, beats = STAGED[k], text = beats ? beats.map(b => enLine(b.key) ?? b.text ?? '').join(' ') : en, said = idsIn(text)
    lines++; if (!said.length) continue; naming++
    const node = nodeOf(k), base = instead.get(k), way = after.has(k) ? 'card' : base ? wayOf(base) : wayOf(k), m = missions.get(node.replace(/^mission /, ''))
    let shown: string[] = [], was: string[] = []
    if (way === 'bubble') { shown = thingsOfBeats(k, beats ?? beatsOf('x', en)).flatMap(x => (x ? [x.id] : [])); was = (beats ?? []).flatMap(b => (b.prop ? [b.prop] : [])) }
    else if (way === 'answer') { const t = thingOfAnswer(k); shown = t ? [t.id] : [] }
    else if (way === 'card') { const kept = m && !after.has(k) ? keptBy(m) : [], got = insertOf(kept, en); shown = got.flatMap(g => [g.id, ...idsIn(enLine(`story.keep.${g.id}`)), ...said.filter(t => THINGS.find(x => x.id === t)?.art?.look === g.art.look)]); was = kept.filter(x => BEFORE.keeps.has(x)).flatMap(x => idsIn(enLine(`story.keep.${x}`))) }
    else if (way === 'game') { const t = gameThing(k); shown = t ? [t] : [] }
    else if (way === 'banner' || way === 'dialog') { const t = thingOnCard(null, k); shown = t ? [t.id] : [] }
    else if (way === 'thing') { const id = k.split('.').slice(2).join('.'), item = k.startsWith('story.item.'), art = item ? ITEM_ART[id] : keepArt(id); shown = art && art.look !== 'nothing' ? said : []; was = (item ? BEFORE.items : BEFORE.keeps).has(id) ? said : [] }
    for (const t of said) put(node, t, shown.includes(t) ? 'object' : 'nothing', way, was.includes(t) ? 'object' : 'nothing', k)
  }
  /* the games of the node's own ways, the room it plays in, what lies in the street for it */
  for (const [node, things] of nodes) {
    const [kind, id] = [node.split(' ')[0]!, node.slice(node.indexOf(' ') + 1)], m = kind === 'mission' ? missions.get(id) : undefined, d = kind === 'drama' ? DRAMAS.find(x => x.id === id) : undefined
    const acts = m ? actsOf(m) : d ? [...d.choices.map(c => c.act ?? ''), (d as {openAct?: string}).openAct ?? ''].filter(Boolean) : kind === 'game' ? [id] : []
    for (const t of things.keys()) {
      const a = acts.find(x => ACT_SHOWS[x]?.includes(t)); if (a) put(node, t, 'act', a, 'act', null)
      if (m && inRoom.get(m.place)?.has(t)) put(node, t, 'model', `room: ${m.place}`, 'model', null)
      if (m?.approaches.some(w => w.steps.some(s => s.do === 'collect' && idsIn(enLine(`story.item.${s.item}`)).includes(t)))) put(node, t, 'model', 'lies in the street', 'model', null)
      if (node.startsWith('hood.venue') || node === 'hood.home radio') put(node, t, 'model', 'the room itself', 'model', null)
    }
  }
  const pairs: Pair[] = [...nodes].flatMap(([node, ts]) => [...ts].map(([thing, r]) => ({node, thing, lines: r.lines, how: r.how, by: r.by, at: r.at})))
  const before: Record<How, number> = {object: 0, act: 0, model: 0, nothing: 0}
  for (const ts of nodes.values()) for (const r of ts.values()) before[r.was]++
  const things = THINGS.map(t => { const mine = pairs.filter(p => p.thing === t.id), n = (h: How) => mine.filter(p => p.how === h).length; return {id: t.id, nodes: mine.length, object: n('object'), act: n('act'), model: n('model'), nothing: n('nothing')} }).filter(t => t.nodes).sort((a, b) => b.nodes - a.nodes)
  return {lines, naming, nodes: nodes.size, pairs, before, things, keeps: Object.keys(KEEP_ART).map(id => ({id, look: keepArt(id)!.look})), items: Object.entries(ITEM_ART).map(([id, a]) => ({id, look: a!.look})), residue: residueOf(all)}
}

/** frequent words after an article that are not a thing in a hand, by what they are. Named one by one, so a new one shows up */
export const NOT_A_THING: Readonly<Record<string, string>> = {
  'people and creatures': 'drummer kiosk friend friends man men mate boy boys kid kids coach father crowd dad driver child crew team mother family guest person steward neighbour group rival gang partner passenger stranger others fan fans club people ones band',
  'places and what is built into them': 'corridor bottom hole corner table wall door doors window bus street gate gates seat seats ground hall room stand counter chair chairs pitch bench road drawer fence car rail stop kitchen stairs shelf terrace roof square van floor fridge yard cupboard flat desk rows row stall station shop school home workshop bar barrier hook bed doorway shutter touchline place spot side front top middle edge end stop bell board clock steps step queue case frame glass address balcony caf',
  'time and the match': 'kick post age days year years rain lights life night evening day week time moment minute minutes morning hour date saturday match game goal whistle shift final double song score meeting trip season half ride plan roar number set while clean count',
  'hands, faces, sleeves': 'foot hand hands finger fingers thumb mouth face eyes knees arm shoulder shoulders head ear voice sleeve collar pocket breath knot seam button fold knee legs',
  'words, sums and feelings': 'message news move way choice name names story word page promise answer question truth sentence line signature argument role job call source memory favour order price copy pass change start point light noise quiet beat pace touch dial swap run turn walk step gap pile piece part bit lot pair thing things colours kit cans press circle rest record paper cup phone letter watch picture',
  // (the word table names these too; every line left here was read, 24.12.2026: the commentary box and the penalty box, the ring that closes on a press, the ticket office, a ticket he has not got, a radio he does without)
  'the same word for something else': 'box ring ticket screen radio',
  'describing the word after it': 'one first old own whole last other back same next second of new is small little long more big was away wrong two empty right crooked real short good third left different far best older late young only open hundred isn’t slow spare few full goes ordinary bare till to for in on by and the you at too times folded money says a',
}
const NOT = new Set(Object.values(NOT_A_THING).join(' ').split(' '))
export const RESIDUE_FROM = 12
export function residueOf(keys: readonly string[]): [string, number][] {
  const n = new Map<string, number>()
  for (const k of keys) {
    const en = enLine(k)!, took = thingsIn(en).map(f => [f.at, f.at + f.word.length] as const)
    for (const m of en.matchAll(/\b(?:a|an|the|his|her|your|my|their|our|this|that|two|three|every|one)\s+([a-z][a-z’-]+)/gi)) {
      const at = m.index! + m[0].length - m[1]!.length, word = m[1]!.toLowerCase().replace(/’s$/, '')
      if (took.some(([a, b]) => at < b && at + m[1]!.length > a) || NOT.has(word)) continue
      n.set(word, (n.get(word) ?? 0) + 1)
    }
  }
  return [...n].filter(x => x[1] >= RESIDUE_FROM).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

/* ───────────── the page ───────────── */
const HOWS: readonly How[] = ['object', 'act', 'model', 'nothing']
export const countOf = (r: Report): Record<How, number> => Object.fromEntries(HOWS.map(h => [h, r.pairs.filter(p => p.how === h).length])) as Record<How, number>
const cell = (n: number) => (n ? String(n) : '·')
/** why a word is still alone: where its line is printed */
const WHY: readonly [RegExp, string, string][] = [
  [/^(story\.(giver|track)|hood\.cb) /, 'never printed', 'What a person wants, does with his hands and is like, and the note that ties two clubs\' nights: written for whoever directs the scene. The player never reads it.'],
  [/^game /, 'the words of the mini-games', 'What is printed while his hands are busy (a cue, a control, a meter, a call), where a drawing would be in the way; a second thing on a card that already shows one; or the written picture of the scene (`.scene`), which is not printed.'],
  [/^mission /, 'missions', 'The line is a title, a hint, or a second and third thing in one sentence. One thing is drawn for each line, two at most on a card.'],
  [/^drama /, 'dramas', 'The same: a title, or a shout whose bubble holds nothing.'],
  [/^hood\.scene /, 'street scenes', 'A title, or a second thing in the sentence beside the one that is drawn.'],
  [/^feel\./, 'his own voice', 'A second thing in the sentence, or a line on the edge of a card.'],
  [/^story\.(narr|entry|end|heist|play|call) /, 'told over a film, the way in, the ending, the plan', 'A second thing in the sentence, or a button.'],
  [/./, 'the rest', 'Buttons, and a second thing in one line.'],
]
export function page(r: Report): string {
  const now = countOf(r), pct = (n: number) => `${Math.round(n / r.pairs.length * 100)}%`, open = r.pairs.filter(p => p.how === 'nothing')
  const left = [...open], groups = WHY.map(([re, name, why]) => { const mine = left.filter(p => re.test(p.node)); for (const p of mine) left.splice(left.indexOf(p), 1); return {name, why, mine} }).filter(g => g.mine.length)
  const looks = new Map<string, string[]>(); for (const k of r.keeps) looks.set(k.look, [...(looks.get(k.look) ?? []), k.id])
  return [
    '# LIFE · the things of the story, and what carries each on screen', '',
    'Written by `node --import tsx scripts/life/story/props.ts`. Do not edit by hand. Nouns: `lib/life/hood/thingWords.ts`. Drawings: `lib/life/hood/keepArt.ts`, `components/clubs/life/hood/KeepObject.tsx`.', '',
    `${r.lines} story lines read, ${r.naming} name a thing a hand could hold, in ${r.nodes} nodes (a mission, a drama, a scene, a person, a game). One row of the count is one thing in one node: ${r.pairs.length}.`, '',
    '| carried by | before 24.12.2026 | now |', '|---|---|---|',
    `| an object drawn on the glass | ${r.before.object} | ${now.object} (${pct(now.object)}) |`, `| the mini-game that is about it | ${r.before.act} | ${now.act} (${pct(now.act)}) |`, `| a model in the room, or in the street | ${r.before.model} | ${now.model} (${pct(now.model)}) |`, `| **nothing, the word alone** | ${r.before.nothing} | **${now.nothing} (${pct(now.nothing)})** |`, '',
    'A thing carried in more than one way is counted once, by the first of these. "Drawn" means the screen is asked and answers with a drawing; it is not a claim that a person looked at it. In a talk the same thing is held out again only after 45 seconds, so ten lines about one ticket show it once. A card of several lines (Dad\'s list, the last card) shows one thing for all of them and each of its lines is counted, so the true number is a little higher there.', '',
    `## What he keeps: ${r.keeps.length} things, ${r.items.length} he carries`, '', 'Every one has its own row. `nothing` is a thing the sentence itself says is not an object (a promise, a name).', '',
    '| drawn as | how many | which |', '|---|---|---|', ...[...looks].sort((a, b) => b[1].length - a[1].length).map(([l, ids]) => `| ${l} | ${ids.length} | ${ids.slice(0, 6).join(', ')}${ids.length > 6 ? ' …' : ''} |`), '',
    '## Still a word alone', '', '| where | count | why |', '|---|---|---|', ...groups.map(g => `| ${g.name} | ${g.mine.length} | ${g.why} |`), '',
    `### In the missions and the dramas, one by one`, '', '| node | thing | the line |', '|---|---|---|', ...open.filter(p => /^(mission|drama) /.test(p.node)).map(p => `| ${p.node} | ${p.thing} | \`${p.at}\` |`), '',
    '## By thing', '', '| thing | nodes | object | game | model | nothing |', '|---|---|---|---|---|---|', ...r.things.map(t => `| ${t.id} | ${t.nodes} | ${cell(t.object)} | ${cell(t.act)} | ${cell(t.model)} | ${cell(t.nothing)} |`), '',
    '## Words no table knows', '', r.residue.length ? `After an article, ${RESIDUE_FROM} times or more, neither a thing nor named as not one: ${r.residue.map(([a, n]) => `${a} (${n})`).join(', ')}.` : `None. Every word that stands after an article ${RESIDUE_FROM} times or more is a thing in the table or is named in \`NOT_A_THING\` (props.ts) with what it is.`, '',
  ].join('\n')
}

if (process.argv[1] && /props\.ts$/.test(process.argv[1])) {
  const r = propsReport(), now = countOf(r)
  mkdirSync('docs/life', {recursive: true})
  writeFileSync(OUT_MD, page(r))
  // what the test holds: the open list, thing by thing. It can only get shorter (tests/life-props.test.ts)
  writeFileSync(OUT_JSON, `${JSON.stringify({before: r.before, now, open: Object.fromEntries(r.things.filter(t => t.nothing).map(t => [t.id, t.nothing]))}, null, 1)}\n`)
  console.log(`lines ${r.lines} · naming ${r.naming} · pairs ${r.pairs.length} · before ${HOWS.map(h => `${h} ${r.before[h]}`).join(' ')} · now ${HOWS.map(h => `${h} ${now[h]}`).join(' ')} · residue ${r.residue.length}`)
}
