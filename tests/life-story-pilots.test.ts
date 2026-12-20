/**
 * LIFE · the matchday pilots (workplan 19.12.2026, Wave 2 items 5–8): Pilot A's gate and its three ways of living the
 * first time in, Pilot B's ways of knowing the other ground, Pilot C's two ends, and the Matchday Card committed once.
 */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {carryOn, witnessFlag, witnessOf} from '@/lib/life/hood/story/miss'
import {cardGate, CLUB_GATES, GATE_BEATS, GATE_MISSIONS, gateAfter, gateNumber, gateOnArrive, gateWords, type GatePhase} from '@/lib/life/hood/cinema/gate'
import {reelGate} from '@/lib/life/hood/cinema/reels'
import {trackNights} from '@/lib/clubs/life/tracks'
import {gateCut} from '@/lib/life/hood/cinema/plan'
import {KNOWING, knowledgeOf, knownBy, otherHeard, reach, sourcesOf, stageAt, heardFromKey, WHISTLE} from '@/lib/life/hood/story/knowing'
import {commitMatchday, matchdayCard, matchdayCardOf, matchdayLines, mdFlag, mdText} from '@/lib/life/hood/story/matchday-card'
import {arrivalDue} from '@/lib/life/hood/arrival'
import {missionById, newLife} from '@/lib/life/hood/story/director'
import {remembered} from '@/lib/life/hood/story/remember'
import {CALLBACKS} from '@/lib/life/hood/story/feel/voice'
import {actInput, actResult, actStep, actWords, newAct, RADIO, type ActState} from '@/lib/life/hood/acts/acts'
import {hoodWord} from '@/lib/life/hood/words'
import {storyWord} from '@/lib/life/hood/story/words'
import {screenLines} from '@/lib/life/hood/i18n/lines'

const en = screenLines()
const all = (k: string) => { expect(en[k], `en:${k}`).toBeTruthy(); expect((he as Record<string, string>)[k], `he:${k}`).toBeTruthy(); expect((el as Record<string, string>)[k], `el:${k}`).toBeTruthy() }
const flagsOf = (o: Record<string, string | number | boolean>) => ({...newLife().flags, ...o})

describe('Pilot A · the first time in: inside, late or outside, each its own beat', () => {
  const wayIn = missionById('the-way-in')!
  it('the way he took decides where a missed moment found him', () => {
    expect(carryOn(wayIn, 'old-hand')).toEqual([{flag: witnessFlag('the-way-in'), v: 'heard-outside'}])
    expect(carryOn(wayIn, 'short-cut')).toEqual([{flag: witnessFlag('the-way-in'), v: 'late'}])
    expect(carryOn(wayIn)).toEqual([{flag: witnessFlag('the-way-in'), v: 'heard-outside'}])
    expect(witnessOf({[witnessFlag('the-way-in')]: 'late'}, 'the-way-in')).toBe('late')
  })
  it('on time: SHOW TICKET at the gate, torn whole or (squeezed) half; slipped: no tear and no walk in at the gate', () => {
    const c = {approach: 'with-dad', choice: 'wait', flags: {}, witness: null}
    expect(gateOnArrive('the-way-in', c)).toEqual({phase: 'in', half: false, mission: 'the-way-in', gate: null})
    expect(gateOnArrive('the-way-in', {...c, club: 'hapoel-tel-aviv'})!.gate).toBe('7')
    expect(gateOnArrive('the-way-in', {...c, choice: 'squeeze'})!.half).toBe(true)
    expect(gateOnArrive('the-way-in', {...c, witness: 'late'})).toBeNull()
    expect(GATE_BEATS.in.verb).toBe('SHOW_TICKET')
    expect(arrivalDue({place: 'ground', flags: {}, open: wayIn, slipped: true})).toBeNull()
    expect(arrivalDue({place: 'ground', flags: {}, open: wayIn})).toBe('walk')
  })
  it('after the night: late is the stairs, outside is the wall, and whoever was not holding Dad’s hand finds him under the clock', () => {
    const base = {approach: 'with-dad', choice: 'wait', flags: {}, witness: null}
    expect(gateAfter('the-way-in', base)).toEqual([])
    expect(gateAfter('the-way-in', {...base, flags: {'story:lost-in-crowd': true}}).map(g => g.phase)).toEqual(['clock'])
    expect(gateAfter('the-way-in', {...base, approach: 'short-cut'}).map(g => g.phase)).toEqual(['clock'])
    expect(gateAfter('the-way-in', {...base, approach: 'short-cut', witness: 'late'}).map(g => g.phase)).toEqual(['late', 'clock'])
    expect(gateAfter('the-way-in', {...base, approach: 'old-hand', witness: 'heard-outside'}).map(g => g.phase)).toEqual(['shut', 'clock'])
    expect(gateCut(gateAfter('the-way-in', {...base, witness: 'late'})[0]!).k).toBe('gate')
  })
  it('each of the three has its own action, sound and aftermath', () => {
    const verbs = new Set((['in', 'late', 'shut'] as const).map(p => GATE_BEATS[p].verb)), sounds = new Set((['in', 'late', 'shut'] as const).map(p => GATE_BEATS[p].press[0]![1]))
    expect(verbs.size).toBe(3); expect(sounds.size).toBe(3)
    expect(remembered({flags: {[witnessFlag('the-way-in')]: 'heard-outside'}, keeps: []}, 'story.m.the-way-in.aftermath')).toBe('story.mem.the-way-in.aftermath.outside')
    expect(remembered({flags: {[witnessFlag('the-way-in')]: 'late'}, keeps: []}, 'story.m.the-way-in.aftermath')).toBe('story.s1.S1E3.late')
    expect(remembered({flags: {}, keeps: []}, 'story.m.the-way-in.aftermath')).toBe('story.m.the-way-in.aftermath')
  })
  it('every gate beat has its words in English, Hebrew and Greek; the number comes only from the club’s recorded gates', () => {
    for (const p of Object.keys(GATE_BEATS) as GatePhase[]) for (const half of [false, true]) for (const gate of [null, '7']) {
      const w = gateWords(p, half, gate)
      for (const k of [w.kicker, w.line, w.verb, w.done]) { all(k); expect(hoodWord(k), k).not.toMatch(/\d/) }
      if (gate) expect(hoodWord(w.kicker, {gate}), w.kicker).toContain('7')
    }
    // rule life-gate-numbers: Hapoel Tel Aviv's Gate 7 (Dad's, the family stand) and Gate 5 (the lads' end); no other club guessed
    expect(CLUB_GATES['hapoel-tel-aviv']).toMatchObject({family: '7', ultras: '5'})
    expect(gateNumber('hapoel-tel-aviv', 'clock')).toBe('7'); expect(gateNumber('hapoel-tel-aviv', 'friends-side')).toBe('5'); expect(gateNumber('celtic', 'in')).toBeNull()
    expect(existsSync('docs/rules/life-gate-numbers.md')).toBe(true)
    all('story.mem.the-way-in.aftermath.outside')
    expect(GATE_MISSIONS.every(id => !!missionById(id))).toBe(true)
  })
})

describe('Pilot B · what he knew, and from whom', () => {
  it('news happens, is reported after its source’s delay, and is known only when trusted or checked', () => {
    expect(reach(30, 'dads-radio')).toEqual({reported: 31, known: 31})
    expect(stageAt(30, 30, 'other-radio')).toBe('happened')
    expect(stageAt(32, 30, 'other-radio')).toBe('known')
    expect(stageAt(40, 30, 'spectator')).toBe('reported')
    expect(stageAt(40, 30, 'spectator', true)).toBe('known')
    expect(stageAt(29, 30, 'dads-radio')).toBeNull()
  })
  it('nothing leaks: what can be saved or paused holds only news that has reached him', () => {
    const news = [{id: 'a', at: 20}, {id: 'b', at: 60}]
    expect(knownBy(25, news, 'spectator').map(n => n.id)).toEqual(['a'])
    expect(knownBy(21, news, 'spectator')).toEqual([])
    expect(JSON.stringify(knownBy(60.5, news, 'dads-radio'))).not.toContain('"b"')
    expect(JSON.stringify(knownBy(60.5, news, 'dads-radio'))).not.toContain('happened')
  })
  it('the 1990 night offers Dad’s radio, another radio and a spectator, never a television; each way is one of them', () => {
    expect(sourcesOf('hta-how-many').sort()).toEqual(['dads-radio', 'other-radio', 'spectator'])
    expect(KNOWING['hta-how-many']!.tv).toBe(false)
    const m = missionById('hta-how-many')!
    for (const way of Object.keys(KNOWING['hta-how-many']!.sources)) expect(m.approaches.map(a => a.id)).toContain(way)
    expect(m.complication!.choices.map(c => c.id)).toContain('check-it')
  })
  it('“Heard from…”: the way and the answer read back, a stranger’s word passed on unchecked said as such', () => {
    const k = knowledgeOf({'track:hta-how-many:way': 'board', 'track:hta-how-many': 'pass-it-now'}, 'hta-how-many')!
    expect(k).toEqual({source: 'spectator', stage: 'reported', passed: 'now'})
    expect(heardFromKey(k)).toBe('story.know.from.spectator.passed')
    expect(knowledgeOf({'track:hta-how-many:way': 'board', 'track:hta-how-many': 'check-it'}, 'hta-how-many')!.stage).toBe('known')
    expect(knowledgeOf({}, 'hta-how-many')).toBeNull()
    for (const s of ['dads-radio', 'other-radio', 'spectator', 'spectator.passed', 'the-stand', 'tv']) all(`story.know.from.${s}`)
    for (const k2 of ['story.m.hta-how-many.a.dads-radio', 'story.s.hta-how-many.dads-radio', 'story.m.hta-how-many.c.check-it', 'story.m.hta-how-many.aftermath.checked', 'story.m.hta-how-many.aftermath.rumour']) all(k2)
  })
  it('the radio dial has an AUTO TUNE fallback: tried and never clear, the needle finds it; a part, never a fail', () => {
    const s = newAct('radio-dial', {seed: 7}) as Extract<ActState, {act: 'radio-dial'}>
    actInput(s, {k: 'down', p: {x: 0.05, y: 0.9}, t: 0}); actInput(s, {k: 'up', p: {x: 0.05, y: 0.9}, t: 0})
    for (let i = 0; i < (RADIO.autoAfterS + 8) * 20 && !s.done; i++) actStep(s, 0.05)
    expect(s.auto).toBe(true)
    expect(actWords(s).hint).toBe('story.act.radio-dial.hint.auto'); all('story.act.radio-dial.hint.auto')
    const r = actResult(s)
    expect(r.grade).toBe('part'); expect(r.flags['radio:auto-tune']).toBe(true); expect(r.flags['script:OPEN:station']).toBe('clear')
    // untouched, it is never tuned for him
    const idle = newAct('radio-dial', {seed: 7}) as Extract<ActState, {act: 'radio-dial'}>
    for (let i = 0; i < 46 * 20; i++) actStep(idle, 0.05)
    expect(idle.auto).toBeFalsy()
  })
  it('the night’s slate is a reel the manifest lists, and its files are on disk and small', () => {
    const man = JSON.parse(readFileSync('public/life/reels/manifest.json', 'utf8')) as Record<string, {ms: number; v?: boolean}>
    expect(man['night-hta-how-many']?.ms).toBeGreaterThan(0)
    // the inside route's tear (owner: "give it a clip"): its own reel before the live beat
    expect(man['gate-the-way-in']?.ms).toBeGreaterThan(0); expect(reelGate({phase: 'in', mission: 'the-way-in'})).toBe('gate-the-way-in'); expect(reelGate({phase: 'clock', mission: 'the-way-in'})).toBeNull()
    for (const f of ['gate-the-way-in.v.mp4', 'gate-the-way-in.v.webm', 'gate-the-way-in.jpg']) { expect(existsSync(`public/life/reels/${f}`), f).toBe(true); expect(readFileSync(`public/life/reels/${f}`).length).toBeLessThan(100_000) }
    for (const f of ['night-hta-how-many.v.mp4', 'night-hta-how-many.v.webm', 'night-hta-how-many.jpg']) { expect(existsSync(`public/life/reels/${f}`), f).toBe(true); expect(readFileSync(`public/life/reels/${f}`).length).toBeLessThan(200_000) }
    expect(existsSync('scripts/life/hyperframes/radio-night/index.html')).toBe(true)
  })
  it('12 May 1990 is the archive’s night: our score at the whistle, and the other ground only once it has reached him', () => {
    const nights = trackNights('hapoel-tel-aviv'), n = nights['hta-how-many']!
    expect(n.on).toBe('1990-05-12'); expect(n.match).toMatchObject({home: 'Hapoel Tel Aviv', away: 'Maccabi Ramat Amidar', homeGoals: 6, awayGoals: 0, us: 'home'})
    expect(n.match!.detail).toBeUndefined() // the source does not list every scorer with a minute: no goal on the clock
    expect(n.sources[0]!.url).toBe('https://sports.walla.co.il/item/3356277')
    // the other ground: nothing before the whistle reaches anyone; after it, through his source; the final it never gave is said
    expect(otherHeard('hta-how-many', 80, 'dads-radio')).toEqual([])
    expect(otherHeard('hta-how-many', WHISTLE, 'dads-radio')).toEqual([])
    const heard = otherHeard('hta-how-many', WHISTLE + 1, 'dads-radio')
    expect(heard.map(h => h.key)).toEqual(['story.know.other.scored', 'story.know.other.unknown'])
    expect(otherHeard('hta-how-many', WHISTLE + 4, 'spectator').every(h => h.stage === 'reported')).toBe(true)
    expect(otherHeard('hta-how-many', WHISTLE + 30, 'spectator', true).every(h => h.stage === 'known')).toBe(true)
    for (const k of ['story.know.stakes.level', 'story.know.ours.first-header', 'story.know.ours.seven-later', 'story.know.ours.sixth-stoppage', 'story.know.other.scored', 'story.know.other.final', 'story.know.other.unknown']) all(k)
  })
  it('every Hapoel night a pilot names is the archive’s row, score and scorers, read back from the master', () => {
    const master = JSON.parse(readFileSync('content/generated/match-master.json', 'utf8')) as {matches: {matchId: string; playedOn: {value: string}; score: {home: number; away: number} | null; scorers: {nameHe: string; minute: number | null}[]}[]}
    const pick = (id: string) => master.matches.find(x => x.matchId === id)!
    for (const [mission, id] of [['hta-how-many', 'm_61155c6b7dc0'], ['hta-two-gates', 'm_e2b4d94277c6']] as const) {
      const n = trackNights('hapoel-tel-aviv')[mission]!, row = pick(id)
      expect(n.factId, mission).toBe(`hapoel-tel-aviv:match-${id}`)
      expect(n.on, mission).toBe(row.playedOn.value)
      expect([n.match!.homeGoals, n.match!.awayGoals], mission).toEqual([row.score!.home, row.score!.away])
      expect((n.match!.detail?.scorers ?? []).map(x => x.minute), mission).toEqual(n.match!.detail ? row.scorers.map(x => x.minute) : [])
    }
    // the other 1990 fixture is the archive's own (filed under the same article), its score not recorded there either
    expect(pick('m_595dcc4e00c4').score).toBeNull()
  })
})

describe('Pilot C · his father’s end or his friends’ end', () => {
  const m = missionById('hta-two-gates')!
  it('two ways, two places on arrival, two sounds', () => {
    expect(m.approaches.map(a => a.id)).toEqual(['dads-gate', 'friends-gate'])
    const c = {choice: null, flags: {}, witness: null}
    const a = gateOnArrive('hta-two-gates', {...c, approach: 'dads-gate'})!, b = gateOnArrive('hta-two-gates', {...c, approach: 'friends-gate'})!
    expect([a.phase, b.phase]).toEqual(['dad-side', 'friends-side'])
    expect(GATE_BEATS[a.phase].press[0]![1]).not.toBe(GATE_BEATS[b.phase].press[0]![1])
    expect(GATE_BEATS[a.phase].bed).not.toBe(GATE_BEATS[b.phase].bed)
  })
  it('the Double remembers the end he stood at, and each line only one route can bring', () => {
    const at = (way: string) => CALLBACKS.filter(cb => cb.mission === 'hta-the-double' && cb.when({...newLife(), flags: flagsOf({'track:hta:two-ends': true, 'track:hta-two-gates:way': way})})).map(cb => cb.key)
    expect(at('dads-gate')).toContain('feel.cb.gate-dad'); expect(at('dads-gate')).not.toContain('feel.cb.gate-friends')
    expect(at('friends-gate')).toContain('feel.cb.gate-friends'); expect(at('friends-gate')).not.toContain('feel.cb.gate-dad')
    all('feel.cb.gate-dad'); all('feel.cb.gate-friends')
  })
  it('Gate 7 and Gate 5 are on the glass: the choice, the beats, the card and the Double (rule life-gate-numbers)', () => {
    expect(storyWord('story.m.hta-two-gates.a.dads-gate')).toContain('Gate 7'); expect(storyWord('story.m.hta-two-gates.a.friends-gate')).toContain('Gate 5')
    expect(gateOnArrive('hta-two-gates', {club: 'hapoel-tel-aviv', choice: null, flags: {}, witness: null, approach: 'friends-gate'})!.gate).toBe('5')
    expect(storyWord('feel.cb.gate-dad')).toContain('Gate 7'); expect(storyWord('feel.cb.gate-friends')).toContain('Gate 5')
    for (const k of Object.keys(en).filter(x => x.includes('hta-two-gates') || x.startsWith('cinema.gate.') || x.startsWith('feel.cb.gate-'))) all(k)
  })
  it('the derby of 19 April 1997 is its night, both goals on the clock as recorded', () => {
    const n = trackNights('hapoel-tel-aviv')['hta-two-gates']!
    expect(n.match).toMatchObject({home: 'Hapoel Tel Aviv', away: 'Maccabi Tel Aviv', homeGoals: 2, awayGoals: 1})
    expect(n.match!.detail!.scorers).toEqual([{name: 'Nissim Avitan', minute: 45}, {name: 'Sergey Pogodin', minute: 49}])
  })
})

describe('the Matchday Card: data over the one story writer, one commit per outcome', () => {
  const wayIn = missionById('the-way-in')!
  it('says where he stood and with whom, and how he knew', () => {
    expect(matchdayCardOf(wayIn, 'with-dad', {})).toEqual({where: 'inside', with: 'dad', knew: null})
    expect(matchdayCardOf(wayIn, 'short-cut', {[witnessFlag('the-way-in')]: 'late', 'stand:goal:the-way-in': 'late'})).toEqual({where: 'late', with: 'mate', knew: 'hood.knew.late'})
    expect(matchdayCardOf(wayIn, 'old-hand', {[witnessFlag('the-way-in')]: 'heard-outside'})!.where).toBe('outside')
    expect(matchdayCardOf(missionById('hta-how-many')!, 'dads-radio', {'track:hta-how-many:way': 'dads-radio'})).toEqual({where: 'inside', with: 'dad', knew: 'story.know.from.dads-radio'})
    expect(matchdayCardOf(missionById('hta-two-gates')!, 'friends-gate', {'track:hta-two-gates:way': 'friends-gate'})!.where).toBe('friends-side')
    expect(matchdayCardOf(missionById('six-short')!, 'crates', {})).toBeNull()
  })
  it('is committed once and never rewritten', () => {
    const s0 = {...newLife(), flags: flagsOf({})}
    const s1 = commitMatchday(s0, wayIn, 'with-dad')
    expect(s1.flags[mdFlag('the-way-in')]).toBe('inside|dad|')
    const s2 = commitMatchday({...s1, flags: {...s1.flags, [witnessFlag('the-way-in')]: 'late'}}, wayIn, 'short-cut')
    expect(s2.flags[mdFlag('the-way-in')]).toBe('inside|dad|')
    expect(matchdayCard(s2.flags, 'the-way-in')).toEqual({where: 'inside', with: 'dad', knew: null})
    expect(matchdayLines(s2.flags, 'the-way-in')).toEqual([{key: 'story.md.inside', who: 'dad'}])
    expect(matchdayLines(s2.flags, 'the-way-in', cardGate('hapoel-tel-aviv', 'the-way-in', s2.flags))[0]).toEqual({key: 'story.md.inside.g', who: 'dad', vars: {gate: '7'}})
    expect(cardGate('celtic', 'the-way-in', s2.flags)).toBeNull()
  })
  it('on the radio night the card says what was at stake, what reached him from the other ground and who scored, as one line each', () => {
    const f = flagsOf({'track:hta-how-many:way': 'dads-radio', 'track:hta-how-many': 'check-it', [mdFlag('hta-how-many')]: 'inside|dad|story.know.from.dads-radio'})
    const lines = matchdayLines(f, 'hta-how-many', '7')
    expect(lines.map(l => l.key)).toEqual(['story.md.inside.g', 'story.know.stakes.level', 'story.know.from.dads-radio', 'story.know.other.scored', 'story.know.other.unknown', 'story.know.ours.first-header', 'story.know.ours.seven-later', 'story.know.ours.sixth-stoppage'])
    const text = mdText(lines, l => storyWord(l.key, {...(l.vars ?? {}), who: 'Dad'}))
    expect(text).toHaveLength(3)
    expect(text[2]).toContain('Maurice Jano')
  })
  it('its words are in all three languages', () => {
    for (const w of ['inside', 'late', 'outside', 'dad-side', 'friends-side']) for (const g of ['', '.g']) { all(`story.md.${w}${g}`); all(`story.md.${w}${g}.alone`) }
  })
})
