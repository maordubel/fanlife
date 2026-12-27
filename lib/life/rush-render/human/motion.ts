import type {CastId} from './kit'
import type {Mien} from './castWear'

/**
 * How a person carries himself (owner, 17.12.2026: "people with weight, body language, walking, expression"):
 * which walk and which idle are his, how he holds his chest and chin, how far he leans into his walk, the swing of
 * his hips. Read from his temperament (castWear's mien), his body and, for the family's own people, the script.
 *
 * The walks are captured ones: LIFE's own CMU stride (`walk`), and the Universal Animation Library's casual and formal
 * walks and its jog (Quaternius, CC0; `ual_*`, `scripts/life/assets/ual-retarget.mjs`). A walk that has not arrived yet
 * is never waited for: the body walks LIFE's own stride until it comes.
 */
export type Motion = {
  walk: 'walk' | 'ual_walk' | 'ual_walk_formal' | 'cmu_stride'
  /** (the library's jog ran 14 cm off the ground on this skeleton and its stride could not be read: nobody runs it, 24.12.2026) */
  run: 'run' | 'cmu_run'
  idle: 'idle' | 'idle_2' | 'idle_3' | 'ual_idle_talk'
  /** forward lean of the trunk (radians, + forward) */
  lean: number
  /** chest: + open and back, − rounded */
  chest: number
  /** chin: + up, − down */
  chin: number
  /** the hips' turn with each step (radians at full stride) */
  swagger: number
  /** the stride a little longer (>1) or shorter (<1) than the body's own */
  stride: number
}

const BASE: Motion = {walk: 'walk', run: 'cmu_run', idle: 'idle', lean: 0, chest: 0, chin: 0, swagger: 0, stride: 1}

const MIEN: Record<Mien, Partial<Motion>> = {
  proud: {walk: 'ual_walk_formal', idle: 'idle_3', chest: 0.09, chin: 0.06, swagger: 0.04},
  stern: {walk: 'ual_walk_formal', idle: 'idle_3', chest: 0.05, chin: -0.02},
  warm: {walk: 'ual_walk', idle: 'ual_idle_talk', chin: 0.03, swagger: 0.05},
  kind: {walk: 'walk', idle: 'idle', lean: 0.03, chin: -0.02},
  tired: {walk: 'walk', idle: 'idle', lean: 0.09, chest: -0.08, chin: -0.07, stride: 0.9},
  eager: {walk: 'ual_walk', run: 'cmu_run', idle: 'idle_3', lean: 0.05, chin: 0.04, stride: 1.08},
  dry: {walk: 'walk', idle: 'idle_2', chest: 0.02},
  menace: {walk: 'ual_walk', idle: 'idle_3', chest: 0.07, chin: -0.06, swagger: 0.08},
  shy: {walk: 'walk', idle: 'idle', chest: -0.06, chin: -0.09, stride: 0.94},
  sly: {walk: 'ual_walk', idle: 'idle_2', chin: 0.02, swagger: 0.06},
  wry: {walk: 'ual_walk', idle: 'idle_2', chin: 0.03, swagger: 0.04},
  busy: {walk: 'ual_walk_formal', idle: 'idle', lean: 0.06, stride: 1.05},
  dreamy: {walk: 'walk', idle: 'idle_2', chin: 0.05, swagger: 0.02, stride: 0.95},
  cool: {walk: 'ual_walk', idle: 'idle_2', chest: 0.05, chin: 0.05, swagger: 0.07},
}

/** the body changes the gait, not only the size: the old shorten and stoop, the young run like the young */
const BODY: Partial<Record<CastId, Partial<Motion>>> = {
  grandfather: {lean: 0.07, chest: -0.04, stride: 0.88},
  grandmother: {lean: 0.06, chest: -0.04, stride: 0.88},
  teen: {},
  father_heavy: {swagger: 0.05, chest: -0.02, stride: 0.95},
}

/** the family's own people, from the script (Rafi leans in to listen, Kobi stands open, Batya worries, Ofir is all go) */
const CANON: Record<string, Partial<Motion>> = {
  'look-hta-kiosk': {walk: 'walk', idle: 'idle_2', lean: 0.05, chest: -0.03, swagger: 0.03, stride: 0.93},
  'look-hta-kobi': {walk: 'ual_walk', idle: 'idle_3', chest: 0.07, chin: 0.04, swagger: 0.04},
  'look-hta-neighbour': {walk: 'walk', idle: 'idle', lean: 0.03, chest: -0.04, chin: -0.03},
  'look-hta-ofir': {walk: 'ual_walk', run: 'cmu_run', lean: 0.04, stride: 1.06},
  'look-hta-amit': {walk: 'ual_walk', run: 'cmu_run', idle: 'idle_3', chest: 0.03},
  'look-hta-efi': {walk: 'ual_walk_formal', chest: 0.04},
  'look-hta-keren': {walk: 'ual_walk', idle: 'idle_2', chin: 0.03},
}

export function motionFor(o: {mien?: Mien; body?: CastId; look?: string}): Motion {
  const m: Motion = {...BASE}
  const add = (p?: Partial<Motion>) => { if (!p) return
    for (const k of ['walk', 'run', 'idle'] as const) if (p[k]) (m as Record<string, unknown>)[k] = p[k]
    for (const k of ['lean', 'chest', 'chin', 'swagger'] as const) if (p[k] != null) m[k] += p[k]!
    if (p.stride != null) m.stride *= p.stride }
  add(o.body ? BODY[o.body] : undefined)
  add(o.mien ? MIEN[o.mien] : undefined)
  const canon = o.look ? Object.entries(CANON).find(([k]) => o.look === k || o.look!.startsWith(k + '-'))?.[1] : undefined
  add(canon)
  return m
}

/** the player walks like someone who knows his own street (owner, 23.12.2026: natural, human, sure of himself, a body others
 *  admire). The library's casual walk was a small bounce on bent knees under an arched back, and played fast enough to keep
 *  up it looked like a puppet's. His steps are real people's now (kit.ts CMU_GAITS): a long open stride, the knee straight at
 *  the heel, the arms swinging from the shoulder; and running, an athlete's own run. The capture carries its own hips and
 *  shoulders, so only a posture is laid on it: the chest a little open, the chin a touch up (heroGait.ts) */
export function heroMotion(body?: CastId): Motion {
  const m = motionFor({body})
  return {...m, walk: 'cmu_stride', run: 'cmu_run', lean: m.lean, chest: m.chest + 0.025, chin: m.chin + 0.03, swagger: 0, stride: 1}
}
