/**
 * LIFE · the hood — THE TURNS THAT ARE FILMED FROM A ROW (rules life-the-turn-is-seen, life-the-answer-is-done, life-turns-by-family):
 * family-rows.ts says who and what, family-kit.ts films it, and here each mission gets its film and each of its answers its own.
 * Their ids are the missions' own; one name stands for all of them in the types, so every table of the films stays whole. Pure.
 */
import {LIES} from './places/home'
import type {Film, Shot} from './film'
import {actOf, answersOf, LEAVES, roomOf, turnOf, type Row} from './family-kit'
import {ECHO_ROWS} from './echo-rows'
import {END_ROWS} from './end-rows'
import {FAMILY} from './family-rows'
import {LOOK_AT, LOOK_ROWS} from './look-rows'
import {MOMENT_ROWS} from './moment-rows'
import {STAGED} from './speech/staged'

/** every one of them, to the compiler */
export type FamilyTurnId = 'turn-f-family'
export type FamilyAnswerId = 'turn-f-family/answer'
const PRE = 'turn-f-'
/** what is said of a match in the days after it (echo-rows.ts) is filmed the same way: `echo-<row>` */
const ECHOES: Readonly<Record<string, Row>> = Object.fromEntries(Object.entries(ECHO_ROWS as Readonly<Record<string, Row>>).map(([id, r]) => [`echo-${id}`, r]))
/** how a mission ended, the last thing said of it over what came of it (end-rows.ts), is filmed the same way: `end-<mission>` */
const ENDS: Readonly<Record<string, Row>> = Object.fromEntries(Object.entries(END_ROWS).map(([id, r]) => [`end-${id}`, {...r, replies: {}}]))
/** the small thing he does with his own hands at a chapter's last line (moment-rows.ts): `moment-<mission>` */
const MOMENTS: Readonly<Record<string, Row>> = Object.fromEntries(Object.entries(MOMENT_ROWS).map(([id, r]) => [`moment-${id}`, r]))
/** a thing in his hands while it is told (look-rows.ts): `look-<thing>`; the words are the conversation's own, under it */
const LOOKS: Readonly<Record<string, Row>> = Object.fromEntries(Object.entries(LOOK_ROWS).map(([id, r]) => [`look-${id}`, r]))
const ROWS: Readonly<Record<string, Row>> = {...(FAMILY as Readonly<Record<string, Row>>), ...ECHOES, ...ENDS, ...MOMENTS, ...LOOKS}
const isLookRow = (id: string): boolean => id in LOOKS
const isMomentRow = (id: string): boolean => id in MOMENTS
/** all of it is said by the one it is about */
const isEchoRow = (id: string): boolean => id in ECHOES || isMomentRow(id)
const isEndRow = (id: string): boolean => id in ENDS
const idOf = (mission: string) => `${PRE}${mission}` as FamilyTurnId
export const isFamily = (id: string | null | undefined): boolean => !!id && id.startsWith(PRE)
/** the captions of a turn: its beats where it is staged, else the one line, said in its own breaths over the whole picture */
const lines = (mission: string): readonly string[] => { if (isLookRow(mission)) return []; if (isMomentRow(mission)) return [`story.moment.${mission.slice(7)}.ask`]; if (isEchoRow(mission)) return [`story.match.${mission.replace('-', '.')}.say`]; if (isEndRow(mission)) return [`story.m.${mission.slice(4)}.aftermath`]; const line = `story.m.${mission}.c`, b = STAGED[line]?.map(q => q.key).filter((k): k is string => !!k); return b?.length ? b : [line] }
/** is the whole line said through the whole of its picture (family-says.ts) */
export const saidWhole = (id: string): boolean => isFamily(id) && !id.includes('/') && lines(id.slice(PRE.length)).length === 1 && !STAGED[`story.m.${id.slice(PRE.length)}.c`]
/** he is the one who speaks, all through it */
const talks = (s: Shot, from: number): Shot => ({...s, at: (k, g) => { const f = s.at(k, g); return {...f, hero: {...f.hero, pose: {...f.hero.pose, speak: 0}}, other: {...f.other, pose: {...f.other.pose, speak: k < from ? 0 : 0.7}}} }})
export const endSays = (mission: string): boolean => !!END_ROWS[mission] && !END_ROWS[mission]!.told
/** the first sentence is somebody's, over the first half of it; the second is told, and nobody's lips move under it */
const closing = (f: Film, says: boolean): Film => ({...f, shots: f.shots.map((s, i) => ({...s, at: (k, g) => { const p = s.at(k, g), own = says && (i + k) / f.shots.length < 0.42; return {...p, hero: {...p.hero, pose: {...p.hero.pose, speak: 0}}, other: {...p.other, pose: {...p.other.pose, speak: own ? 0.7 : 0}}} }}))})
export const FAMILY_FILMS: Readonly<Record<string, FamilyTurnId>> = Object.fromEntries(Object.keys(FAMILY).map(m => [m, idOf(m)]))
export const FAMILY_IDS: readonly FamilyTurnId[] = Object.keys(ROWS).map(idOf)
export const FAMILY_SHOTS = Object.fromEntries(Object.entries(ROWS).map(([m, r]) => { const f = turnOf(r, lines(m), isEndRow(m) || saidWhole(idOf(m)), isEndRow(m) ? endSays(m.slice(4)) ? 7.6 : 5.2 : undefined); return [idOf(m), isEchoRow(m) ? {...f, shots: f.shots.map(q => talks(q, 0))} : isEndRow(m) ? closing(f, endSays(m.slice(4))) : f] })) as unknown as Readonly<Record<FamilyTurnId, Film>>
export const FAMILY_ROOM = Object.fromEntries(Object.entries(ROWS).map(([m, r]) => [idOf(m), roomOf(r)])) as unknown as Readonly<Record<FamilyTurnId, number>>
export const FAMILY_ANSWERS = Object.fromEntries(Object.entries(ROWS).flatMap(([m, r]) => Object.entries(answersOf(r, lines(m).length)).map(([c, s]) => [`${idOf(m)}/${c}`, isEchoRow(m) ? talks({...s, caption: isMomentRow(m) ? lines(m)[0]!.replace(/ask$/, `${c}.say`) : lines(m)[0]!.replace(/say$/, `r${c}`)}, 0.12) : s]))) as unknown as Readonly<Record<FamilyAnswerId, Shot>>
export const rowOf = (id: string): Row | null => (isFamily(id) ? ROWS[id.slice(PRE.length).split('/')[0]!] ?? null : null)
/** may it be played in his own flat: the ones of the house, or whoever that scene brings there */
export const atHome = (id: string, place: string): boolean => { const r = rowOf(id); return !!r && (place === 'home' || r.who === null || /^(dad|mum|kid|girl)/.test(r.who)) }
/** is this answer one where he turns from the one it is about (he goes, he keeps it to himself): then the picture is his */
export const familyLeaves = (id: string): boolean => { const r = rowOf(id), c = id.split('/')[1], q = r && c ? r.replies[c] : undefined; return !!q && (LEAVES.has(actOf(q)) || r!.at === 'none') }
/** the picture of what somebody says about the match, and of what he answers (story/match-data.ts → ECHO) */
export const echoFilm = (row: string): FamilyTurnId | null => (`echo-${row}` in ECHOES ? idOf(`echo-${row}`) : null)
export const echoReply = (effect: string | null | undefined): FamilyAnswerId | null => { const [, , row, x] = effect?.startsWith('hood:match:') ? effect.split(':') : []; const f = row && x ? echoFilm(row) : null; return f ? `${f}/${x}` as FamilyAnswerId : null }
/** a chapter's last small act: the picture he is asked over, and the one of what he does (moment-rows.ts) */
export const momentFilm = (mission: string): FamilyTurnId | null => (isMomentRow(`moment-${mission}`) ? idOf(`moment-${mission}`) : null)
export const momentReply = (effect: string | null | undefined): FamilyAnswerId | null => { const [, , m, x] = effect?.startsWith('story:moment:') ? effect.split(':') : []; const f = m && x ? momentFilm(m) : null; return f ? `${f}/${x}` as FamilyAnswerId : null }
/** what he holds while a conversation about a thing is told */
export const lookFilm = (conv: string): FamilyTurnId | null => (LOOK_AT[conv] ? idOf(`look-${LOOK_AT[conv]}`) : null)
export const isLook = (id: string | null | undefined): boolean => !!id && isFamily(id) && isLookRow(id.slice(PRE.length))
/** what this picture is of lies before him: Dad's paper, open on the table of the flat (look/home.ts → dads-paper; places/home.ts → LIES). From too far away it is only told */
export const liesIn = (id: string, things: readonly {id: string; x0: number; z0: number; h: number}[], me: {x: number; z: number}, y: number): {x: number; y: number; z: number} | null | undefined => { if (rowOf(id)?.lens !== 'lies') return undefined
  const t = things.find(q => q.id === 'table'); return t && Math.hypot(t.x0 + LIES.x - me.x, t.z0 + LIES.z - me.z) < LIES.far ? {x: t.x0 + LIES.x, y: y + t.h + 0.01, z: t.z0 + LIES.z} : null }
/** is everything said in this picture said by the one it is about (his line, and what he says back) */
export const isEcho = (id: string | null | undefined): boolean => !!id && isFamily(id) && isEchoRow(id.slice(PRE.length).split('/')[0]!)
/** the picture a mission ends on (end-rows.ts); `endSays`: the last words of the one who asked are said in it as well */
export const endFilmOf = (mission: string): FamilyTurnId | null => (`end-${mission}` in ENDS ? idOf(`end-${mission}`) : null)
export const isEnd = (id: string | null | undefined): boolean => !!id && isFamily(id) && isEndRow(id.slice(PRE.length))
export const endOf = (id: string): string => id.slice(PRE.length + 4)
