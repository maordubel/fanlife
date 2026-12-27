import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {BRIDGE_NEXT, bridgeKept, bridgeNote, AGE_FILM, askYear, BRIDGE_GAP, bridgeDue, bridgeForAge, yearFilm, filmSeen, filmWaiting, yearSeen, bridgesAlive, dayIndex, isMorningBridge, type BridgeAsk, type BridgeHere} from '@/lib/life/hood/film'
import {COMPANION, companionStart, companionStep, paceFrom} from '@/lib/life/hood/companion'
import {PACE} from '@/lib/life/hood/pace'
import {glassKey} from '@/lib/life/hood/playGlass'

const HERE: BridgeHere = {x: 0, z: 0, inGround: false, inRoom: false, morning: false, busy: false, since: 999}
const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')

describe('LIFE · QA round, 30.11.2026: the bridge queue, the glass and the one who walks with him', () => {
  it('the walk home outlives the story turning the day at full time, and is dropped a day later', () => {
    // asked on matchday (day 6) of week 3; `afterward()` turns the day to day 0 of week 4 in the same call
    const q: BridgeAsk[] = [{id: 'walk-home-won', out: true, until: dayIndex(3, 6) + 1}]
    expect(bridgesAlive(q, dayIndex(4, 0))).toHaveLength(1)
    expect(bridgesAlive(q, dayIndex(4, 1))).toHaveLength(0)
    // an age jump has no last day; a morning's bridge has only its own
    expect(bridgesAlive([{id: 'paper-press'}, {id: 'morning-after', until: dayIndex(4, 0)}], dayIndex(4, 1)).map(b => b.id)).toEqual(['paper-press'])
    expect(host).not.toMatch(/filter\(q => !q\.id\.startsWith\('walk-home'\)\)/)
  })
  it('a morning\'s bridge plays in his room in the morning, or waits and is never played elsewhere', () => {
    expect(isMorningBridge('morning-after')).toBe(true); expect(isMorningBridge('matchday-morning')).toBe(true); expect(isMorningBridge('paper-press')).toBe(false)
    for (const id of ['morning-after', 'matchday-morning'] as const) { const q: BridgeAsk[] = [{id}]
      expect(bridgeDue(q, {...HERE, inGround: true}), 'in the stand at night').toBe(-1)
      expect(bridgeDue(q, HERE), 'in the street at dusk').toBe(-1)
      expect(bridgeDue(q, {...HERE, inRoom: true}), 'in his room at night').toBe(-1)
      expect(bridgeDue(q, {...HERE, morning: true}), 'in the street in the morning').toBe(-1)
      expect(bridgeDue(q, {...HERE, inRoom: true, morning: true})).toBe(0) }
  })
  it('a street bridge waits for the open street, for its distance, for free hands and for a gap after the last film', () => {
    const q: BridgeAsk[] = [{id: 'walk-home-lost', out: true}]
    expect(bridgeDue(q, {...HERE, inGround: true})).toBe(-1); expect(bridgeDue(q, {...HERE, inRoom: true})).toBe(-1); expect(bridgeDue(q, HERE)).toBe(0)
    expect(bridgeDue(q, {...HERE, busy: true})).toBe(-1); expect(bridgeDue(q, {...HERE, since: BRIDGE_GAP - 1})).toBe(-1)
    // the film of his age is the turn of the year itself: before every other that waits, and at once
    const year: BridgeAsk[] = [{id: 'shirt-in-street', out: true}, {id: 'paper-press', out: true, ages: {from: 12, to: 13}}]
    expect(bridgeDue(year, {...HERE, since: 0})).toBe(1); expect(bridgeDue(year, {...HERE, inRoom: true})).toBe(-1); expect(bridgeDue(year, {...HERE, busy: true})).toBe(-1)
    // but he walks home from the chapter's last night at the age he lived it, and only then the year turns, with no gap
    const night: BridgeAsk[] = [year[0]!, year[1]!, {id: 'walk-home-won', out: true}]
    expect(bridgeDue(night, {...HERE, since: 0})).toBe(2); expect(bridgeDue(night.slice(0, 2), {...HERE, since: 0})).toBe(1)
    // on the glass the two are one sequence: the year opens as the walk ends, with no street between them
    expect(host).toMatch(/was\?\.startsWith\('walk-home'\) && shellRef\.current\.screen === 'playing'[^\n]*playBridgeRef\.current/)
    // one tap ends one film: the second tap, or a held Escape, never takes the film that has just opened
    expect(host).toContain('performance.now() - filmFrom.current >= 500'); expect(host).toContain('onSkip={skipFilm}'); expect(host).toMatch(/if \(!e\.repeat\) skipFilm\(\)/)
    // nobody walks up to him with the new year's news before its film
    expect(host).toMatch(/const free = playing_ [^\n]*!bridgeQ\.current\.some\(q => q\.ages \|\| q\.id\.startsWith\('walk-home'\)\)/)
    // nor under the title of the act: they set off as it leaves, and a talk or a game he opens himself takes the glass from it
    expect(host).toMatch(/const free = playing_ [^\n]*titled\(\) \?\? 0\) < TITLE_TAIL/)
    expect(host).toMatch(/titled\(\) \?\? 0\) === 0 && offerNow\(/)
    // spoken to by himself before that, the giver makes the same offer once
    expect(host).toMatch(/if \(wokeRef\.current && feelRef\.current\.pending && who === [^\n]+\) firstMade\(\)/)
    // and a "later" in a talk he opened himself is respected: nobody walks over with the same thing
    expect(host).toMatch(/if \(fm && fm\.giver === who\) \{ cameRef\.current\.add\('first'\)\.add\(fm\.id\)/)
    expect(host.match(/cinemaRef\.current\?\.untitle\(\)/g)).toHaveLength(2)
    // a life left between the two and taken up again wears its own age
    expect(host.match(/setPlay\(p\); muteInd\.current = false; stageRef\.current\?\.setAge\(p\.state\.age\)/g)).toHaveLength(2)
    const far: BridgeAsk[] = [{id: 'shirt-in-street', out: true, from: {x: 0, z: 0}, far: 9}, {id: 'paper-press', out: true}]
    expect(bridgeDue(far, HERE)).toBe(1); expect(bridgeDue(far, {...HERE, x: 9.5})).toBe(0)
  })
  it('the film of his year is in his save: a page loaded again still opens on it, once, and no life sees it twice', () => {
    const id = bridgeForAge(6, 7)!, one = askYear([], {id, ages: {from: 6, to: 7}, out: true}); expect(id).toMatch(/^paper-/)
    const flags: Record<string, unknown> = {[AGE_FILM]: one.flag}
    // the page went before it played: the same ask comes back with the life, for the age it was asked at and no other
    expect(filmWaiting(flags, 7)).toEqual({id, ages: {from: 6, to: 7}, out: true}); expect(filmWaiting(flags, 8)).toBeNull()
    // it has played or been skipped: nothing waits, and the save remembers it
    const after = {...flags, ...yearSeen(flags, id)}; expect(filmWaiting(after, 7)).toBeNull(); expect(filmSeen(after, id)).toBe(true); expect(filmWaiting({...after, [AGE_FILM]: one.flag}, 7)).toBeNull()
    // an old save, or a broken word in it, is a life with no film waiting
    for (const f of [{}, {[AGE_FILM]: 'nothing'}, {[AGE_FILM]: 'paper-one-short|7|7'}, {[AGE_FILM]: 'x|6|7'}, /* a save from before the 27 */ {[AGE_FILM]: 'age-jump|6|7'}, {[AGE_FILM]: 'same-scarf|6|7'}]) expect(filmWaiting(f, 7)).toBeNull()
    // two years that turned before he was back in the street: one film, the last one, from the age he was
    const two = askYear([{id: 'shirt-in-street', out: true}, one.ask], {id: 'paper-press', ages: {from: 7, to: 9}, out: true})
    expect(two.q.filter(b => b.ages)).toEqual([{id: 'paper-press', ages: {from: 6, to: 9}, out: true}]); expect(two.q).toHaveLength(2); expect(filmWaiting({[AGE_FILM]: two.flag}, 9)?.ages).toEqual({from: 6, to: 9})
    // a second year with no film of its own: the one that waits carries him all the way, and with none waiting there is none
    expect(yearFilm(one.q, null)).toBe(id); expect(yearFilm([], null)).toBeNull(); expect(yearFilm(one.q, 'paper-press')).toBe('paper-press')
    // and the host reads it when a life is loaded, and strikes it off when the film ends
    expect(host).toContain('filmWaiting(p.state.flags, p.state.age)'); expect(host).toContain('...yearSeen(cur.flags, was)')
  })
  it('Escape never leaves a glass: a number picks, and nothing else is the glass\'s key', () => {
    expect(glassKey('Escape', 3)).toBeNull(); expect(glassKey('Escape', 0)).toBeNull()
    expect(glassKey('Digit2', 3)).toEqual({pick: 1}); expect(glassKey('Digit4', 3)).toBeNull(); expect(glassKey('Digit1', 0)).toBeNull(); expect(glassKey('Space', 3)).toBeNull()
    const glass = readFileSync('components/clubs/life/hood/PlayGlass.tsx', 'utf8')
    expect(glass).not.toMatch(/'Escape'/); expect(glass).toMatch(/data-life="hood-play-leave" onClick=\{onLeave\}/)
  })
  it('a walk taken up again far from their door starts at his shoulder, not at their home', () => {
    const me = {x: 60, z: -40}, dad = {x: 2, z: 3}
    const beside = paceFrom(dad, me, PACE.far)
    expect(Math.hypot(beside.x - me.x, beside.z - me.z)).toBeLessThan(PACE.near); expect(Math.hypot(beside.x - me.x, beside.z - me.z)).toBeLessThan(PACE.lost)
    expect(paceFrom(dad, {x: 3, z: 4}, PACE.far)).toEqual(dad)
    expect(paceFrom(undefined, me, PACE.far)).toEqual(beside)
  })
  it('the companion\'s trail is the same array while they stand lost and he has not moved a crumb', () => {
    let c = companionStart({x: 0, z: 0})
    c = companionStep(c, 1 / 60, {x: 5, z: 0, sprinting: false}, 'dad', true)
    const again = companionStep(c, 1 / 60, {x: 5 + COMPANION.crumb / 4, z: 0, sprinting: false}, 'dad', true)
    expect(again.trail).toBe(c.trail)
    expect(companionStep(again, 1 / 60, {x: 5 + COMPANION.crumb * 2, z: 0, sprinting: false}, 'dad', true).trail).not.toBe(again.trail)
  })
  it('the host keeps the small promises: the still card is left by its screen, a held key is one press, the hold is dropped with the screen', () => {
    expect(host).toMatch(/if \(!filmRef\.current && shellRef\.current\.screen !== 'film'\) return/)
    expect(host).toMatch(/if \(!e\.repeat\) \{? ?act\.current = true/)
    expect(host).toMatch(/act\.current = false; pgHold\.current = false;/)
    expect(host, 'the lamp is lit in the evening').toMatch(/groundFull\(\{matchday: true, clock: clockRef\.current\}\) && playRef\.current\.state\.flags\['bridge:dial'\]/)
    expect(host).toMatch(/'bridge:dial'/); expect(host).toMatch(/'bridge:gate'/)
  })
  // owner, 25.12.2026: "no film twice, none at the wrong moment, always what he wears now, always his own save"
  it('one film never lies over another, or over the game in his hands, and what waits is in the save', () => {
    const q: BridgeAsk[] = [{id: 'new-day'}, {id: 'paper-press', ages: {from: 9, to: 10}, out: true}]
    expect(bridgeDue(q, {...HERE, inRoom: true, morning: true}), 'a morning at the new age, before the film that turns it').toBe(-1)
    expect(bridgeDue(q, HERE)).toBe(1)
    const kept = {[BRIDGE_NEXT]: bridgeNote({id: 'walk-home-won', out: true, until: 20})}
    expect(bridgeKept(kept, 20)).toEqual({id: 'walk-home-won', out: true, until: 20}); expect(bridgeKept(kept, 21), 'its day has gone').toBeNull(); expect(bridgeKept({}, 1)).toBeNull(); expect(bridgeKept({[BRIDGE_NEXT]: 'nothing|30'}, 1)).toBeNull()
    // the walk to the ground, and only then the ticket in his hand
    expect(host).toMatch(/if \(walk\) playFilm\(walk, inside\); else if \(due === 'film'\) playFilm\('first-arrival', inside\)/)
    // a goal and the kick-off wait for a game he is in; no kick-off in a morning; no second film at the barrier
    expect(host).toMatch(/fno % 10 === 0 && scr === 'playing' && !actOpen\.current [^\n]*Lv\.sent </)
    expect(host).toMatch(/!actOpen\.current && \(groundFull\(\{matchday: true, clock: clockRef\.current\}\) \|\| clockRef\.current % 1440 >= GATES_FILL && !!tonight\(\)\) && atBarrier/)
    // (on a chapter's own night the gate and the kick-off are one evening: between them he stands there nine seconds of play, rule life-football-is-the-spine)
    expect(host).toMatch(/filmEnd\.current >= BRIDGE_GAP \|\| gateAt\.current !== null\) playFilm\('kick-off', null, holdRef\.current\)/)
    expect(host).toMatch(/const gateFresh = \(\) => gateAt\.current !== null && \(runRef\.current\?\.sim\.t \?\? 0\) - gateAt\.current < 9/)
    // the film of a night wears what he wears in the street
    expect(host).toMatch(/mine = wearRefK\.current, on = wearRef\.current \|\| mine\?\.outfit\?\.parts\?\.top \? mine : null/)
    // the new age and the film that turns it are written in one save
    expect(host).toMatch(/\[AGE_FILM\]: askYear\(bridgeQ\.current[^\n]*\n\s*persist\(\)/)
  })
})
