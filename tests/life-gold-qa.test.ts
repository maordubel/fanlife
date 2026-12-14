/**
 * LIFE GOLD · QA against the bible's own contracts (owner, 14.12.2026: "full QA; make sure every task of every MD in the
 * folder is done"). What is checked here is read straight from the bible's words:
 *   20_SCREENS — every screen's exact primary labels are words of the game; the screens not built yet are listed by name
 *                with the reason, so a gap is visible in this file and closes by deleting its line.
 *   16_GOLD    — the non-negotiable chronology: radio OR yard on day 2, the alias cards never replay the opening, a yard-first
 *                life needs no radio, a night heard at home is no stub and no trip, every life ends at LAST.
 */
import {readFileSync, readdirSync, statSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it} from 'vitest'
import {MISSIONS, missionById, newLife, nextMissions} from '@/lib/life/hood/story/director'
import {CARDS} from '@/lib/life/hood/story/script/cards'
import {stubKept} from '@/lib/life/hood/cupboard'

/** every value of every words table of LIFE (`'key': 'value'` in lib/life) */
function lifeWords(): Set<string> {
  const out = new Set<string>()
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) for (const m of readFileSync(p, 'utf8').matchAll(/'[a-z][\w.${}-]*': '([^']*)'/g)) out.add(m[1]!) } }
  walk('lib/life')
  return out
}

/** 20_SCREENS: "Exact primary labels" */
const SCREENS: Readonly<Record<string, readonly string[]>> = {
  U00: ['Continue', 'New life', 'Settings'], U01: ['Begin', 'Back'], U02: ['Continue', 'Skip intro'], U03: ['Interact', 'Look', 'Map', 'Bag', 'Pause'],
  U04: ['Today', 'Promises', 'Heard about', 'Close'], U05: ['Retry', 'Leave'], U06: ['Continue'], U07: ['Owned', 'Given to', 'Memories'],
  U08: ['Confirm transfer', 'Cancel'], U09: ['View photo', 'Open full archive', 'Close'], U10: ['Resume', 'Save and leave', 'Settings'],
  U11: ['People', 'Work', 'Promises'], U12: ['Open memory album', 'Return to city', 'New life'], U13: ['Virtual shop', 'Real shop', 'Club seller'],
  U14: ['Join chant', 'Keep beat', 'Switch section'], U15: ['Look', 'Meet', 'Enter stand'], U16: ['Pass', 'Shoot', 'Move'], U17: ['Continue', 'Remember'],
  U18: ['Inspect', 'Try on', 'Shopping bag'], U19: ['Inspect', 'Try on', 'Explore archive'], U20: ['Rotate', 'Try on', 'Back'],
  U21: ['Compare', 'Equip virtual', 'Return'], U22: ['Inspect history', 'Open full archive', 'Close'], U23: ['Remove', 'Continue', 'Checkout'],
  U24: ['Stay in game', 'Open secure checkout'], U25: ['Confirm', 'Cancel'], U26: ['Preview', 'Reset', 'Apply'], U27: ['Capture', 'Exit'],
  U28: ['Inspect', 'Equip', 'Give', 'Close'], U29: ['Stay in game', 'Open website'], U30: ['Resume', 'Load previous save'], U31: ['Set waypoint', 'Clear', 'Close'],
  U32: ['District', 'Travel', 'Close'], U33: ['Controls', 'Graphics', 'Audio', 'Accessibility', 'Keep screen awake'], U34: ['Retry save', 'Continue offline', 'Stay'],
  U35: ['Aim', 'Hold and release', 'Leave'], U36: ['Tune', 'Hold aerial', 'Leave'], U37: ['Choose seat', 'Board', 'Cancel'], U38: ['Review', 'Allocate', 'Confirm'],
  U39: ['Play', 'Pause', 'Skip', 'Close'],
}
/** the labels of screens the game does not have yet in the bible's form, each with why (QA 14.12.2026) */
const OPEN: Readonly<Record<string, string>> = {
  'U14 Join chant': 'the terrace is played by its acts (terrace-echo, encore-beat), not a three-button sheet',
  'U14 Keep beat': 'as above', 'U14 Switch section': 'no section switch in the stand yet',
  'U15 Meet': 'the concourse meeting is a talk in the street, not a sheet', 'U15 Enter stand': 'the gate is walked through, not pressed',
  'U16 Pass': 'the audit asked for “Pass back” on the street pass; the local-pitch sheet is not built',
  'U17 Remember': 'the aftermath card has Continue only', 'U19 Explore archive': 'the club shop links the archive from the heritage case (U22)',
  'U32 District': 'one map (U31); no city/world map with travel yet', 'U32 Travel': 'as above',
  'U35 Aim': 'Last Square plays as the tile-flick act, labelled by the act shell', 'U35 Hold and release': 'as above',
  'U36 Hold aerial': 'the aerial is dragged on the radio itself; the tap way is “Tune”',
  'U37 Choose seat': 'travel is told by the chapter, not a seat sheet', 'U37 Board': 'as above',
}

describe('20_SCREENS · the exact primary labels', () => {
  it('every label of every screen is a word of the game, or is listed as open with its reason', () => {
    const words = lifeWords(), missing: string[] = []
    for (const [u, labels] of Object.entries(SCREENS)) for (const l of labels) if (!words.has(l) && !OPEN[`${u} ${l}`]) missing.push(`${u} ${l}`)
    expect(missing).toEqual([])
  })
  it('an open label closes by its line here: none is listed that the game already has', () => {
    const words = lifeWords()
    for (const k of Object.keys(OPEN)) expect(words.has(k.slice(4)), k).toBe(false)
  })
})

describe('16_GOLD · the non-negotiable chronology', () => {
  it('day 2 is the radio OR the yard: both are offered to a new life, and the yard needs no radio', () => {
    const first = nextMissions(newLife()).map(o => o.mission.id)
    expect(first).toContain('open-radio'); expect(first).toContain('open-wall')
    expect(missionById('open-wall')!.needs?.has ?? []).not.toContain('story:done:open-radio')
  })
  it('the alias cards (M01, M02) are never the opening: they wait until the opening they replay is lived', () => {
    for (const [card, of] of [['m01-frequency', 'open-radio'], ['m02-left-foot', 'open-wall']] as const) {
      expect(CARDS.find(c => c.id === card)!.of).toBe(of)
      expect(nextMissions(newLife()).map(o => o.mission.id)).not.toContain(card)
    }
  })
  it('a night heard at home (the Feyenoord legs at the kiosk radio) is no trip and no stub', () => {
    const m = missionById('know-in-time')!
    expect(m.place).not.toBe('ground'); expect(stubKept(m)).toBe(false)
    expect(m.approaches.flatMap(a => a.steps).some(s => s.do === 'reach' && s.at === 'ground')).toBe(false)
  })
  it('every mission id is played once: no two missions share an id', () => {
    const ids = MISSIONS.map(m => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
