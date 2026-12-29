/**
 * LIFE · the hood — the screenplay's shared chapters (OPEN, F01–F12) and the eight early biographies, as missions of the
 * life (pure). A chapter is a side mission of every life, every club: offered at its own age, after the chapter before it,
 * first among the small jobs (`director.nextMissions`). Rules: life-story-watch (the loop), life-missed-it-and-retry.
 */
import {STAGES, type Mission, type StageId} from '../types'
import type {Challenge} from '../challenge/table'
import {CHAPTERS} from './chapters'
import {BIO_MISSIONS, BIO_ACTS} from './bio'
import {CHAPTERS_LATE} from './chapters-late'
import {FAMEND, FOUND, FOUND_ACTS, foundGate} from './found'
import {CARDS, CARD_MISSIONS, cardActAfterSay} from './cards'
import type {ActId, Chapter} from './types'
import {PATH_MISSIONS, pathActAfterSay} from './paths'
import {LOCAL_MISSIONS, LOCAL_CHALLENGES, localCloseWho} from './clubs'
import {SEASON_CHALLENGES} from './season'
import {MODULES, MODULE_NEEDS} from './modules'
import {ARCS} from './arcs'

export {CHAPTERS} from './chapters'
export {LOCALS, LOCAL_MISSIONS, localsOf, localOf, localAge, localBorn, bornAfter} from './clubs'
export {SEASON_ONE, episodeCue} from './season'
export {BIOS, BIO_MISSIONS, biosOf, leaningsOf, opensOf, bioFlag, leanFlag, bioMissionId, type BioId} from './bio'
export * from './types'
export {CARDS, CARD_MISSIONS, CARD_AFTER, cardOf, cardMission, actVariant, type Card} from './cards'
export {PATHS, PATH_SCENES, PATH_MISSIONS, pathByCode, pathOpen, pathProgress, pathRank, pathsOf, coveringToday, type PathDef, type PathScene, type PathRank} from './paths'

const stageAt = (age: number): StageId => (STAGES.find(x => age >= x.ages[0] && age <= x.ages[1]) ?? STAGES[STAGES.length - 1]!).id

export function chapterMission(c: Chapter): Mission {
  return {
    id: c.id, kind: 'side', stage: stageAt(c.age), age: c.age, giver: c.giver[1], place: c.place, day: c.day,
    ...(c.after ? {needs: {has: [`story:done:${c.after}`]}} : {}),
    approaches: c.ways.map(w => ({id: w.id, steps: w.steps, effects: [...(w.fx ?? [])], ...(w.needs ? {needs: w.needs} : {}), ...(w.stays ? {stays: true as const} : {})})),
    complication: {choices: c.turn.map(t => ({id: t.id, effects: t.fx ?? []}))}, ...(c.turnAfterGame ? {turnAfterGame: true as const} : {}),
    converge: c.converge, aftermath: c.aftermath, template: c.template ?? null, ...(c.lived ? {lived: c.lived, ...(c.lived.turn === 'whistle' ? {turnAtWhistle: true as const} : {})} : {}), episode: null, shared: c.scenes,
    ...(c.close ? {close: {choices: c.close.choices.map(t => ({id: t.id, effects: t.fx ?? []}))}} : {}),
    fail: c.fail === 'none' ? {kind: 'none', words: ''} : {kind: c.fail, words: `story.miss.${c.id}`, hint: `story.miss.${c.id}.hint`},
  }
}

/** a GOLD module (modules.ts): a chapter, with any condition of its own on top of the chapter before it */
function moduleMission(c: Chapter): Mission {
  const m = chapterMission(c), more = MODULE_NEEDS[c.id]
  return more ? {...m, needs: {...m.needs, has: [...(m.needs?.has ?? []), ...(more.has ?? [])], ...(more.not ? {not: more.not} : {})}} : m
}

export const SCRIPT_MISSIONS: readonly Mission[] = [...CHAPTERS.map(chapterMission), ...BIO_MISSIONS, ...CHAPTERS_LATE.map(chapterMission), ...CARD_MISSIONS, ...PATH_MISSIONS, ...LOCAL_MISSIONS, chapterMission(FAMEND), ...FOUND.map(c => foundGate(chapterMission(c))), ...MODULES.map(moduleMission), ...ARCS.map(chapterMission)]
/** the ways of the chapters that play as a challenge, by `mission/way` (merged into `challenge/table.ts`) */
export const SCRIPT_CHALLENGES: Readonly<Record<string, Challenge>> = {...Object.fromEntries([...CHAPTERS, ...CHAPTERS_LATE, ...CARDS, FAMEND, ...FOUND, ...MODULES].flatMap(c => c.ways.flatMap(w => w.challenge ? [[`${c.id}/${w.id}`, w.challenge]] : []))), ...LOCAL_CHALLENGES, ...SEASON_CHALLENGES}
const ACT_BY_SAY: ReadonlyMap<string, ActId> = new Map([...[...CHAPTERS, ...CHAPTERS_LATE, ...ARCS].flatMap(c => Object.entries(c.acts ?? {})), ...Object.entries(BIO_ACTS), ...Object.entries(FOUND_ACTS)])
/** a step's line that, once said, opens a real act (`lib/life/hood/acts`) */
export const actAfterSay = (say: string | null | undefined): ActId | null => (say ? ACT_BY_SAY.get(say) ?? cardActAfterSay(say) ?? pathActAfterSay(say) : null)
export const chapterOf = (id: string): Chapter | null => [...CHAPTERS, ...CHAPTERS_LATE, FAMEND, ...FOUND, ...MODULES, ...ARCS].find(c => c.id === id) ?? null
export {CHAPTERS_LATE} from './chapters-late'
export {FAMEND, FOUND, FOUND_CLUB, doorPerson, type DoorPerson} from './found'
/** who asks the last word of a chapter (a cast role; a role with no body is heard in narration) */
export const closeWho = (id: string) => chapterOf(id)?.close?.who ?? localCloseWho(id)
export {MODULES, MODULE_BY_SOURCE, UL_RECORD} from './modules'
