/**
 * LIFE · the hood — the stuck audit (21.12.2026): nothing the player does or skips leaves the street held shut, a card
 * blank, a way's game unopened or the old life's hands in the new one. Pure where the logic is pure (the way's word at
 * accept, the save's places, the shell's refusals); the host's wiring is guarded at its source, as the other host guards.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {loadClub} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {hoodLevel} from '@/lib/life/hood/level'
import {storyLevel} from '@/lib/life/hood/story/play'
import {acceptJob, startHood, stepHood} from '@/lib/life/hood/run'
import {MISSIONS, missionById} from '@/lib/life/hood/story'
import {gameAfterTalk, wayAct, wordAct} from '@/lib/life/hood/story/way-acts'
import {initialShell, reduce, type Screen} from '@/lib/life/hood/shell'
import {SAVE_PLACES, parseSave} from '@/lib/life/hood/save'
import {VENUES} from '@/lib/life/hood/places/venue'

const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
const slOf = async (id: string) => { const club = await loadClub(id), pack = clubLife(club!.data); return storyLevel(hoodLevel({id, skin: pack.skin, cast: pack.cast} as never, 1)) }
/** he says yes standing beside the giver: the word acceptJob says for him, if any */
const saidAtAccept = (sl: Awaited<ReturnType<typeof slOf>>, key: string): string | null => {
  const [mid] = key.split('/'), plan = sl.plans[key]!, run = startHood(sl.level), g = sl.level.hood!.people.find(p => p.id === plan.job.giver)
  if (!g) return null
  run.sim.x = g.x + 0.4; run.sim.z = g.z
  const ev = acceptJob(run, mid, plan.job).find(e => e.k === 'say')
  return ev && ev.k === 'say' ? ev.key : null
}

describe('a way that starts with a word opens its game when the word is said at accept', () => {
  it('the-box / his-first: yes beside Dad says the first line, and the drawer opens', async () => {
    const sl = await slOf('hapoel-tel-aviv'), said = saidAtAccept(sl, 'the-box/his-first')
    expect(said).toBe('story.s.the-box.dad-first')
    expect(wayAct(missionById('the-box')!, 'his-first')).toMatchObject({act: 'drawer-pull', at: 0})
    expect(wordAct(missionById('the-box')!, 'his-first', said)).toBe('drawer-pull')
  }, 120_000)
  for (const id of ['hapoel-tel-aviv', 'olympiacos']) it(`${id}: no way whose game belongs to the word said at accept is left unopened`, async () => {
    const sl = await slOf(id), unopened: string[] = []
    let owed = 0
    for (const key of Object.keys(sl.plans)) {
      const said = saidAtAccept(sl, key); if (!said) continue
      const [mid, ap] = key.split('/'), m = missionById(mid!)!, ix = m.approaches.find(x => x.id === ap)!.steps.findIndex(s => s.do === 'talk' && s.say === said), wa = wayAct(m, ap!)
      if (!wa || wa.at !== ix) continue
      owed++
      if (wordAct(m, ap, said) !== wa.act || gameAfterTalk(m, ap, said) !== wa.act) unopened.push(key)
    }
    // (the audit found 111 such ways on each pilot club: every one of them now opens)
    expect(owed).toBeGreaterThan(50)
    expect(unopened).toEqual([])
  }, 300_000)
  it('a step’s words are said by the one they were written for, whoever stands nearer (seen 25.12.2026: Dad saying the mate’s line at the door)', async () => {
    const sl = await slOf('panathinaikos'), plan = sl.plans['wrong-shirt/inside-out']!, run = startHood(sl.level), all = sl.level.hood!.people, mate = all.find(p => p.id === 'mate')!, dad = all.find(p => p.id === 'dad')!
    const at = [mate.x, mate.z, dad.x, dad.z] as const, far = {x: mate.x + 60, z: mate.z}
    run.sim.x = far.x; run.sim.z = far.z; expect(acceptJob(run, 'wrong-shirt', plan.job).some(e => e.k === 'say')).toBe(false)
    const st = run.level.steps[run.sim.step]!; run.sim.x = st.x; run.sim.z = st.z; dad.x = st.x + 0.2; dad.z = st.z; mate.x = st.x + 1.6; mate.z = st.z
    const said = stepHood(run, {x: 0, z: 0, sprint: false, act: true}).filter(e => e.k === 'say'); [mate.x, mate.z, dad.x, dad.z] = at
    expect(said).toEqual([{k: 'say', who: 'mate', key: 'story.s.wrong-shirt.inside-out'}])
  }, 120_000)
  it('the host hands the word said at accept to the end of the talk, and the end of the talk opens it through wordAct', () => {
    expect(host).toMatch(/if \(a\.said\) \{[^\n]*\n[^\n]*\n\s*sayRef\.current = said \}/)
    expect(host).toMatch(/a = gameAfterTalk\(missionById\(mid!\) \?\? null, ap, say\); if \(a\) callFor\(a, mid!\)/) // it is asked for, and his yes opens it (rule life-the-story-calls)
    // gameAfterTalk is wordAct on every way but the one met at the ground (title-night.ts → arrivalLine)
    for (const m of MISSIONS) for (const a of m.approaches) for (const st of a.steps) if (st.do === 'talk' && !(m.id === 'hta-four-days' && a.id === 'the-steps'))
      expect(gameAfterTalk(m, a.id, st.say), `${m.id}/${a.id}`).toBe(wordAct(m, a.id, st.say))
  })
})

describe('a film never waits on a screen that refused it', () => {
  it('the shell refuses a film over a card, a panel or a missed decision (the premise of the guard)', () => {
    for (const at of ['story', 'pause', 'map', 'bag', 'missed', 'spray', 'title'] as Screen[]) { const s = {...initialShell, screen: at}; expect(reduce(s, {t: 'film'})).toBe(s) }
    for (const at of ['playing', 'cupboard', 'dialogue'] as Screen[]) expect(reduce({...initialShell, screen: at}, {t: 'film'}).screen).toBe('film')
  })
  it('a bridge asked off the street waits in the queue; a film waits for the street; a refused start leaves no film behind', () => {
    expect(host).toMatch(/if \(shellRef\.current\.screen !== 'playing' \|\| actOpen\.current\) \{ bridgeQ\.current\.unshift\(b\); return \}/)
    expect(host).toMatch(/if \(!filmCan\(\)\) \{ filmWait\.current\.push\(/)
    const start = host.slice(host.indexOf('const startFilm = useCallback'), host.indexOf('const playFilm = useCallback'))
    expect(start).toMatch(/if \(shellRef\.current\.screen === 'film'\) return\s+filmRef\.current = null/)
    expect(start).toMatch(/while \(filmWait\.current\.length && shellRef\.current\.screen === 'playing'\)/)
    // playFilm and playBridge turn the screen only through the guarded start
    for (const [from, to] of [['const playFilm = useCallback', 'const endFilm = useCallback'], ['const playBridge = useCallback', 'playBridgeRef.current = playBridge']] as const) {
      const body = host.slice(host.indexOf(from), host.indexOf(to))
      expect(body.length, from).toBeGreaterThan(200); expect(body, from).not.toMatch(/go\(\{t: 'film'\}\)/); expect(body, from).toMatch(/startFilm\(\)/) }
    // the last shot is started by playFilm, which waits for the street the closing card gives back
    expect(host).toMatch(/nextBeat\(\); window\.setTimeout\(\(\) => playFilm\('last-shot'/)
  })
})

describe('a new or continued life starts with empty hands', () => {
  it('freshRun lets go of the act, the drama, the bus, the car, the games, the cine and what the street showed once', () => {
    const fr = host.slice(host.indexOf('const freshRun = useCallback'), host.indexOf('const loadSave = useCallback'))
    for (const s of ['setAct(null)', 'dramaActRef.current = null', 'busRef.current = null', 'setBusView(null)', 'driving: false', 'gameRef.current = null', 'chantRef.current = null', 'breadRef.current = null', 'cineRef.current = false', 'gateRef.current.clear()', 'sightSeen.current.clear()', 'talksRef.current = {}', 'window.clearTimeout(timers.current.act)', 'window.clearTimeout(timers.current.bridge)', 'filmWait.current = []'])
      expect(fr, s).toContain(s)
  })
  it("a drama's act and bridge are timed through timers, cleared on the title", () => {
    expect(host).toMatch(/timers\.current\.act = window\.setTimeout\(\(\) => setAct\(o\.act\), 700\)/)
    expect(host).toMatch(/timers\.current\.bridge = window\.setTimeout\(\(\) => playBridge\(\{id: br\}\), 700\)/)
    expect(host).toMatch(/if \(shell\.screen === 'title'\) \{ window\.clearTimeout\(timers\.current\.act\); window\.clearTimeout\(timers\.current\.bridge\); filmWait\.current = \[\]/)
  })
  it('an act writes under the mission it opened in, even when the mission ended that frame', () => {
    expect(host).toMatch(/id = pl\.plan\?\.split\('\/'\)\[0\] \?\? actMission\.current/)
    expect(host).toMatch(/actMission\.current = askedAct \? playRef\.current\.plan\?\.split\('\/'\)\[0\] \?\? actMission\.current : null/)
  })
})

describe('every card has a way on', () => {
  it('Escape never skips a card answered with his hands (a gesture, the way home)', () => {
    expect(host).toMatch(/escHold\.current = beat\?\.k === 'gesture' \|\| wayHomeCard/)
    expect(host).toMatch(/else if \(!escHold\.current\) nextBeat\(\)/)
  })
  it('a card with nothing to draw goes on by itself', () => {
    expect(host).toMatch(/const storyBlank = screen === 'story'/)
    expect(host).toMatch(/useEffect\(\(\) => \{ if \(!storyBlank\) return; const t = window\.setTimeout\(\(\) => \{ if \(shellRef\.current\.screen === 'story'\) nextBeat\(\) \}, 0\)/)
    // every gesture id has its answer in gestureShows (an id with no card is blank and goes on)
    const gs = host.slice(host.indexOf('const gestureShows'), host.indexOf('const storyBlank'))
    for (const id of ['long-way', 'scene', 'caption', 'eye', 'trip', 'print', 'after-loss']) expect(gs, id).toContain(`'${id}'`)
  })
  it('"Later" on the two saves lets the next save ask again', () => {
    expect(host).toMatch(/onClose=\{\(\) => \{ setCloudFork\(null\); cloudHold\.current = false \}\} closeLabel=\{w\('hood\.fork\.later'\)\}/)
  })
  it('the street that cannot open offers Try again and Leave, in words', () => {
    // (Sorry.tsx since 26.12.2026: the way back opens the page anew)
    const err = readFileSync('components/clubs/life/hood/Sorry.tsx', 'utf8'); expect(host).toMatch(/<Sorry w=\{w\} why=\{error \? 'err'/)
    expect(err).toMatch(/life="hood-sorry-go">[^\n]*w\('hood\.sorry\.go'\)/)
    expect(err).toMatch(/hood-boot-leave">\{w\('hood\.boot\.leave'\)\}/)
    for (const lang of ['he', 'el']) { const j = JSON.parse(readFileSync(`lib/life/hood/i18n/${lang}.json`, 'utf8')) as Record<string, string>; expect(j['hood.sorry.go'], lang).toBeTruthy(); expect(j['hood.boot.leave'], lang).toBeTruthy() }
  })
})

describe('the save keeps every place a waypoint may name', () => {
  it('derived from the street and VENUES, never a hand copy', () => {
    for (const v of VENUES) expect(SAVE_PLACES).toContain(v)
    for (const p of ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground', 'hall', 'club-store', 'fanlife-store']) expect(SAVE_PLACES).toContain(p)
    expect(new Set(SAVE_PLACES).size).toBe(SAVE_PLACES.length)
    const raw = (waypoint: string) => JSON.stringify({v: 1, name: 'A', job: 'idle', step: 0, got: [], x: 0, z: 0, t: 0, waypoint, wear: true})
    expect(parseSave(raw('flat_luxury'))?.waypoint).toBe('flat_luxury')
    expect(parseSave(raw('nowhere'))?.waypoint).toBeNull()
  })
})
