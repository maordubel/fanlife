/**
 * LIFE · the hood — THE TURNS THAT ARE FILMED FROM A ROW (rules life-the-turn-is-seen, life-the-answer-is-done, life-turns-by-family):
 * family-rows.ts says who and what, family-kit.ts films it, and here each mission gets its film and each of its answers its own.
 * Their ids are the missions' own; one name stands for all of them in the types, so every table of the films stays whole. Pure.
 */
import type {Film, Shot} from './film'
import {actOf, answersOf, LEAVES, roomOf, turnOf, type Row} from './family-kit'
import {FAMILY} from './family-rows'
import {STAGED} from './speech/staged'

/** every one of them, to the compiler */
export type FamilyTurnId = 'turn-f-family'
export type FamilyAnswerId = 'turn-f-family/answer'
const PRE = 'turn-f-'
const ROWS = FAMILY as Readonly<Record<string, Row>>
const idOf = (mission: string) => `${PRE}${mission}` as FamilyTurnId
export const isFamily = (id: string | null | undefined): boolean => !!id && id.startsWith(PRE)
/** the captions of a turn: its beats where it is staged, else the one line, said in its own breaths over the whole picture */
const lines = (mission: string): readonly string[] => { const line = `story.m.${mission}.c`, b = STAGED[line]?.map(q => q.key).filter((k): k is string => !!k); return b?.length ? b : [line] }
/** is the whole line said through the whole of its picture (family-says.ts) */
export const saidWhole = (id: string): boolean => isFamily(id) && !id.includes('/') && lines(id.slice(PRE.length)).length === 1 && !STAGED[`story.m.${id.slice(PRE.length)}.c`]
export const FAMILY_FILMS: Readonly<Record<string, FamilyTurnId>> = Object.fromEntries(Object.keys(ROWS).map(m => [m, idOf(m)]))
export const FAMILY_IDS: readonly FamilyTurnId[] = Object.values(FAMILY_FILMS)
export const FAMILY_SHOTS = Object.fromEntries(Object.entries(ROWS).map(([m, r]) => [idOf(m), turnOf(r, lines(m), saidWhole(idOf(m)))])) as unknown as Readonly<Record<FamilyTurnId, Film>>
export const FAMILY_ROOM = Object.fromEntries(Object.entries(ROWS).map(([m, r]) => [idOf(m), roomOf(r)])) as unknown as Readonly<Record<FamilyTurnId, number>>
export const FAMILY_ANSWERS = Object.fromEntries(Object.entries(ROWS).flatMap(([m, r]) => Object.entries(answersOf(r, lines(m).length)).map(([c, s]) => [`${idOf(m)}/${c}`, s]))) as unknown as Readonly<Record<FamilyAnswerId, Shot>>
export const rowOf = (id: string): Row | null => (isFamily(id) ? ROWS[id.slice(PRE.length).split('/')[0]!] ?? null : null)
/** may it be played in his own flat: the ones of the house, or whoever that scene brings there */
export const atHome = (id: string, place: string): boolean => { const r = rowOf(id); return !!r && (place === 'home' || r.who === null || /^(dad|mum|kid|girl)/.test(r.who)) }
/** is this answer one where he turns from the one it is about (he goes, he keeps it to himself): then the picture is his */
export const familyLeaves = (id: string): boolean => { const r = rowOf(id), c = id.split('/')[1], q = r && c ? r.replies[c] : undefined; return !!q && (LEAVES.has(actOf(q)) || r!.at === 'none') }
