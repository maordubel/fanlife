import {describe, expect, it} from 'vitest'
import {BEEN, notebookOf, placesBeen, tracksGiver} from '@/lib/life/hood/notebook'

const offer = (id: string, giver: string, place: string, day = 'any', kind = 'main') => ({mission: {id, giver, place, day, kind}})

describe('LIFE · a quest starts by the player\'s own act (lib/life/hood/notebook.ts)', () => {
  it('points the glass at the next giver only in the first minutes of a life, or when he chose to look for that person', () => {
    expect(tracksGiver({done: 0, looking: null, giver: 'dad'})).toBe(true)          // a new player is shown the first person once
    expect(tracksGiver({done: 1, looking: null, giver: 'kiosk'})).toBe(false)       // after a chapter: nothing is tracked for him
    expect(tracksGiver({done: 7, looking: 'kiosk', giver: 'kiosk'})).toBe(true)     // he marked him in the notebook
    expect(tracksGiver({done: 7, looking: 'mate', giver: 'kiosk'})).toBe(false)
    expect(tracksGiver({done: 0, looking: null, giver: null})).toBe(false)
  })
  it('lists who he has heard about, one line a person, and nothing while he has something on', () => {
    const n = notebookOf({offers: [offer('six-short', 'kiosk', 'kiosk'), offer('the-way-in', 'dad', 'ground', 'matchday'), offer('errand', 'kiosk', 'kiosk', 'any', 'side')], open: null, flags: {}, places: ['home', 'kiosk']})
    expect(n.heard.map(h => h.who)).toEqual(['kiosk', 'dad']); expect(n.heard[1]!.matchday).toBe(true); expect(n.promised).toBeNull()
    const busy = notebookOf({offers: [offer('six-short', 'kiosk', 'kiosk')], open: {title: 'Six Short', step: 'To the kiosk corner'}, flags: {}, places: []})
    expect(busy.heard).toEqual([]); expect(busy.promised?.title).toBe('Six Short')
  })
  it('keeps his places: only where he has been, in the street\'s order', () => {
    expect(placesBeen({[BEEN + 'school']: true, [BEEN + 'home']: true}, ['home', 'kiosk', 'school'])).toEqual(['home', 'school'])
    expect(notebookOf({offers: [], open: null, flags: {[BEEN + 'kiosk']: 1}, places: ['home', 'kiosk']}).places).toEqual(['kiosk'])
  })
})
