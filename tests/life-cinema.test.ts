/**
 * LIFE · CINEMA (rule life-cinema-layer): the game played as the screenplay book's film. The cuts are pure; this holds
 * them to the game: every act has a family, every spine chapter a number, every night slot a real mission, every word a
 * text, and the narrator's first person reads right.
 */
import {describe, expect, it} from 'vitest'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {LIFE_SPINE, LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {storyWord} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'
import {
  CHAPTERS, CUT_MS, FAMILIES, FILED_ACTS, NIGHT_KIND, actCut, chapterCut, chapterOf, cutMs, familyOf, firstPerson, flashCut, headCut, isSpeech, lostNight,
  meetCut, missionVoiceLines, reelAct, reelNight, reelReady, reelSrc, roadCut, stageCut, voCut, voiceId, voiceable,
} from '@/lib/life/hood/cinema'

const word = (k: string) => (k.startsWith('story.') ? storyWord(k, {mate: 'Ofir', kiosk: 'Rafi', neighbour: 'Batya', name: ''}) : hoodWord(k))

describe('LIFE · cinema · the narrator', () => {
  it('turns the story’s second person into his first person', () => {
    expect(firstPerson('You wear it to bed. Nobody tells you not to.')).toBe('I wear it to bed. Nobody tells me not to.')
    expect(firstPerson('By the gate, a kid looks you up and down.')).toBe('By the gate, a kid looks me up and down.')
    expect(firstPerson('It says you belong to something that votes.')).toBe('It says I belong to something that votes.')
    expect(firstPerson('Stelios kicked it, not you. Nobody saw.')).toBe('Stelios kicked it, not me. Nobody saw.')
    expect(firstPerson('Say it belongs to both of you')).toBe('Say it belongs to both of us')
    expect(firstPerson('An away day abroad, you and Dad.')).toBe('An away day abroad, Dad and I.')
    expect(firstPerson('He says “you are late” to your face.')).toBe('He says “you are late” to my face.')
  })
  it('never voices somebody else’s speech, a sound, or the name the player typed', () => {
    expect(isSpeech('“Did you see it?”')).toBe(true)
    expect(voCut('“Did you see it?”', null)).toBeNull()
    expect(voCut('The crossing is jammed.', null, {under5: true})).toBeNull()
    expect(voiceable('[The whistle]')).toBe(false)
    expect(voiceable('Maor walks home.', 'Maor')).toBe(false)
    const c = voCut('You come up the steps on your own feet.', null)
    expect(c && c.k === 'vo' && c.text).toBe('I come up the steps on my own feet.')
  })
  it('gives every line one id, the same in the browser and the build', () => {
    expect(voiceId('hero', 'A folded ticket.')).toBe(voiceId('hero', 'A folded ticket.'))
    expect(voiceId('hero', 'A folded ticket.')).not.toBe(voiceId('dad', 'A folded ticket.'))
    expect(voiceId('hero', 'It’s mine.')).toBe(voiceId('hero', "It's mine."))
  })
  it('reads every mission’s turn and aftermath in the first person, with no “you” left outside a quote', () => {
    let n = 0
    for (const m of LIFE_MISSIONS) for (const l of missionVoiceLines(m.id, word)) {
      n++
      expect(l.text.replace(/“[^”]*”/g, ''), m.id).not.toMatch(/\byou\b|\{[a-z]+\}/)
    }
    expect(n).toBeGreaterThan(500)
  })
})

describe('LIFE · cinema · the cuts', () => {
  it('files every act of the game in a family', () => {
    for (const a of ACTS) expect(FILED_ACTS, a).toContain(a)
    for (const f of FAMILIES) for (const d of ['in', 'out']) expect(hoodWord(`cinema.family.${f}.${d}`)).not.toBe(`cinema.family.${f}.${d}`)
    expect(familyOf('last-bus')).toBe('run'); expect(familyOf('radio-dial')).toBe('record'); expect(familyOf('nothing-filed')).toBe('hands')
    expect(actCut('coin-count', 'in')).toMatchObject({k: 'act', family: 'find', dir: 'in'})
  })
  it('numbers the spine’s chapters, a fork sharing its chapter', () => {
    expect(CHAPTERS).toBe(LIFE_SPINE.length)
    LIFE_SPINE.forEach((slot, i) => slot.forEach(id => expect(chapterOf(id), id).toBe(i + 1)))
    expect(chapterOf('the-end')).toBe(chapterOf('the-room'))
    expect(chapterCut('first-noise')).toMatchObject({k: 'chapter', n: 1})
    expect(chapterCut('kiosk-shift')).toBeNull()
    for (const slot of LIFE_SPINE) for (const id of slot) expect(storyWord(`story.m.${id}.title`), id).not.toBe(`story.m.${id}.title`)
  })
  it('meets each person once', () => {
    expect(meetCut('mate', new Set())).toMatchObject({k: 'meet', who: 'mate'})
    expect(meetCut('mate', new Set(['mate']))).toBeNull()
    expect(meetCut('amit', new Set())).toBeNull()
    for (const who of ['dad', 'mum', 'mate', 'kiosk', 'neighbour', 'elder']) expect(hoodWord(`cinema.meet.${who}`)).not.toBe(`cinema.meet.${who}`)
  })
  it('films the documentary inset after a chapter or a real night only, with the words of a lost night when it was lost', () => {
    const m = {id: 'first-noise', giver: 'dad'}
    expect(headCut(m, {spine: false, night: false, lost: false}, word)).toBeNull()
    const h = headCut(m, {spine: true, night: false, lost: false}, word)
    expect(h && h.k === 'head' && h.text).not.toMatch(/^cinema\./)
    const l = headCut({id: 'oly-dont-throw', giver: 'mate'}, {spine: false, night: true, lost: true}, word)
    expect(l && l.k === 'head' && l.line).toMatch(/^cinema\.loss\./)
    expect(lostNight({match: {homeGoals: 1, awayGoals: 4, us: 'home'}})).toBe(true)
    expect(lostNight({match: {homeGoals: 1, awayGoals: 6, us: 'away'}})).toBe(false)
    expect(lostNight(null)).toBe(false)
  })
  it('titles the acts of the life and the roads, and opens a life on its flashes', () => {
    for (const st of ['child', 'teen', 'young', 'adult'] as const) {
      const c = stageCut(st, word)
      expect(c.k === 'stage' && c.text.length).toBeGreaterThan(20)
      expect(hoodWord(`cinema.stage.${st}.title`)).not.toBe(`cinema.stage.${st}.title`)
    }
    expect(roadCut('The terrace')).toMatchObject({k: 'road', road: 'The terrace'})
    expect(flashCut('cold')).toMatchObject({k: 'flash', set: 'cold'})
    for (let i = 0; i < 6; i++) expect(hoodWord(`cinema.flash.${i}`)).not.toBe(`cinema.flash.${i}`)
  })
  it('keeps every cut short enough to stay out of the player’s way, and as long as its voice', () => {
    expect(Math.max(...Object.values(CUT_MS))).toBeLessThanOrEqual(6500)
    expect(CUT_MS.act).toBeLessThanOrEqual(1600)
    const v = voCut('A long line to say.', null)!
    expect(cutMs(v, 9)).toBe(9700)
    expect(cutMs(v, null)).toBe(CUT_MS.vo)
  })
})

describe('LIFE · cinema · the reels (the video chat’s transition films)', () => {
  it('names a slot for every night that stands on a match, and only on a real mission', () => {
    const ids = new Set(LIFE_MISSIONS.map(m => m.id))
    for (const id of Object.keys(NIGHT_KIND)) { expect(ids.has(id), id).toBe(true); expect(reelNight(id)).toBe(`night-${id}`) }
    expect(reelNight('first-noise')).toBeNull()
    expect(reelAct('teen')).toBe('act-teen')
  })
  it('plays a slot only when the manifest lists it, in the cut that fits the screen', () => {
    expect(reelReady(null, 'cold-open')).toBeNull()
    expect(reelReady({'cold-open': {ms: 0}}, 'cold-open')).toBeNull()
    const e = {ms: 6000, v: true, h: true}
    expect(reelReady({'cold-open': e}, 'cold-open')).toBe(e)
    expect(reelSrc('cold-open', e, true, true)?.src).toBe('/life/reels/cold-open.v.webm')
    expect(reelSrc('cold-open', e, false, false)?.src).toBe('/life/reels/cold-open.h.mp4')
    expect(reelSrc('cold-open', {ms: 6000, h: true}, true, true)?.src).toBe('/life/reels/cold-open.h.webm')
    expect(reelSrc('cold-open', {ms: 6000}, true, true)).toBeNull()
  })
})

describe('LIFE · cinema · every phrase once', () => {
  it('a narrator over a card is heard, not captioned a second time', () => {
    const c = voCut('You walk up to the wall.', null, {quiet: true})
    expect(c?.k === 'vo' && c.quiet).toBe(true)
    expect(c?.k === 'vo' && c.text).toBe('I walk up to the wall.')
    const loud = voCut('You walk up to the wall.', null)
    expect(loud?.k === 'vo' && loud.quiet).toBeFalsy()
  })
})
