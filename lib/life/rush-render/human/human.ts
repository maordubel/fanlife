/**
 * LIFE · the human figure — a real skinned person (the kit of `kit.ts`) behind the same door the code-built figure uses:
 * a `THREE.Group` that `pose(fig, state, t, dt)` drives (figure.ts hands over to `userData.human`). The stride is the
 * captured walk and run played by the distance covered (a planted foot stays planted), idle ↔ walk ↔ run and every
 * gesture cross-fade on the mixer, the face is ARKit units eased over time (seven moods, blinks, visemes while a line
 * is typed), the head and eyes go to whoever he is with inside soft limits, and a hand that has somewhere to be gets
 * there by two-bone IK. A `Troupe` is one stage's people: it shares materials, keeps only the nearest N skinned
 * (everybody else is the cheap figure in the same colours) and disposes what it made.
 */
import * as THREE from 'three'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {inkYosef} from './yosefR5'
import {farFigure, type Gesture, type Pose} from '../figure'
import {CAST_LITE, charNow, drawnBody, dropLooks, loadChar, loadLodBody, loadLook, lookNow, STAND_IN, type CastId, type CharAsset, type Layer, type LookRow} from './kit'
import {reachTwoBone} from './ik'
import {LAP, STEP_L, STEP_R} from './cloth'
import {mouthOf} from './mouth'
import {calm, HELD_FACE, MOOD_ROWS, speak, U, UNITS} from './face'
import {castWear, type Mien} from './castWear'
import {heroMotion, motionFor, type Motion} from './motion'
import {BIKE} from '../wheels'
import {carriesHeroGait, forgetCarriage, gaitBand, heroCarriage, newBand, type CarriageIn} from './heroGait'
import {leadKey, leads} from './leads'
import {signatures, signatureName, dressTop, openFront, openSleeves, stewardBib, wornDenim} from './signatures'
import {FACE_GEAR, makeAccessories, SHADES} from './accessories'
import {portrait, tailor} from './portrait'
import {builtAnatomy} from './fitCast'
import {detail, knit, surface} from './finish'
import {CLOTH_LIFT, lift, shadeSkin as applySkin} from './skin'
import {wornIn} from './wornEra'
import {inLens, lensHidden, lensHide} from '../lens'
import type {Neck} from '../../../kit/worn/record'
import {COVERED, fitFor, fitPiece, loadArms, loadJersey, longSleeved, underCollar, underSleeve} from './jersey'
import {HOLDS, emptyHands, type IdleKind} from '../../hood/streetWear'
import {skinnedNext} from './skinTier'
import {GESTURE_READ, gestureClip, idleStyle, idleSway, JEANS_LIFT, newOverlay, overlayPose, TINT_LIFT, type HandAt, type IdleStyle} from './bodyLanguage'
import {swapNow} from './swap'
import {FAR_BODY, farBodies} from './farBody'
import {redHeld} from './coat'
import {createTailor} from './dressOutfit'
import {eraOf} from '../../hood/portraits'
import {IN_HAND, type Outfit} from '../../wardrobe/types'
import {anatomyOf, SIDES, type Side} from './anatomy'
import {clothFloor} from './farBody'
import {cheerAim, fingers, guardArm, layOne, newArms, palmOf, partHands, remember, type Arms, type ArmWant} from './arms'
import {handsOf, SHAPES, type Shape, type ShapeName} from './fingers'
import {layHold, newHold, type HoldIn, type HoldName} from './holds'
import {newsprint, paintedParts} from './print'
import {readJoint, readRig, rigOf, type Rig} from './rig'
import {drape, frontOf, lieOn} from './scarfLie'
import {CLIP_HOLD, fingerHand, flatHand, handInHand, lapAim, onSkirt} from './settle'
import {cropOf, cropped, paintCrop, underOf} from './hairline'
import {evenSkin, faceOf, paintFace, tintSkin, toneSkin} from './faces'
const CAST_FRAME:Record<string,[number,number]>={
 'fan-azoulay':[1.105,1.165],shachor:[1.22,1.3],nico:[1.16,1.16],asaf:[1.13,1.09],
 'crowd-aliza':[1.12,1.17],'crowd-dudu':[1.16,1.21],'crowd-noam':[1.11,1.19],
 metuki:[1.07,1.1],'gur-katamin':[1.065,1.09],liron:[.91,.935],melamed:[.89,.9],
 soko:[.87,.91],dor:[.92,.91],veteran:[.91,.95], 'fan-erez-haifa':[.9,.94],
 'crowd-lior':[.89,.92],'neta-katamin':[.9,.93], 'crowd-inbal':[1.04,1.03],
}
import {shadeBeard} from './shadeBeard'
import {beardFor, groomFor, groomOf, hairBones, hairMaterial, phoneGroom} from './groom'
import {makeSwing, swing, type Swing} from './hairSwing'
import {newStance, stand, type Stance, seatFeet} from './stance'
import {GAZE, lookOn, newLook, type Face, type Look} from './gaze'
import {footGround, keptFloor, liftGround, newGround, SOLE, type FloorAt, type Ground} from './ground'
import {goToward, newToward, type Toward} from './toward'
import {ballsFor} from '../look/balls'

export type HumanOptions = {
  /** the top's colour (already through the colour policy), what multiplies the skin, the hair and the trousers */
  top: string; skin?: string; hair?: string; pants?: string
  /** how tall he stands, in metres (clamped to what the body can be) */
  height: number; child?: boolean
  scarf?: {p: string; s: string} | null; pack?: boolean; noBlob?: boolean
  /** 0 the player, 1 somebody with a name, 2 the street, 3 a face in the crowd */
  rank?: number
  /** what a named person is known to wear; the street's people are varied by the troupe instead (no twins) */
  sceneAccessories?: boolean
  wear?: {cap?: boolean; beanie?: boolean; beard?: boolean; glasses?: boolean; /** square frames instead of round */ square?: boolean; moustache?: boolean; /** the body's second haircut */ hair2?: boolean}
  /** at work at a gate: the steward's bib over his top, his cap on his head */
  steward?: boolean
  /** a person of the street seeded by who he is (hood/streetWear.ts): he keeps his face, his rhythm and what he wears on every
   *  visit, and `wear` above is his own (not the troupe's counter) */
  seed?: number
  /** how he stands when nothing else has his body (streetWear.ts IdleKind); his phase (0 … 1) and pace (≈0.8 … 1.2) through every loop */
  idle?: IdleKind; phase?: number; pace?: number
  /** his build: the body a little wider or narrower than its own (0.95 … 1.07) */
  build?: number
  /** the season's real shirt on the body (lib/life/hood/kitWear.ts): its strip on the second UV set, and the collar's colour */
  kitKey?: string; trim?: string
  /** the season's real shirt as a garment of its own (jersey.ts): the cut of its neck and its painted cloth. It takes the
   *  place of whatever top his look came in; until it has arrived he stands in a plain top of its colours */
  jersey?: {neck: Neck; tex: THREE.Texture} | null
  /** what he is dressed in (lib/life/wardrobe): the cut and colours of his top and trousers, and everything worn over them */
  outfit?: Outfit | null
  /** pieces this person never wears, whatever a look or the street hands him (the canon's: Rafi wears no cap, Ofir no glasses) */
  drop?: readonly string[]
  /** a cast-book person on a generic body: his id, so the body takes his own face (castWear.ts) */
  leadFallback?: string
  face?: string
  /** the playable hero (the stage's player, not the films' rank-0 people): he walks his own walk (heroGait.ts) */
  hero?: boolean
  /** the player's reduced-motion setting: his carriage keeps its posture and less of its sway (heroGait.ts) */
  reduced?: boolean
}
/** a short-sleeved top made for a body that came in long sleeves: the jersey's garment in the outfit's cloth */
type OwnShirt = {neck: Neck; who: string; outfit: Outfit}
type Act = {a: THREE.AnimationAction; w: number; want: number; once: boolean; manual: boolean; dur: number; on: boolean}
type Live = {sp: number; ph: number; yaw: number; yr: number; hy: number; hx: number; sx: number; sy: number; sac: number; blink: number; seed: number; fresh: boolean; seated?: boolean
  bend: number; ikR: number; ikL: number; gName: string; gT: number; face: Float32Array; kick: number
  /** his own way of standing (bodyLanguage.ts idleStyle), made once per body from a stable seed */
  style?: IdleStyle; styleCast?: string}
// Seconds per blink, speech accents per second, brow lift, head cant.
type Cadence = readonly [number, number, number, number]
const delivery: Record<Mien,Cadence> = {
  warm:[.18,1.14,.12,.038], stern:[.15,.84,.035,-.016], wry:[.16,1.03,.095,-.046],
  tired:[.23,.71,.05,.024], eager:[.13,1.53,.145,.042], dry:[.17,.92,.04,-.015],
  menace:[.19,.76,.024,-.028], shy:[.2,1.29,.078,.025], sly:[.15,1.1,.11,-.04],
  proud:[.16,.94,.068,.018], kind:[.19,1.01,.115,.034], busy:[.14,1.42,.09,-.02],
  dreamy:[.22,.81,.085,.044], cool:[.17,.9,.085,-.03],
}
export type Human = {
  updateYosef?: () => void
  /** the scene has given him nothing: he stands as somebody with empty hands stands (streetWear.ts emptyHands) */
  bare?: string
  tell?: readonly [number,number]
  cadence?: Cadence
  identity?: ReturnType<typeof portrait>
  /** his face is his own picture (faces.ts): his feelings are smaller (face.ts calm) */
  ownFace?: boolean
  /** how he carries himself: his walk, his idle, chest, chin, lean, the swing of his hips (motion.ts) */
  motion?: Motion
  root: THREE.Group; o: HumanOptions; cast: CastId; asset: CharAsset | null; model: THREE.Object3D | null; classic: THREE.Group | null; fallback: () => THREE.Group
  mixer: THREE.AnimationMixer | null; acts: Map<string, Act>; b: Record<string, THREE.Object3D>; qb: Record<string, THREE.Quaternion>; qi: Record<string, THREE.Quaternion>
  mem: {b: THREE.Object3D; base: THREE.Quaternion; last: THREE.Quaternion}[]; morph: {inf: number[]; i: number}[][]; /** a skirt on a lap (cloth.ts) */ lap: {inf: number[]; i: number; l: number; r: number}[]; mouth: THREE.Object3D[]; tails: THREE.Object3D[]; /** the stand-in's far tier, one merged mesh (`mergeFigure`) */ merged?: THREE.Mesh | null; /** what reads only up close (brows, lashes, eyes, mouth, catch-lights): off the camera's layer past FINE metres */ fine: THREE.Object3D[]; far: boolean; pack: THREE.Object3D | null; scarf: THREE.Object3D[]; blob: THREE.Object3D | null
  /** what his idle has in his hand (a phone, a paper, a camera) or bounces (a ball): one small mesh, posed after the arms */
  prop?: THREE.Mesh | null; /** a smoker's breath */ puff?: THREE.Sprite | null; /** a thing for an idle he was not dressed with (the player's own cigarette) */ give?: (idle: IdleKind) => void
  /** the weight his hair hangs on (hairSwing.ts) */ hair?: {bone: THREE.Bone; s: Swing} | null
  /** what he wears and carries over his clothes, one mesh (outfit.ts) */
  worn?: THREE.SkinnedMesh | null; /** the key his measures are kept under (dressOutfit.ts) */ sewn?: string; /** his left hand is full; he has a drum on him */ carries?: boolean; drum?: boolean
  /** his light body (`<asset>-lod1.glb`, ~4k triangles) on his own bones, drawn instead of the full one past LOD_BODY metres on a phone */
  lod?: THREE.SkinnedMesh | null; lodOn?: boolean
  /** his skeleton as the hands and feet see it, his two arms and his feet on the ground (rig.ts, arms.ts, stance.ts) */
  rig?: Rig | null; arms?: Arms; stance?: Stance; /** how he bends to what is further than his arm (toward.ts) */ toward?: Toward
  /** each sole on the ground under it (ground.ts), and the ground */ ground?: Ground; floor?: FloorAt
  /** whom he looks at (gaze.ts), himself as somebody to look at, and everybody there is */ look?: Look; self?: Face; faces?: readonly Face[]
  s: Live; /** the head bone's scale this body was given (`headScale`) */ headK?: number; skinned: boolean; /** when he was made, seconds (swap.ts `fresh`) */ madeAt?: number; /** when (seconds) he last changed between the skinned body and the stand-in */ tierAt?: number; /** since when he has been near the lens without his own body (DOLL_WAIT) */ dollAt?: number; dist: number; /** `dist` as the budget sees it (bodyOrder), and as the skinned tier does */ order?: number; tier?: number; /** he wears the far body now */ farOn?: boolean; tR: THREE.Vector3; tL: THREE.Vector3; scale: number; dead: boolean
}
export type Troupe = {
  make(cast: CastId, o: HumanOptions, fallback: () => THREE.Group): THREE.Group
  /** the same person in another body (the boy grows into a teenager and a man): the figure object stays, its model is rebuilt */
  recast(fig: THREE.Object3D, cast: CastId, o: Partial<HumanOptions>): void
  /** dress somebody in a LOOK (its face, hair and the clothes of its decade) when its file arrives; `null` gives him back the plain body */
  wear(fig: THREE.Object3D, look: LookRow | null): void
  /** who is drawn as a person this frame: the nearest `max` to the eye (the player and whoever speaks first); `cam` lets a
   *  waiting look be put on while he is out of the frame (swap.ts) */
  update(eye: THREE.Vector3, speaker?: THREE.Object3D | null, lens?: {reach: number; minRank: number; /** whoever the shot is on stays in it, however near the lens */ keep?: (who: THREE.Object3D) => boolean}, cam?: THREE.Camera): void
  /** the picture is behind the boot card (`true`, the start: a look goes on at once) or open (it waits for an unseen moment) */
  unseen(on: boolean): void
  /** his look is on its way, or waits for a moment nobody sees */
  coming(fig: THREE.Object3D): boolean
  /** a body of his own stands there, not the plain figure that keeps his place */
  here(fig: THREE.Object3D): boolean
  /** the lens cut: every look that is waiting goes on in this frame */
  cut(): void
  /** resolves when every look asked for so far (or only `fig`'s) has arrived or failed; the boot card's gate waits on it (arrivals.ts) */
  dressing(fig?: THREE.Object3D): Promise<void>
  /** the soft shadows under everybody: one instanced draw, the stage adds it to its scene */
  readonly shadows: THREE.InstancedMesh
  /** everybody past FAR_BODY metres who is not skinned: one instanced draw of the far body (farBody.ts), the stage adds it */
  readonly far: THREE.InstancedMesh
  count(): {made: number; skinned: number; far: number}
  /** every person the troupe made (the wet road's mirror keeps only the ones near him) */
  roots(): readonly THREE.Object3D[]
  dispose(): void
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u) }
/** a periodic beat of an idle (a glance at the watch, a point down the road): 0 … 1 over its share of a cycle of `every` seconds */
function idleBeat(tp: number, phase: number, every: number, share: number) { const f = (tp / every + phase) % 1; return smooth(0, share * 0.25, f) * (1 - smooth(share * 0.75, share, f)) }
/** an idle hand target on the body: metres on a 1.75 m man, scaled to him (`k`), in the root's frame (`sc` its scale) */
function onBody(root: THREE.Object3D, out: THREE.Vector3, k: number, sc: number, x: number, y: number, z: number) { return root.localToWorld(out.set(x * k / sc, y * k / sc, z * k / sc)) }
const REACH_R = new THREE.Vector3(), REACH_L = new THREE.Vector3(), REACHES: {l: THREE.Vector3 | null; r: THREE.Vector3 | null} = {l: null, r: null}
const LEG = new THREE.Vector3()
const PROC = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'eye_l', 'eye_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'clavicle_l', 'clavicle_r'] as const
/** bones turned by hand after the clips. The mixer only writes a bone when its own result changed, so each keeps what the
 *  clips last gave it (`base`) and what was left on it (`last`): a held pose is never turned twice. */
const HAND = [...PROC, 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'pelvis'] as const
/** the bones `turn` can turn: the hand-turned ones and the upper arms (the player's carriage, heroGait.ts) */
const TURNED = [...PROC, 'upperarm_l', 'upperarm_r', 'pelvis'] as const
/** the walk band's scratch, and what the player's carriage reads each frame (heroGait.ts) */
const BAND = newBand(), CIN: CarriageIn = {walk: 0, still: 0, t: 0, seed: 0, dt: 0, live: false, busy: false, on: false}
let turning: Human | null = null
const turnHero = (bone: string, x: number, y: number, z: number) => { if (turning) turn(turning, bone, x, y, z) }
/** past this many metres a face's brows, lashes, eyes, mouth and catch-lights are not drawn */
export const FINE = 16
// (`laugh_body` loops: a laugh held over a line is a laugh in bursts, not one laugh frozen at its end — bodyLanguage.ts)
const ONCE = new Set(['sit', 'crouch_to_child', 'hand_on_shoulder', 'hug', 'put_scarf_on', 'ruffle_hair', 'kick_ball'])
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler()
/** a shirt's cloth: a fine polyester knit, softer than a painted wall and duller than silk */
const JERSEY_CLOTH = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.74, metalness: 0})
const WHITE = new THREE.Color('#ffffff')
const REF_SKIN = new THREE.Color('#e6b48f')
/** one shared body was painted far darker than the rest: the skin the cast book gives a person is laid over the skin his body has, so he is as light as his picture (linear, of the other bodies' own) */
const BODY_SKIN: Readonly<Partial<Record<CastId, readonly [number, number, number]>>> = {father_heavy: [7.4, 13, 18]}
/** the same body's hands are painted three times lighter than its face, so a lift that is right for his face bleaches them: his hands and arms take one even skin instead of the picture */
const BODY_HANDS = new THREE.Color(0.48, 0.2, 0.105)
const DUMMY = new THREE.Object3D()
/** a little white in the colour's own (sRGB) terms: a lerp in linear light lifts a dark colour far more than it looks */
const tintLift = (c: THREE.Color, k: number) => c.convertLinearToSRGB().lerp(WHITE, k).convertSRGBToLinear()
const hsl = {h: 0, s: 0, l: 0}
/** a club's cloth: the more colour in it, the less white and light it takes (a bright red leaves the film tone map orange); a white shirt stays white */
const clothLift = (c: THREE.Color, k: number) => { const s = c.getHSL(hsl, THREE.SRGBColorSpace).s * (1 - Math.abs(2 * hsl.l - 1)); tintLift(c, k * (1 - s)).multiplyScalar(1 - 0.38 * s); const low = Math.min(c.r, c.g, c.b) * 0.5 * s; c.r -= low; c.g -= low; c.b -= low * 0.4
  return s > 0.5 ? redHeld(c) : c }
/** a stable number for a person who has no street seed (a named one): what he is made of, never Math.random, so he stands
 *  the same way on every visit */
function stableSeed(h: Human): number {
  if (h.o.seed !== undefined) return h.s.seed
  const k = [h.cast, h.o.face ?? '', h.o.leadFallback ?? '', h.o.top, h.o.hair ?? '', h.o.skin ?? '', h.o.pants ?? '', h.o.height.toFixed(2)].join('|')
  let x = 0x811c9dc5; for (let i = 0; i < k.length; i++) { x ^= k.charCodeAt(i); x = Math.imul(x, 0x01000193) }
  return ((x >>> 0) % 4000) / 100
}
/** the gesture layer's scratch: one overlay pose filled for whoever is posed, and the body being asked about its clips */
const OV = newOverlay()
let gAsset: CharAsset | null = null
const hasGestureClip = (c: string) => !!gAsset?.clip(c, ARMS.has(c) ? 'arms' : 'up')
/** a gesture's hand target in the world: metres on a 1.75 m body (or absolute metres for hand in hand) */
function gestureAt(h: Human, p: HandAt, abs: boolean, out: THREE.Vector3) {
  const sc = h.scale
  if (abs) h.root.localToWorld(out.set(p[0] / sc, p[1] / sc, p[2] / sc))
  else onBody(h.root, out, h.asset!.height * sc / 1.75, sc, p[0], p[1], p[2])
}
/** his idle style, made once per body (a recast makes it again) */
function styleOf(h: Human): IdleStyle {
  const S = h.s
  if (!S.style || S.styleCast !== h.cast) { const seed = stableSeed(h); S.style = idleStyle(seed, h.o.phase ?? seed % 1, h.cast); S.styleCast = h.cast }
  return S.style
}

export const humanOf = (fig: THREE.Object3D | null | undefined): Human | null => (fig?.userData as {human?: Human} | undefined)?.human ?? null
/** is a person's body drawn for him right now, his own or the far one? (whoever has neither is played by the instanced crowd: drawn
 *  both ways, a wooden doll stood round every man at the gate, 23.12.2026) */
export const isDrawn = (fig: THREE.Object3D): boolean => { const h = humanOf(fig); return !!h && ((h.skinned && !!h.model) || !!h.farOn) }
/** is this figure drawn as a skinned person right now (and not the cheap stand-in)? */
export const isSkinned = (fig: THREE.Object3D | null | undefined): boolean => { const h = humanOf(fig); return !!h && !!h.model && h.skinned }
/** a point on a person, in the world: where a hand, a scarf or a camera should go. Null when he is not a skinned human. */
export function humanPoint(fig: THREE.Object3D | null | undefined, what: 'head' | 'neck' | 'shoulderL' | 'shoulderR' | 'crown' | 'eyes', out: THREE.Vector3): THREE.Vector3 | null {
  const h = humanOf(fig); if (!h?.model || !h.skinned) return null
  const b = h.b
  if (what === 'head' || what === 'crown' || what === 'eyes') { b.head!.getWorldPosition(out); if (what === 'eyes') { b.eye_l!.getWorldPosition(out); b.eye_r!.getWorldPosition(v2); out.lerp(v2, 0.5) } else if (what === 'crown') out.y += 0.2 * h.scale * (h.asset!.height / 1.78) + 0.02; return out }
  if (what === 'neck') return b.neck_01!.getWorldPosition(out)
  return b[what === 'shoulderL' ? 'upperarm_l' : 'upperarm_r']!.getWorldPosition(out)
}

/**
 * The inside of a closed hand, in the world: its middle, and the way a stick held in it points (across the knuckles, the
 * thumb's side up). Read from the bones after the pose, so what he holds never floats beside him.
 */
const g1 = new THREE.Vector3(), g2 = new THREE.Vector3(), g3 = new THREE.Vector3(), g4 = new THREE.Vector3()
/** a palm, the crown of his head, a wrist, or the tip of his first finger: what a hand holds, what a head wears, what is wound round an arm */
export type GripAt = /** where the thumb and the first finger of his right hand meet */ 'tr' | /** his lips, and the way he faces */ 'm' | 'l' | 'r' | 'h' | 'n' | 'wl' | 'wr' | 'kl' | 'kr' | 'il' | 'ir'
export function humanGrip(fig: THREE.Object3D | null | undefined, side: GripAt, at: THREE.Vector3, axis: THREE.Vector3): boolean {
  const h = humanOf(fig); if (!h?.model || !h.skinned) return false
  if (side === 'm') { const rig = h.rig; if (!rig) return false; h.root.updateWorldMatrix(true, false); h.model.updateWorldMatrix(false, false); h.model.localToWorld(lips(rig, at)); h.b.head!.getWorldQuaternion(LIP_Q); axis.set(0, 0, 1).applyQuaternion(rig.j.head.q.clone().multiply(rig.A.q.head!.clone().invert())).transformDirection(h.model.matrixWorld); return true }
  if (side === 'tr') { const i = h.model.getObjectByName('index_03_r'), t = h.model.getObjectByName('thumb_03_r'), w = h.b.hand_r; if (!i || !t || !w) return false; h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true)
    i.getWorldPosition(at); t.getWorldPosition(axis); at.lerp(axis, 0.5); w.getWorldPosition(g1); axis.subVectors(at, g1).normalize(); at.addScaledVector(axis, 0.018 * h.scale); return true }
  // the crown of his head, and which way it is up: a hat goes where the head goes
  if (side === 'h') { const hd = h.b.head; if (!hd) return false; h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true); hd.getWorldPosition(at); axis.set(0, 1, 0); at.y += 0.115 * h.scale; return true }
  // the foot of his neck, over the shoulders, and the way his chest looks: what is laid round him goes with him (acts/wind.ts)
  if (side === 'n') { const nk = h.b.neck_01, sp = h.b.spine_03; if (!nk || !sp) return false; h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true); nk.getWorldPosition(at); axis.set(0, 0, 1).transformDirection(h.root.matrixWorld); return true }
  // a wrist: two fingers' width up the forearm, along the arm itself (a band aimed at where an elbow was once hung on his shoulder, 26.12.2026)
  if (side === 'wl' || side === 'wr') { const s = side === 'wl' ? 'l' : 'r', w = h.b[`hand_${s}`], e = h.model.getObjectByName(`lowerarm_${s}`); if (!w || !e) return false; h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true); w.getWorldPosition(at); e.getWorldPosition(axis).sub(at); if (axis.lengthSq() < 1e-8) return false; axis.normalize(); at.addScaledVector(axis, 0.022 * h.scale); return true }
  // the front of a knee, and the way it looks: what is torn there is on the leg, however tall he is and however he stands
  if (side === 'kl' || side === 'kr') { const c = h.b[side === 'kl' ? 'calf_l' : 'calf_r']; if (!c) return false; h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true); c.getWorldPosition(at); axis.set(0, 0, 1).transformDirection(h.root.matrixWorld); at.addScaledVector(axis, 0.07 * h.scale); return true }
  // the tip of his first finger, and the way it points: what he draws begins there
  if (side === 'il' || side === 'ir') { const s = side === 'il' ? 'l' : 'r', a = h.model.getObjectByName(`index_02_${s}`), b = h.model.getObjectByName(`index_03_${s}`); if (!a || !b) return false; h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true); b.getWorldPosition(at); axis.copy(at).sub(a.getWorldPosition(g1)); if (axis.lengthSq() < 1e-8) return false; axis.normalize(); at.addScaledVector(axis, 0.026 * h.scale); return true }
  const bone = (n: string) => h.model!.getObjectByName(`${n}_${side}`), wrist = h.b[`hand_${side}`], mid = bone('middle_01'), tip = bone('middle_03'), index = bone('index_01'), pinky = bone('pinky_01')
  if (!wrist || !mid || !tip || !index || !pinky) return false
  h.root.updateWorldMatrix(true, false); h.model.updateMatrixWorld(true)
  wrist.getWorldPosition(g1); mid.getWorldPosition(g2); tip.getWorldPosition(g3)
  // the fingers fold toward the palm: that is the side the thing lies on
  g4.subVectors(g2, g1).normalize(); g3.sub(g2); g3.addScaledVector(g4, -g3.dot(g4)); if (g3.lengthSq() > 1e-8) g3.normalize()
  at.copy(g1).lerp(g2, 0.92).addScaledVector(g3, 0.03)
  index.getWorldPosition(axis); axis.sub(pinky.getWorldPosition(g2)); if (axis.lengthSq() < 1e-8) return false
  axis.normalize(); return true
}

/**
 * The far tier of a stand-in (look round, 1.12.2026: three tiers of detail, a phone's calls under 500): the code-built
 * figure, as it stands, merged into ONE mesh with its parts' colours in the vertices. Eight to ten draws become one; it
 * does not move its arms, which nobody sees past MERGED_FROM metres. Its parts' maps are not carried (a far shirt is its colour).
 */
export const MERGED_FROM = 13
/** metres from the lens at which a phone asks for what a person wears: in the picture, and out of it (behind a door, round a corner);
 *  past `gone` for `rest` seconds he gives it back; no more than so many are read at once */
export const DUE = {seen: 60, behind: 30, gone: 130, rest: 40, atOnce: 2} as const
/** on a phone a person waiting for his skinned body wears the far body from here, metres: the jointed stand-in is a wooden
 *  doll, and it stood four steps from him at the gate on a matchday, where there are more people than bodies (23.12.2026) */
export const DOLL_TO = 2
/** near the lens nobody is a doll for the moments his own body needs (its file on the way, his place in the picture just given back by a cut): he is not there yet, and then he is himself.
 *  A smooth head in Rafi's hat stood behind the boy in the first picture of the packet film (30.12.2026). One whose body never comes is the doll after that. */
export const DOLL_WAIT = {near: 9, s: 5} as const
/** where the order of dressing changes for a person of the story, metres (`bodyOrder`) */
export const NAMED_AFTER = 12
/** on a phone somebody of the story (Dad waiting down the street) wears his own body, in his own clothes, this many metres
 *  further off than a passer-by does: from 43 m, on his light body past LOD_BODY */
export const NAMED_FURTHER = 20
/** how far outside the picture somebody is before he gives his body up to those inside it, metres */
export const UNSEEN_BY = 4
/** on a phone this many more people, past the full bodies, wear their light one (one draw, ~4k triangles): in a crowd at the gate
 *  the ninth in the picture stood three metres from the boy as a figure of a hundred triangles (24.12.2026) */
export const LIGHT_MORE = 4
/** what a person fills in the picture: the middle of him, metres round it */
const bodyReach = (height: number) => 0.75 + 0.6 * height / 1.75
/** who is dressed first when there are more people than bodies: the player and the spoken-to (below zero), then the nearest. A
 *  person of the story further than NAMED_AFTER comes just after those nearer than that and before the rest */
export const bodyOrder = (dist: number, named: boolean) => !named || dist < 0 || dist >= 1e8 ? dist : dist > NAMED_AFTER + 2 ? NAMED_AFTER + dist / 1e3 : Math.max(0, dist - 2)
/** past this many metres a phone draws a skinned person's light body (his asset's LOD1 on his own bones, ~4k triangles
 *  where the full body is ~25-30k); the near ones, whoever he talks to and the player keep the full body */
export const LOD_BODY = 12
/** on the terrace the full body is for whoever stands beside him: everybody past this wears the shape the steps wear (terracePeople.ts), and one full man weighs seven of them */
export const LOD_CROWD = 6
const mergedMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.82})
/**
 * The merged stand-in from the same figure built at the far figure's segments (figure.ts `farFigure`), posed and coloured
 * as `c` is (its nodes paired one for one): about 2.7k triangles where merging the close-up figure gave 19k. `null` when
 * the two do not pair (the caller merges `c` itself).
 */
export function mergeFar(make: () => THREE.Object3D, c: THREE.Object3D): THREE.Mesh | null {
  // a far figure that cannot be paired or merged is never an error in the frame: the caller merges the near one instead
  try { return mergeFarOf(make, c) } catch (e) { warnOnce('mergeFar', e); return null }
}
/** one warning per place a phone's lighter body failed (the review's transient "reading 'position'", 22.12.2026) */
const WARNED = new Set<string>()
export function warnOnce(where: string, e: unknown): void { if (WARNED.has(where)) return; WARNED.add(where); console.warn('[LIFE] lighter body skipped:', where, String((e as Error)?.stack ?? e).slice(0, 400)) }
function mergeFarOf(make: () => THREE.Object3D, c: THREE.Object3D): THREE.Mesh | null {
  const lo = farFigure(make)
  const a: THREE.Object3D[] = [], b: THREE.Object3D[] = []
  c.traverse(o => { a.push(o) }); lo.traverse(o => { b.push(o) })
  // (the far figure's shapes are figure.ts's shared cache: nothing of it is disposed here)
  if (a.length !== b.length || a.length < 2 || a.some((o, i) => o.type !== b[i]!.type)) return null
  for (let i = 0; i < a.length; i++) {
    const p = a[i]!, q = b[i]!
    q.position.copy(p.position); q.quaternion.copy(p.quaternion); q.scale.copy(p.scale); q.visible = p.visible
    if ((p as THREE.Mesh).isMesh) (q as THREE.Mesh).material = (p as THREE.Mesh).material
  }
  return mergeFigure(lo)
}

export function mergeFigure(fig: THREE.Object3D): THREE.Mesh | null {
  fig.updateMatrixWorld(true)
  const inv = fig.matrixWorld.clone().invert(), parts: THREE.BufferGeometry[] = [], rel = new THREE.Matrix4(), col = new THREE.Color()
  fig.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.visible || !m.geometry?.getAttribute('position')) return
    for (let p: THREE.Object3D | null = m; p && p !== fig; p = p.parent) if (!p.visible) return
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial | undefined
    if (!mat || mat.transparent) return
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    g.morphAttributes = {}
    rel.multiplyMatrices(inv, m.matrixWorld); g.applyMatrix4(rel)
    col.copy(mat.color ?? WHITE); if (mat.emissive && mat.emissiveIntensity) col.lerp(mat.emissive, Math.min(0.4, mat.emissiveIntensity * 0.4))
    const n = g.getAttribute('position').count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g); g = null as unknown as THREE.BufferGeometry
  })
  if (!parts.length) return null
  const geo = mergeGeometries(parts, false); parts.forEach(p => p.dispose())
  if (!geo) return null
  const out = new THREE.Mesh(geo, mergedMat); out.name = 'stand-in-far'; out.castShadow = false; out.userData.standIn = true
  return out
}

/** a troupe's people wear only what their street's year has (`wornEra.ts`); `year` is read when a body is dressed */
/** how high the soft shadow under a person lies: over the street's own ground (district.ts lays the pavement at 2 cm and the
 *  road at 3 cm; at 1.4 cm the shadow was under both and nobody ever saw it, 23.12.2026) */
export const FOOT_SHADOW = {street: 0.036, room: 0.014} as const

/** the scarf's loop: a flat knitted band (not a tube), cut into its club-coloured bars: two geometries, one per colour */
function scarfRing(keep: <T extends {dispose(): void}>(g: T) => T): {ring: THREE.BufferGeometry; ringB: THREE.BufferGeometry} {
  const N = 40, M = 8, whole = new THREE.TorusGeometry(0.86, 0.17, M, N).scale(1, 1, 2.1), ix = whole.index!, cut = (second: boolean) => {
    const g = whole.clone(), out: number[] = []; for (let f = 0; f < ix.count; f += 6) if (((f / 6) % N % 5 > 2) === second) for (let k = 0; k < 6; k++) out.push(ix.getX(f + k)); g.setIndex(out); return keep(g) }
  const r = {ring: cut(false), ringB: cut(true)}; whole.dispose(); return r
}
export function createTroupe(x: {/** the height of the ground at a point: each sole finds its own (ground.ts) */ ground?: FloorAt; /** he is among the people of a stand */ crowded?: () => boolean; expressive?: boolean; streetLight?: boolean; /** his own face and hair, where the street's light is not (a film; rule life-one-face-every-club) */ ownFaces?: boolean; max: number; lite: boolean; year?: () => number | null; /** the club's colour for a cloth that was drawn in red (colour.ts clubCloth): the same people wear every club */ cloth?: (hex: string) => string}): Troupe {
  const mats = new Map<string, THREE.Material>(), own: {dispose(): void}[] = [], all: Human[] = [], faces: Face[] = [], floor = x.ground ? keptFloor(x.ground, () => performance.now()) : undefined
  const keep = <T extends {dispose(): void}>(d: T) => { own.push(d); return d }
  const portraits = new Map<THREE.BufferGeometry, THREE.BufferGeometry>()
  const characterShapes=new Map<string,Map<THREE.BufferGeometry,THREE.BufferGeometry>>()
  const grooms = new Map<string, THREE.BufferGeometry>()
  const olderPortraits = new Map<THREE.BufferGeometry, THREE.BufferGeometry>()
  const period = (id:string) => {
    const y=x.year?.() ?? 1985
    if(id==='look-hta-kobi'||id==='look-hta-rachel')return eraOf('parent',y)
    if(/^look-hta-(efi|amit|ofir|keren)-adult$/.test(id))return eraOf('friend',y)
    return id==='look-hta-pogi-adult' ? eraOf('hero',y) : 0
  }
  const dressedAt=new WeakMap<Human,number>(), ownFace = !!(x.streetLight || x.ownFaces)
  let gone = false
  const shadeSkinAt = (m: THREE.MeshStandardMaterial, through = false) => applySkin(m, x.streetLight, through)
  const mat = (key: string, src: THREE.Material, edit: (m: THREE.MeshStandardMaterial) => void) => { let m = mats.get(key); if (!m) { m = src.clone(); m.name = src.name; edit(m as THREE.MeshStandardMaterial); mats.set(key, m) } return m }
  // shared small things: the scarf's cloth, a bag, a catch-light, the shadow under the feet
  const accessories=makeAccessories(keep,x.cloth)
  /** what an idle holds, put on him once: one small shared mesh (not on the body: it is placed at the hand in the world each frame) */
  const propOf = (h: Human, idle: IdleKind | null | undefined) => {
    const kind = idle === 'bounce' ? 'ball' : idle ? HOLDS[idle] : undefined; if (!kind || h.prop?.userData.kind === kind) return
    const mat = kind === 'ball' && h.o.face?.startsWith('bb-') ? props.basket : props.mat[kind]
    if (h.prop) { h.prop.geometry = props.geo[kind]; h.prop.material = mat }
    else { h.prop = new THREE.Mesh(props.geo[kind], mat); h.prop.name = 'idle-prop'; h.prop.castShadow = false; h.prop.visible = false; h.prop.scale.setScalar(1 / h.scale); h.root.add(h.prop) }
    h.prop.userData.kind = kind
    if (kind === 'cig' && !h.puff) { h.puff = new THREE.Sprite(props.smoke); h.puff.name = 'idle-smoke'; h.puff.visible = false; h.root.add(h.puff) }
  }
  const tailorOf = createTailor({lite: !!x.lite, keep, mat})
  const geo = {...scarfRing(keep), tail: keep(new THREE.BoxGeometry(1, 1, 0.2).translate(0, -0.5, 0)), /** the same strip and bar with joints, for the end that lies on his chest */ long: keep(new THREE.BoxGeometry(1, 1, 0.2, 1, 8, 1).translate(0, -0.5, 0)), bar: keep(new THREE.BoxGeometry(1, 1, 0.24, 1, 3, 1).translate(0, -0.5, 0)), pack: keep(new THREE.CapsuleGeometry(0.5, 0.5, 5, 12)), strap: keep(new THREE.TorusGeometry(1, 0.11, 5, 14, Math.PI * 1.15)),
    glint: keep(new THREE.SphereGeometry(1, 6, 5)), blob: keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2))}
  // what an idle holds (hood/streetWear.ts HOLDS): a mobile, a folded paper, a camera, the mate's ball — shared by everybody
  const props = {
    geo: {phone: keep(new THREE.BoxGeometry(0.058, 0.118, 0.016)), paper: keep(new THREE.BoxGeometry(0.29, 0.21, 0.008)), camera: keep(new THREE.BoxGeometry(0.13, 0.085, 0.075)), ball: ballsFor(keep, !!x.lite).geometry, cig: keep(cigarette()), bottle: keep(beerBottle())},
    mat: {phone: keep(new THREE.MeshStandardMaterial({color: '#2a2d33', roughness: 0.45})), paper: keep(new THREE.MeshStandardMaterial({color: '#efe8d8', map: keep(newsprint()), roughness: 0.95})), camera: keep(new THREE.MeshStandardMaterial({color: '#26262a', roughness: 0.55})), ball: ballsFor(keep, !!x.lite).material('school'), cig: keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.9})), bottle: keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.22}))},
    basket: keep(new THREE.MeshStandardMaterial({color: '#b5602c', roughness: 0.82})),
    smoke: keep(new THREE.SpriteMaterial({map: typeof document === 'undefined' ? null : keep(puff()), color: '#dfe2e6', transparent: true, opacity: 0.55, depthWrite: false})),
  }
  // Attach the fringe to the animated scarf tail without adding any draws per person.
  const weave = (body: THREE.BufferGeometry) => x.streetLight && !x.lite ? (() => {
    const tassels = Array.from({length: 10}, (_, i) =>
      new THREE.BoxGeometry(.061, .082 + .018 * (i % 3), .096).translate((i - 4.5) * .098, -1.032, 0))
    const strip = mergeGeometries([body, ...tassels])
    tassels.forEach(g => g.dispose())
    return strip ? keep(strip) : body
  })() : body
  const woven = weave(geo.tail), wovenLong = weave(geo.long)
  // the catch-light is a highlight, not a lamp: the day's lamps leave it alone (daylight.ts painted it dark glass by day — a black
  // dot in each eye at noon — and a glowing point after dark)
  const glintMat = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#fff4e2').multiplyScalar(1.0), toneMapped: false, transparent: true, opacity: 0.45, depthWrite: false})); glintMat.userData.dayFixed = true
  const packMat = keep(new THREE.MeshStandardMaterial({color: '#b98a56', roughness: 0.85, emissive: new THREE.Color('#b98a56'), emissiveIntensity: 0.12})), strapMat = keep(new THREE.MeshStandardMaterial({color: '#7a5a3a', roughness: 0.85, emissive: new THREE.Color('#7a5a3a'), emissiveIntensity: 0.1}))
  if (x.streetLight) {
    detail(packMat, x.lite, 'leather')
    detail(strapMat, x.lite, 'leather')
  }
  let blobMat: THREE.MeshBasicMaterial | null = null
  // the soft shadow under every person (lite draws no shadow maps: without it the street's people float). One instanced
  // draw for the whole troupe, packed each frame (`update`): a skinned body, its stand-in and its far merged tier alike.
  const blob = () => { if (!blobMat) { const tex = typeof document === 'undefined' ? null : (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); if (!g) return null; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); if (x.streetLight) for (const [at, a] of [[0, .95], [.3, .78], [.55, .4], [.8, .12]] as const) r.addColorStop(at, `rgba(0,0,0,${a})`); else { r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.45, 'rgba(0,0,0,.36)') } r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return keep(new THREE.CanvasTexture(c)) })()
    blobMat = keep(new THREE.MeshBasicMaterial({map: tex, color: tex ? '#ffffff' : '#000000', transparent: true, depthWrite: false, opacity: tex ? 0.7 : 0.25, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -6})); blobMat.userData.dayFixed = true } return blobMat }
  const SHADOW_CAP = 96
  // on a phone (a desk keeps the merged stand-in it had: `farFrom` is never reached there),
  // past FAR_BODY metres a person who is not skinned is the far body (about a hundred triangles, one draw for all of them):
  // the merged stand-in he wore there was ~22k triangles a person (look round, 22.12.2026: the phone's frame budget)
  const farPool = farBodies(SHADOW_CAP), farFrom = x.lite ? FAR_BODY.lite : Infinity, farTop = new WeakMap<Human, {hex: string; c: THREE.Color}>(), fq = new THREE.Quaternion(), fe = new THREE.Euler()
  const topOf = (h: Human) => { let t = farTop.get(h); if (!t || t.hex !== h.o.top) { t = {hex: h.o.top, c: new THREE.Color(h.o.top)}; farTop.set(h, t) } return t.c }
  const shadows = new THREE.InstancedMesh(geo.blob, blob(), SHADOW_CAP); shadows.name = 'people-shadows'; shadows.count = 0; shadows.frustumCulled = false; shadows.renderOrder = 1; shadows.userData.dayFixed = true
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const sq = new THREE.Quaternion(), ss = new THREE.Vector3(), sp = new THREE.Vector3(), sm = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0)
  const scarfMats = new Map<string, THREE.Material>()
  // a club scarf: the club's colour with bars of its second, a small fixed lift so it keeps its colour at dusk (skin.ts).
  // Lifted in the colour's own sRGB: in linear light the same twelve parts of white made a red scarf salmon (23.12.2026).
  // Never the pure hue: a fully saturated colour goes out of gamut under the film tone map and the grade turns it black.
  const scarfMat = (c: string) => { let m = scarfMats.get(c); if (!m) { const soft = clothLift(new THREE.Color(c), 0.12); m = keep(lift(new THREE.MeshStandardMaterial({color: soft, roughness: 0.95, emissive: soft.clone()}), CLOTH_LIFT)); if (x.streetLight) detail(m as THREE.MeshStandardMaterial, x.lite, 'cloth'); scarfMats.set(c, m) } return m }

  // the street's people in one body are told apart: a second hairstyle, a cap or a beanie, glasses, a moustache or a beard
  const seen = new Map<string, number>()
  function wearOf(h: Human, a: CharAsset): Set<string> {
    const out = wearAll(h, a), y = x.year?.() ?? null
    if(h.o.face && !h.o.sceneAccessories)for(const item of [...out])if(/^Acc_(glasses|cap|beanie|apron|backpack)/.test(item))out.delete(item)
    if(a.id==='look-hta-neighbour')out.delete('Acc_glasses_round')
    // an outfit says what is on his head; his own face (moustache, beard, glasses) stays his
    if (h.o.outfit) { for (const w of [...out]) if ((h.o.outfit.only ? h.o.outfit.hat && /^Acc_(cap|beanie)/.test(w) : /^Acc_(cap|beanie|backpack|apron)/.test(w))) out.delete(w) }
    for (const w of out) if (!wornIn(w, y) || h.o.drop?.includes(w)) out.delete(w)
    return out
  }
  function wearAll(h: Human, a: CharAsset): Set<string> {
    const o = h.o, adult = !o.child && a.id !== 'teen', out = new Set<string>()
    // a look is dressed already: its moustache, its cap, its apron, its glasses
    // (the boy's look was drawn with a school bag: he carries none unless this body is asked to — `pack`, age.ts)
    if (a.look) { for (const w of a.look.wear) if (w !== 'Acc_backpack' || o.pack) out.add(w); return out }
    if ((o.rank ?? 2) <= 1 || o.seed !== undefined) {
      if (o.wear?.cap) out.add('Acc_cap_flat')
      else if (o.wear?.beanie) out.add('Acc_beanie')
      if (o.wear?.glasses) out.add(o.wear.square ? 'Acc_glasses_square' : 'Acc_glasses_round')
      if (o.wear?.beard && adult) out.add('Acc_beard')
      else if (o.wear?.moustache && adult) out.add('Acc_moustache')
      if (o.wear?.hair2 && adult) out.add('Hair2')
      return out
    }
    const k = seen.get(a.id) ?? 0; seen.set(a.id, k + 1)
    if (adult && k % 2 === 1) out.add('Hair2')
    const hat = k % 5 === 2 ? 'Acc_cap_flat' : k % 5 === 4 ? 'Acc_beanie' : null
    if (hat) out.add(hat)
    if (k % 7 === 3) out.add('Acc_glasses_round'); else if (k % 7 === 5) out.add('Acc_glasses_square')
    if (adult && (a.id.startsWith('father') || a.id === 'grandfather')) { if (k % 4 === 1) out.add('Acc_moustache'); else if (k % 4 === 3) out.add('Acc_beard') }
    return out
  }
  function heroHi(h: Human, cast: CastId, id: CastId) {
    loadChar(id, true).then(a => { if (!a.hi || gone || h.dead || h.cast !== cast || looks.has(h) || h.asset?.hi) return; strip(h); build(h, a) }, () => undefined)
  }
  function build(h: Human, a: CharAsset): void {
    forgetCarriage(h)
    if (gone || h.dead) return
    // the high tier shares a body's id but not its pictures: its materials are cached apart, and its skin lets light through
    const aid = a.hi ? a.id + '+hi' : a.id
    const shadeSkin = (m: THREE.MeshStandardMaterial) => shadeSkinAt(m, !!a.hi)
    const o = h.o, model = SkeletonUtils.clone(a.scene)
    const era=period(a.id), mature=era>=2
    dressedAt.set(h,era)
    let geometryCache=mature ? olderPortraits : portraits
    const groom=ownFace ? groomOf(!a.look && o.face ? 'cast:' + o.face : a.id, era) : null, face=ownFace ? a.look ? faceOf(a.id, era) : o.face ? faceOf('cast:' + o.face, 0) : null : null
    const shaved=ownFace ? cropOf(a.id, mature) : null, crop=groom ? {...groom.line, stubble: shaved?.stubble ?? groom.line.stubble} : shaved ?? (ownFace ? underOf(a.id) : null)
    const fallback=x.streetLight && !a.look ? o.leadFallback : undefined
    const portraitId=fallback ?? a.id
    const lead=ownFace ? leads[leadKey(portraitId)] : undefined
    if(a.look?.rig || fallback){
      geometryCache=characterShapes.get(portraitId) ?? new Map()
      characterShapes.set(portraitId,geometryCache)
    }
    const own = o.face && !a.look ? 'cast:' + o.face : null
    const who = ownFace ? (lead ? leadKey(portraitId) : a.look ? signatureName(a.id) : o.face) : undefined
    const signature = who ? signatures[who] : undefined
    h.tell = signature ? [UNITS.indexOf(signature[0]),signature[1]] : undefined
    if (own) { geometryCache = characterShapes.get(own) ?? new Map(); characterShapes.set(own, geometryCache) }
    if (face) { const k = 'face:' + face; geometryCache = characterShapes.get(k) ?? new Map(); characterShapes.set(k, geometryCache) }
    h.ownFace = !!face
    h.identity = ownFace || a.look || own ? portrait(model, own ?? portraitId, geometryCache, mature, ownFace, face, era) : undefined
    // his body language: a cast person's from his temperament, the family's from the script, the street's varied, the player's sure of himself (motion.heroMotion)
    { const rank = o.rank ?? 2, street: Mien[] = ['warm', 'kind', 'dry', 'tired', 'eager', 'sly', 'busy', 'dreamy', 'proud', 'shy']
      const mien = lead ? lead.mien : who && castWear(who) ? castWear(who)?.mien : o.face ? castWear(o.face)?.mien : rank >= 2 ? street[Math.floor(h.s.seed * 7.3) % street.length] : undefined
      h.cadence = x.expressive && mien ? delivery[mien] : undefined
      h.motion = rank === 0 ? heroMotion(h.cast) : motionFor({mien, body: h.cast, look: a.look ? a.id : undefined}) }
    { const wear = wearOf(h, a), hat = wear.has('Acc_cap_flat') || wear.has('Acc_beanie') || !!o.outfit?.hat, hasHat = !!model.getObjectByName('Hair_hat'), two = wear.has('Hair2') && !hat && !!model.getObjectByName('Hair2')
      model.traverse(n => {
        if (x.streetLight && n.name === 'Acc_backpack') n.visible = false // the fitted chest bag below follows the walk
        else if (ownFace && n.name === 'Look_scarf' && o.scarf) n.visible = false
        else if (face && (n.name === 'Acc_moustache' || n.name === 'Acc_beard')) n.visible = false // his own is on his sheet
        else if (groom?.beard && (n.name === 'Acc_beard' || n.name === 'Acc_moustache')) n.visible = false // it grows on his own face now
        else if (groom && n.name === 'BatyaCurls') n.visible = false // the curls of the old cut: she has her own hair now
        else if (who && SHADES.has(who) && n.name.startsWith('Acc_glasses')) n.visible = false // his sunglasses are made to his own nose (accessories.ts)
        else if (n.name.startsWith('Acc_')) n.visible = wear.has(n.name)
        else if (face && n.name === 'Brows') n.visible = false // his own are on his sheet
        else if (n.name === 'Hair2') n.visible = two && !groom
        else if (n.name === 'Hair_hat') n.visible = hat && hasHat && !groom
        else if (n.name === 'Hair' && (n as THREE.Mesh).isMesh) n.visible = !(ownFace && cropped(a.id)) && !groom && !two && !(hat && hasHat)
      }) }
    if (groom) { const wear = wearOf(h, a), hat = wear.has('Acc_cap_flat') || wear.has('Acc_beanie') || !!o.outfit?.hat, k = `${a.look ? a.id : own ?? a.id}|${era}${hat ? '|hat' : ''}`, w = groomFor(model, x.lite ? phoneGroom(groom) : groom, grooms.get(k), hat)
      if (w) { if (!grooms.has(k)) grooms.set(k, keep(w.geo)); let hm = mats.get('groom|' + groom.colour); if (!hm) { hm = hairMaterial(groom.colour); mats.set('groom|' + groom.colour, hm) }
        let soft = mats.get('wisps|' + groom.colour); if (!soft) { soft = hairMaterial(groom.colour, true); mats.set('wisps|' + groom.colour, soft) }
        const own3 = hairBones(w.head); h.hair = {bone: own3.swing, s: makeSwing()}
        for (const [name, mat] of [['Groom', hm], ['Wisps', soft]] as const) { const g = new THREE.SkinnedMesh(w.geo, mat); g.name = name; g.bind(own3.skeleton, w.head.bindMatrix); g.castShadow = !x.lite && mat === hm; g.frustumCulled = w.head.frustumCulled; w.head.parent!.add(g); g.position.copy(w.head.position); g.quaternion.copy(w.head.quaternion); g.scale.copy(w.head.scale) }
        const bg = own ? null : grooms.get(k + '|beard') ?? beardFor(model, x.lite ? phoneGroom(groom) : groom); if (bg) { if (!grooms.has(k + '|beard')) grooms.set(k + '|beard', keep(bg)); const g = new THREE.SkinnedMesh(bg, hm); g.name = 'Whiskers'; g.bind(own3.skeleton, w.head.bindMatrix); g.frustumCulled = w.head.frustumCulled; w.head.parent!.add(g); g.position.copy(w.head.position); g.quaternion.copy(w.head.quaternion); g.scale.copy(w.head.scale) } } }
    h.asset = a; h.model = model
    if (x.lite && (o.rank ?? 2) > 0) lightBody(h, a, model)
    h.scale = clamp(o.height / a.height, o.child ? 0.62 : 0.9, o.child ? 1.12 : o.height > 1.9 ? 1.22 : 1.1)
    h.root.scale.setScalar(h.scale)
    // his build: the same body a little broader or slighter (a street of one body, told apart by more than its shirt)
    if (o.build && Math.abs(o.build - 1) > 0.005) { const bw = clamp(o.build, 0.94, 1.08); model.scale.set(bw, 1, bw) }
    // Independent width and depth, after the kit is fitted. The head keeps its proportions.
    const build = own && o.face ? CAST_FRAME[o.face] : null
    if(build)model.scale.set(build[0],1,build[1])
    // what his idle holds: one small shared mesh, on him (not on the body: it is placed at the hand in the world each frame)
    h.bare = own && !o.sceneAccessories ? o.face ?? undefined : undefined
    h.give = i => propOf(h, i); if(!own || o.sceneAccessories)propOf(h, o.idle); if (h.prop) h.prop.scale.setScalar(1 / h.scale)
    const tone = o.skin ? new THREE.Color(o.skin) : null; let even: THREE.Color | null = null
    if (tone) { tone.r = clamp(tone.r / REF_SKIN.r, 0.3, 1.05); tone.g = clamp(tone.g / REF_SKIN.g, 0.3, 1.05); tone.b = clamp(tone.b / REF_SKIN.b, 0.3, 1.05)
      const lift3 = own ? BODY_SKIN[drawnBody(h.cast, x.lite)] : undefined /* (a phone draws him on another body, whose skin was never dark: lifted there too, four men's faces went white) */; if (lift3) { even = tone.clone().multiply(BODY_HANDS); tone.r *= lift3[0]; tone.g *= lift3[1]; tone.b *= lift3[2] } }
    const tongues: THREE.Object3D[] = []
    h.lap = []; h.morph = UNITS.map(() => [])
    model.traverse(n => {
      if ((n as THREE.Bone).isBone) h.b[n.name] = n
      const m = n as THREE.Mesh; if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial, nm = src.name
      // a look wears its own clothes in its own colours: only a plain body takes the club's top and a borrowed skin and hair
      if (a.look && !(o.rank===0 && (nm==='tint_top'||nm==='tint_trim'))) { /* as dressed */ }
      // a shirt holds its colour at dusk by a small fixed lift (skin.ts CLOTH_LIFT), never by glowing (it was 0.4, scaled up by the lamps)
      else if (o.outfit && !o.outfit.only && (/^tint_/.test(nm) || nm.includes('_clothes'))) { /* the outfit's own cloth (dressOutfit.ts) */ }
      else if (nm === 'tint_top') m.material = mat(`${aid}|top|${o.top}`, src, c => { clothLift(c.color.set(o.top), 0.12); c.emissive.copy(c.color); lift(c, CLOTH_LIFT) })
      // the collar and cuffs in the scarf's second colour (the club's), or a deeper shade of the top
      else if (nm === 'tint_trim') { const tc = o.trim ?? (o.scarf ? o.scarf.s : '#' + new THREE.Color(o.top).multiplyScalar(0.62).getHexString()); m.material = mat(`${aid}|trim|${tc}`, src, c => { clothLift(c.color.set(tc), 0.1); c.emissive.copy(c.color); lift(c, CLOTH_LIFT) }) }
      else if (nm === 'skin' && face) { /* the skin of his own picture (faces.ts) */ }
      else if (nm === 'skin' && even && m.name === 'Body') { const c0 = even; m.material = mat(`${aid}|skin|${o.skin}|even`, src, c => { c.map = null; c.color.copy(c0); shadeSkin(c) }) }
      else if (nm === 'skin' && tone) m.material = mat(`${aid}|skin|${o.skin}${own ? '|own' : ''}`, src, c => { c.color.copy(tone); shadeSkin(c) })
      // hair, brows and trousers take their colour over the body's neutral light-grey cloth with only a little white
      // (it was 35 % and 45 % in LINEAR light, which is most of the way to grey: navy trousers came out #828589 and every head
      // the same washed grey; now a little, in the colour's own sRGB, TINT_LIFT in bodyLanguage.ts)
      else if (nm.endsWith('_hair') && o.hair) m.material = mat(`${aid}|hair|${o.hair}`, src, c => { tintLift(c.color.set(o.hair!), TINT_LIFT.hair) })
      else if (nm.endsWith('_brows') && o.hair) m.material = mat(`${aid}|brow|${o.hair}`, src, c => { tintLift(c.color.set(o.hair!), TINT_LIFT.brows) })
      else if (nm.includes('_clothes') && o.pants) { const dye = o.rank !== 0 // the player keeps his worn jeans (the indigo pass below); everybody else's trousers are dyed (finish.ts)
        m.material = mat(`${aid}|${nm}|${o.pants}|${dye ? 'dye' : 'jeans'}`, src, c => {
          // dyed: a little white in sRGB, the colour over the de-blued denim; undyed (the player's jeans): the old linear lift,
          // which the blue denim needs to stay jeans and not go near-black (JEANS_LIFT)
          if (dye) { tintLift(c.color.set(o.pants!), TINT_LIFT.pants); c.userData.dye = true; detail(c, x.lite, 'cloth') } else c.color.set(o.pants!).lerp(WHITE, JEANS_LIFT) }) }
      // Never edit shared asset materials. The troupe owns and reuses the clones.
      if (ownFace || a.look) {
        const finish = surface(nm), bareSkin = !face && who ? castWear(who)?.skin : undefined
        const sculpted = h.identity && m.geometry.hasAttribute('color') && (finish === 'skin' || finish === 'hair')
        if (sculpted) {
          const base = m.material as THREE.MeshStandardMaterial
          m.material = mat('portrait|' + portraitId + '|' + era + (own && groom ? '|' + own : '') + '|' + base.uuid, base, c => {
            c.vertexColors = true
            // a grown-up of the story keeps the hair colour he had as a child (storyLook.ts parts[4])
            if (a.look && finish === 'hair') tailor(a.id, c, x.year?.())
            if(lead && finish==='hair' && /^(hair|.*_hair2?)$/.test(nm)){
              if(who==='barry') c.color.set('#98958f')
              if(who==='pogi') c.color.set('#3a281e') // his picture is chestnut; the sheets and the plates are dark brown
            }
            if(mature && finish==='hair' && !nm.endsWith('_brows') && !nm.endsWith('_lashes')){
              c.color.lerp(new THREE.Color('#a3998f'),a.id==='look-hta-kobi'?.52:.22)
            }
            if(a.id==='look-hta-kiosk' && nm==='acc_moustache')c.color.set('#99938b')
            // his moustache is as dark as his curls while he is young (curls.ts)
            if(a.id==='look-hta-kobi' && nm==='acc_moustache' && !mature)c.color.multiplyScalar(.5)
            detail(c, x.lite, finish)
            if (face && finish === 'skin') toneSkin(c, face); else if (finish === 'skin' && bareSkin) tintSkin(c, bareSkin)
            if (crop && finish === 'skin' && m.geometry.hasAttribute('faceAt')) paintCrop(c, crop)
            if (face && finish === 'skin' && m.geometry.hasAttribute('faceTo')) paintFace(c, face)
            if(own && groom?.beard && finish==='skin' && m.geometry.hasAttribute('faceAt')) shadeBeard(c,groom.beard.cheek < -1,groom.beard.long,who==='gur-katamin',!!face&&!!groom.beard.round)
          })
        } else if (finish === 'eye' && !m.geometry.hasAttribute('irisPlane')) {
          // A fallback mesh without eye markers keeps its original map.
        } else if (finish && m.material === src) {
          const iris = finish === 'eye' ? (who ? castWear(who)?.eyes : undefined) ?? lead?.iris : undefined
          m.material = mat('edge|' + a.id + '|' + src.uuid + (a.id === 'look-hta-kobi' ? '|' + (x.year?.() ?? 0) : '') + (iris ? '|' + iris : '') + (finish === 'skin' ? '|' + (face || bareSkin || '') : ''), src, c => {
            if (face && finish === 'skin') toneSkin(c, face) // his hands and his neckline are his face's skin
            if (iris) c.color.set(iris)  // a cast-book person's own eyes (castWear.ts)
            // the washed denim of the two of them: the sun burnt its pale thighs to white on a phone, so the cloth is a shade deeper there
            if (lead && x.lite && (who === 'kobi' || who === 'pogi') && /_clothes(_0)?$/.test(nm)) c.color.multiply(DENIM_PHONE)
            detail(c, x.lite, finish)
            if (face && finish === 'skin') evenSkin(c, face); else if (finish === 'skin' && bareSkin) tintSkin(c, bareSkin)
            if (a.look) { tailor(a.id, c, x.year?.()); if (x.cloth && /^tint_/.test(nm)) c.color.set(x.cloth('#' + c.color.getHexString())) }
          })
        } else if (finish) detail(m.material as THREE.MeshStandardMaterial, x.lite, finish)
      }
      if (lead && !x.lite && /_clothes(_0)?$/.test(nm) &&
          (o.rank===0 || (who==='kobi' && era===0))) {
        const base=m.material as THREE.MeshStandardMaterial
        m.material=mat('indigo|'+base.uuid+'|'+m.geometry.uuid,base,c=>{
          detail(c,false,'cloth')
          wornDenim(c,m.geometry)
        })
      }
      // Only civilian tops. The original wearer, colour policy and decade still choose the palette.
      if (signature && nm === 'tint_top' && o.rank !== 0 && (!o.outfit || o.outfit.only)) {
        const base = m.material as THREE.MeshStandardMaterial
        m.material = mat('cut|' + who + '|' + base.uuid + '|' + m.geometry.uuid, base, c => {
          detail(c, x.lite, 'cloth')
          dressTop(c, m.geometry, signature, x.lite)
          if (a.id === 'look-hta-rachel') openFront(c, BLOUSE)
        })
      }
      if (a.id === 'look-hta-rachel' && (nm === 'tint_trim' || nm === 'tint_top' && !signature) && !(o.outfit && !o.outfit.only)) { const base = m.material as THREE.MeshStandardMaterial; m.material = mat('front|' + base.uuid, base, c => { detail(c, x.lite, 'cloth'); openFront(c, BLOUSE) }) }
      if (o.steward && nm === 'tint_top') {
        const base = m.material as THREE.MeshStandardMaterial
        m.material = mat('bib|' + base.uuid + '|' + m.geometry.uuid, base, c => stewardBib(c, m.geometry))
      }
      // last, over every finish: the cloth under a raised arm
      if (nm === 'tint_top' && (!a.look || a.id.startsWith('look-hero')) || nm === 'tint_trim' && !a.look) if (!o.outfit || o.outfit.only && !o.outfit.parts?.top) openSleeves(m.material as THREE.MeshStandardMaterial)
      if (x.lite) m.castShadow = false
      // (the kit's tongue lies over the teeth: an open mouth showed it before them. What is behind the teeth is mouth.ts)
      if (/Tongue/.test(n.name + (n.parent?.name ?? ''))) { tongues.push(m); return }
      if (/Teeth|Tongue/.test(n.name) || /Teeth|Tongue/.test(n.parent?.name ?? '')) h.mouth.push(m)
      if (/^(Brows|Lashes|Eyes|Teeth|Tongue)/.test(n.name) || /Teeth|Tongue/.test(n.parent?.name ?? '')) h.fine.push(m)
      const dict = m.morphTargetDictionary, inf = m.morphTargetInfluences
      if (dict && inf && dict[LAP] !== undefined) h.lap.push({inf, i: dict[LAP]!, l: dict[STEP_L]!, r: dict[STEP_R]!})
      if (dict && inf) UNITS.forEach((u, i) => { const k = dict[u]; if (k !== undefined) h.morph[i]!.push({inf, i: k}) })
    })
    for (const m of tongues) m.removeFromParent()
    const dressed=!!o.outfit && !o.outfit.only
    if(a.look)accessories(model,a.id,x.lite,period(a.id),dressed,!!o.scarf)
    else if(o.sceneAccessories && (!dressed || who && (SHADES.has(who)||['melanie','gur-katamin','crowd-aliza','crowd-limor'].includes(who))) && who && signature && o.rank!==0)accessories(model,who,x.lite,0,dressed,!!o.scarf)
    else if(who && FACE_GEAR.has(who))accessories(model,who,x.lite,0,true,!!o.scarf) // his glasses and her earrings are theirs in every scene
    { const A0 = anatomyOf(a.scene), A = A0 && h.identity ? builtAnatomy(A0, own ?? portraitId) : A0; h.rig = A ? rigOf(model, A) : null; if (A && h.rig) h.rig.hands = handsOf(h.b, A); h.arms = newArms(); h.stance = newStance(stableSeed(h), !!o.hero); h.toward = newToward(); h.floor = floor; h.ground = newGround()
      const mouth = A && h.mouth.length ? mouthOf(a.scene, A) : null
      if (mouth) { if (mouth.welded) { for (const m of h.mouth) m.removeFromParent(); h.fine = h.fine.filter(m => !h.mouth.includes(m)); h.mouth = [] } h.b.head!.add(mouth.mesh); h.mouth.push(mouth.mesh); h.fine.push(mouth.mesh) } }
    h.root.add(model)
    // the bind pose in the figure's own axes: what a turn "to the left" or "down" means for each bone that is moved by hand
    h.root.updateMatrixWorld(true)
    h.root.getWorldQuaternion(q1).invert()
    for (const n of TURNED) { const bn = h.b[n]; if (!bn) continue; const q = bn.getWorldQuaternion(new THREE.Quaternion()).premultiply(q1); h.qb[n] = q; h.qi[n] = q.clone().invert() }
    gripPose(h, q1)
    const hs = a.height / 1.78
    const anchor = (bone: string) => { const g = new THREE.Group(); g.quaternion.copy(h.qi[bone]!); h.b[bone]!.add(g); return g }
    const local = (bone: string, of: string, out: THREE.Vector3) => { h.b[of]!.getWorldPosition(out); h.b[bone]!.getWorldPosition(v2); return out.sub(v2).applyQuaternion(q1).divideScalar(h.scale) }
    const chest = anchor('spine_03'); chest.name = 'chest-anchor'; h.b.chestAnchor = chest
    // a catch-light in each eye: what makes a face look back at you
    if (!h.identity) { const head = anchor('head'), r = 0.0015 * hs * (o.child ? 1.1 : 1)
      for (const e of ['eye_l', 'eye_r']) { const g = new THREE.Mesh(geo.glint, glintMat); h.fine.push(g); local('head', e, g.position); g.position.x += 0.0035 * hs; g.position.y += 0.0042 * hs; g.position.z += 0.0116 * hs * (o.child ? 1.04 : 1); g.scale.setScalar(r); head.add(g) } }
    if (o.scarf) {
      // a knitted scarf in the club's two colours, close round the neck: one end down his right side, the other thrown over his
      // shoulder, so the crest and the sponsor of the shirt under it are always seen (owner, 23.12.2026)
      const m = scarfMat(o.scarf.p), ms = scarfMat(o.scarf.s), R = (0.058 + (o.child ? 0.006 : 0)) * hs + 0.012, at = local('spine_03', 'neck_01', new THREE.Vector3())
      // (a jacket's collar and lapels stand out from the neck: over them the loop is wider and the end hangs further forward, or the cloth swallows it)
      const over = a.look ? 1 : 0, RL = R * (1 + 0.24 * over)
      const loop = new THREE.Group(); loop.position.set(at.x, at.y + (0.012 + 0.012 * over) * hs, at.z + (0.01 + 0.008 * over) * hs); loop.rotation.x = Math.PI / 2 + 0.3; loop.scale.set(RL, RL * 1.1, RL * (1 + 0.1 * over)); loop.add(new THREE.Mesh(geo.ring, m), new THREE.Mesh(geo.ringB, ms)); chest.add(loop); h.scarf.push(loop)
      // over a jacket both ends hang in front (there is no shirt under them to keep in view)
      for (const back of [false, true]) { const tp = new THREE.Group(), thrown = back && !over; tp.userData.back = thrown
        if (over) tp.position.set(at.x + (back ? 0.034 : -0.034) * hs, at.y - 0.022 * hs, at.z + RL + 0.05 * hs)
        else tp.position.set(at.x - (back ? -0.05 : 0.062) * hs, at.y + (back ? 0.024 : 0.004) * hs, at.z + (back ? -R - 0.026 * hs : R * 0.75 + 0.02 * hs))
        const tl = new THREE.Mesh(woven, m), len = (over ? (back ? 0.33 : 0.3) : back ? 0.27 : 0.165) * hs; tl.scale.set(0.055 * hs, len, 0.06 * hs); tp.add(tl)
        for (const at2 of [0.3, 0.58, 0.86]) { const bar = new THREE.Mesh(geo.tail, ms); bar.scale.set(0.0562 * hs, 0.03 * hs, 0.066 * hs); bar.position.y = -len * at2 + 0.015 * hs; tp.add(bar) } tp.userData.lie = {len, hs, loop: at.z + (0.01 + 0.008 * over) * hs + RL * 0.98}; chest.add(tp); h.tails.push(tp); h.scarf.push(tp) }
      h.scarf.forEach(s => s.traverse(n => { n.castShadow = !x.lite }))
    }
    if (o.pack) {
      const p = new THREE.Group(); p.position.set(0, -0.13 * hs, -0.15 * hs); chest.add(p); h.pack = p
      const bag = new THREE.Mesh(geo.pack, packMat); bag.scale.set(0.22 * hs, 0.2 * hs, 0.12 * hs); p.add(bag)
      const pocket = new THREE.Mesh(geo.pack, strapMat); pocket.scale.set(0.18 * hs, 0.12 * hs, 0.06 * hs); pocket.position.set(0, -0.07 * hs, -0.07 * hs); p.add(pocket)
      for (const sd of [-1, 1]) { const st = new THREE.Mesh(geo.strap, strapMat); st.scale.setScalar(0.125 * hs); st.rotation.set(0, Math.PI / 2, 0.25); st.position.set(sd * 0.085 * hs, -0.03 * hs, -0.035 * hs); chest.add(st) }
    }
    // the shadow under his feet is the troupe's one instanced draw (`shadows`), not a mesh of his own
    // a child's head is a child's (contracts: a six-year-old stands 5.9 heads, the bodies' boy stood 7.5 — a small man): the
    // head bone carries the face, eyes, hair and everything hung on it, so one scale fixes the proportion (set last: the
    // catch-lights above were placed in the unscaled head and grow with it)
    { const s = headScale(o, measureHead(a, model)); if (h.b.head && Math.abs(s - 1) > 0.005) h.b.head.scale.setScalar(s); h.headK = s
      if(build && h.b.head){ h.b.head.scale.x/=1+(build[0]-1)*.52;h.b.head.scale.z/=1+(build[1]-1)*.55 }
    }
    // the kit's eyeballs read 0.13–0.15 of a head (a living eye is about 0.10–0.11): a doll's stare. A tenth off stays inside
    // the lids (a larger cut opens a gap round the ball)
    for (const e of ['eye_l', 'eye_r']) h.b[e]?.scale.setScalar(EYE_SCALE)
    h.mixer = new THREE.AnimationMixer(model)
    for (const n of HAND) { const b = h.b[n]; if (b) h.mem.push({b, base: b.quaternion.clone(), last: new THREE.Quaternion(9, 9, 9, 9)}) }
    const u = h.root.userData as {J: Record<string, THREE.Object3D>; scarf: THREE.Object3D[]}
    u.scarf = h.scarf
    u.J = new Proxy({wristL: h.b.hand_l!, wristR: h.b.hand_r!, head: h.b.head!, chest, pelvis: h.b.pelvis!, neck: h.b.neck_01!} as Record<string, THREE.Object3D>, {get: (t, k: string) => t[k] ?? DUMMY})
    model.visible = h.skinned
    h.carries = !!o.outfit?.pieces.some(p => IN_HAND.has(p.id)); h.drum = !!o.outfit?.pieces.some(p => p.id === 'drum')
    let own2: OwnShirt | null = null
    if (o.outfit) { try { const wk = `${portraitId}|${aid}|${own ?? ''}|${era}`, d = tailorOf.dress(model, wk, a.height, o.outfit, h.b.head, !!o.jersey); h.worn = d.worn; h.sewn = wk; if (d.shirt) own2 = {neck: !o.outfit.print && (o.outfit.top.cut === 'polo' || o.outfit.top.cut === 'shirt' || o.outfit.top.cut === 'check') ? 'polo' : 'crew', who: wk, outfit: o.outfit} } catch (e) { warnOnce('outfit', e) } }
    try { tailorOf.shod(model, `${portraitId}|${aid}|${own ?? ''}|${era}`, a.height, o.outfit?.shoes ?? '#efe9dc', o.trim ?? o.scarf?.p ?? '#3d4a5e') } catch (e) { warnOnce('shoes', e) }
    if (own === 'cast:yosef') inkYosef(model, keep)
    layScarf(h, model)
    if (o.jersey || own2) dressJersey(h, a, model, portraitId, own2)
  }
  /** the front ends of his scarf lie on what he wears now (scarfLie.ts): asked when he is dressed, and again when his shirt changes */
  const lies = new Map<string, {z: number; parts: THREE.BufferGeometry[]} | null>()
  function layScarf(h: Human, model: THREE.Object3D): void {
    const turn = h.qb.spine_03; if (!turn || !h.tails.length) return
    // (people in the same clothes are measured once)
    let wears = ''; model.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.visible) wears += m.geometry.id + ',' })
    for (const tp of h.tails) { const l = tp.userData.lie as {len: number; hs: number; loop: number} | undefined; if (!l || tp.userData.back) continue
      const key = wears + [tp.position.x, tp.position.y, l.len, l.loop].map(n => n.toFixed(4)).join(), strips = tp.children as THREE.Mesh[]; let on = lies.get(key)
      if (on === undefined) { const line = lieOn(frontOf(model, 'spine_03', turn, tp.position.x, 0.04 * l.hs, tp.position.y, l.len), 0.011 * l.hs, l.loop)
        on = line && {z: line[0]!, parts: strips.map((m, i) => keep(drape(i ? geo.bar : wovenLong, line, l.len, m.scale, m.position.y)))}; lies.set(key, on) }
      if (!on) continue
      tp.position.z = on.z; tp.userData.tip = 0; strips.forEach((m, i) => { m.geometry = on.parts[i]! }) }
  }
  // a shirt fitted to a body is kept: he changes shirts more often than he changes bodies
  const fitted = new Map<string, THREE.BufferGeometry>()
  /** the season's shirt goes on (jersey.ts): his own top comes off, and a jacketed look is given his bare arms */
  function dressJersey(h: Human, a: CharAsset, model: THREE.Object3D, who: string, own2: OwnShirt | null = null): void {
    const want = h.o.jersey, j = want ?? (own2 && {neck: own2.neck, tex: null}); if (!j) return
    const fit = fitFor(a.height), tops: THREE.SkinnedMesh[] = [], skins: THREE.SkinnedMesh[] = []
    model.traverse(n => { const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const nm = (m.material as THREE.Material).name; if (COVERED.test(nm)) tops.push(m); else if (m.name === 'Body') skins.push(m) })
    const host = skins[0] ?? tops[0]; if (!host) return
    // the store's sweatshirt: a round-necked body of its own, and his look's own sleeves sewn to it at the shoulder
    const sweat = !want && !!(own2?.outfit.print || own2?.outfit.whole), arms = !sweat && longSleeved(tops)
    // his bones as he was built, before any clip moved them
    model.updateMatrixWorld(true)
    const inv = model.matrixWorld.clone().invert(), bones: THREE.Bone[] = []; model.traverse(n => { if ((n as THREE.Bone).isBone) bones.push(n as THREE.Bone) })
    const names = bones.map(b => b.name), head = names.indexOf('head'), hk = h.headK ?? 1
    const rest = bones.map((b, i) => { const m = inv.clone().multiply(b.matrixWorld); return i === head && hk !== 1 ? m.scale(v1.setScalar(1 / hk)) : m })
    const p = Promise.all([loadJersey(fit, j.neck, x.lite), arms ? loadArms(fit) : null]).then(([shirt, bare]) => {
      if (gone || h.dead || h.model !== model || h.o.jersey !== want) return
      const scale = new THREE.Vector3().setFromMatrixPosition(rest[head] ?? rest[0]!).y / shirt.head
      const skel = new THREE.Skeleton(bones, rest.map(m => m.clone().invert())), put = (piece: (typeof shirt.pieces)[number], m: THREE.Material) => {
        const key = `${who}|${a.id}|${a.hi ? 'hi' : ''}|${fit}|${j.neck}|${piece.name}`
        let g = fitted.get(key); if (!g) { g = keep(fitPiece(piece, names, rest, scale)); fitted.set(key, g) }
        const sm = new THREE.SkinnedMesh(g, m); sm.name = piece.name; sm.frustumCulled = false; sm.castShadow = !x.lite; sm.receiveShadow = !x.lite
        sm.bind(skel, new THREE.Matrix4()); model.add(sm); return sm
      }
      const skin = (skins[0]?.material ?? null) as THREE.Material | null
      for (const piece of shirt.pieces) {
        if (piece.name === 'kit_skin') { if (skin) put(piece, skin); continue }
        // a plain cut on a body that came in long sleeves: the same garment in the outfit's own cloth
        if (!j.tex) { if (own2) { const f = tailorOf.frame(own2.who); if (f) { const sm = put(piece, tailorOf.topMat(own2.outfit, tailorOf.plain, (f.neck - f.hem) / f.k, false, piece.name === 'kit_collar', tailorOf.under(own2.who, own2.outfit), sweat ? 0.24 : undefined)); sm.geometry = tailorOf.coated(piece.name + j.neck, sm, own2.who, model) } } continue }
        const tex = j.tex
        put(piece, mat(`jersey|${h.o.kitKey}|${tex.uuid}|${piece.name}`, JERSEY_CLOTH, c => {
          c.name = piece.name; c.map = tex; c.emissiveMap = tex; lift(c, CLOTH_LIFT, '#ffffff'); knit(c, x.lite)
          c.side = piece.name === 'kit_collar' ? THREE.DoubleSide : THREE.FrontSide; c.shadowSide = THREE.FrontSide }))
      }
      const cloth = fitted.get(`${who}|${a.id}|${a.hi ? 'hi' : ''}|${fit}|${j.neck}|kit_shirt`)
      if (h.worn && h.sewn && h.o.outfit && cloth && !sweat) tailorOf.resew(h.sewn!, h.worn, h.o.outfit, cloth)
      if (bare && skin) { for (const m of skins) m.visible = false
        for (const piece of bare.pieces) { const key = `${who}|${a.id}|${a.hi ? 'hi' : ''}|${fit}|${j.neck}|bare`; let g = fitted.get(key); if (!g) { g = fitPiece(piece, names, rest, scale); g = keep(cloth ? underSleeve(g, names, rest, cloth, scale, undefined, true) : g); fitted.set(key, g) }
          const sm = new THREE.SkinnedMesh(h.o.outfit && /shorts|skirt/.test(h.o.outfit.bottom.cut) ? noAnkles(g, 0.5 * a.height / 1.75) : g, skin); sm.name = piece.name; sm.frustumCulled = false; sm.castShadow = !x.lite; sm.receiveShadow = !x.lite; sm.bind(skel, new THREE.Matrix4()); model.add(sm) } }
      // his own bare arms: what the sleeve covers is not drawn, so no elbow comes through the cloth when he moves
      else if (cloth && !sweat) for (const m of skins) { const i = m.skeleton.bones.findIndex(b => b.name === 'upperarm_l'), n = names.indexOf('upperarm_l'); if (i < 0 || n < 0) continue
        const key = `${who}|${a.id}|${a.hi ? 'hi' : ''}|${fit}|${j.neck}|own|${m.id}`; let g = fitted.get(key); if (!g) { g = keep(underSleeve(m.geometry, names, rest, cloth, scale, rest[n]!.clone().multiply(m.skeleton.boneInverses[i]!).multiply(m.bindMatrix))); fitted.set(key, g) } m.geometry = g }
      // nor what his head's skin has under the collar
      if (want) model.traverse(n => { const m = n as THREE.SkinnedMesh, at = names.indexOf('neck_01'); if (!m.isSkinnedMesh || m.name !== 'Head' || at < 0 || m.userData.collared) return
        const i = m.skeleton.bones.findIndex(b => b.name === 'neck_01'); if (i < 0) return
        const key = `${who}|collar|${m.geometry.uuid}`; let g = fitted.get(key); if (!g) { g = keep(underCollar(m.geometry, new THREE.Vector3().setFromMatrixPosition(rest[at]!), scale, rest[at]!.clone().multiply(m.skeleton.boneInverses[i]!).multiply(m.bindMatrix))); fitted.set(key, g) } m.geometry = g; m.userData.collared = true })
      // under a sweatshirt his own chest and shoulders are not drawn: the open neck of the shirt he came in would show through
      if (sweat) for (const m of skins) { const key = `${who}|${a.id}|${a.hi ? 'hi' : ''}|limbs|${m.id}`; let g = fitted.get(key); if (!g) { g = limbsOnly(m); fitted.set(key, g) } m.geometry = g }
      for (const m of tops) { if (sweat) m.castShadow = false; const f = sweat ? tailorOf.frame(own2!.who) : null; if (f && m.geometry.getAttribute('aCoat')) m.material = tailorOf.topMat(own2!.outfit, tailorOf.plain, (f.neck - f.hem) / f.k, false, false, undefined, -0.012); else m.visible = false }
      if (sweat) model.traverse(n => { if (n.name === 'outfit_sleeve') { const f = tailorOf.frame(own2!.who); if (f) (n as THREE.Mesh).material = tailorOf.topMat(own2!.outfit, tailorOf.plain, (f.neck - f.hem) / f.k, false, false, undefined, -0.012) } })
      layScarf(h, model)
    }).catch(e => warnOnce('jersey', e))
    inflight.set(p, h); void p.finally(() => inflight.delete(p))
  }
  /** a body without its chest, its neck and its upper arms */
  function limbsOnly(m: THREE.SkinnedMesh): THREE.BufferGeometry {
    const src = m.geometry, I = src.index, J = src.getAttribute('skinIndex'), W = src.getAttribute('skinWeight'), under = m.skeleton.bones.map(b => /^(spine|clavicle|neck|upperarm)/.test(b.name)), idx: number[] = []
    const hid = (v: number) => { let w = 0; for (let k = 0; k < 4; k++) if (under[J.getComponent(v, k)]) w += W.getComponent(v, k); return w > 0.5 }
    for (let i = 0; i < (I ? I.count : J.count); i += 3) { const t = [0, 1, 2].map(q => I ? I.getX(i + q) : i + q); if (!t.some(hid)) idx.push(...t) }
    const o = keep(new THREE.BufferGeometry()); for (const [n, at] of Object.entries(src.attributes)) o.setAttribute(n, at); o.morphAttributes = src.morphAttributes; o.morphTargetsRelative = src.morphTargetsRelative; o.setIndex(idx); return o
  }
  /** the bare arms' piece has his ankles in it too: under shorts the leg is whole already (outfit.ts → bareLeg) */
  function noAnkles(g: THREE.BufferGeometry, y: number): THREE.BufferGeometry {
    let o = armsOnly.get(g); if (o) return o
    const P = g.getAttribute('position'), I = g.index, idx: number[] = []
    for (let i = 0; i < (I ? I.count : P.count); i += 3) { const t = [0, 1, 2].map(q => I ? I.getX(i + q) : i + q); if (t.some(v => P.getY(v) > y)) idx.push(...t) }
    o = keep(new THREE.BufferGeometry()); for (const [n, at] of Object.entries(g.attributes)) o.setAttribute(n, at); o.setIndex(idx); armsOnly.set(g, o); return o
  }
  const armsOnly = new Map<THREE.BufferGeometry, THREE.BufferGeometry>()
  /** the cheap figure in his place: the kit never came, or he is beyond the people this picture can afford */
  function standIn(h: Human): THREE.Group | null {
    if (!h.classic && !gone) { try { const c = h.fallback(); c.userData.standIn = true; if (h.o.idle) c.userData.idle = h.o.idle; c.traverse(n => { if ((n.userData as {role?: string}).role === 'blob') n.visible = false }); h.root.add(c); h.classic = c; if (!h.model) { const u = h.root.userData as Record<string, unknown>, cu = c.userData as Record<string, unknown>; u.J = cu.J; u.scarf = cu.scarf } } catch { /* nobody there */ } }
    return h.classic
  }

  // who was given a look (kept across a recast: the boy grows, his look is chosen again by the stage)
  const looks = new Map<Human, LookRow>()
  // looks that have arrived and wait for a moment nobody sees (swap.ts); the files still on their way (the boot card's gate)
  const waiting = new Map<Human, {a: CharAsset; look: LookRow; at: number}>(), inflight = new Map<Promise<unknown>, Human>()
  let hidden = true, cutNow = false
  /**
   * On a phone nobody's clothes and face are read before he is about to come in (owner, 30.12.2026; rule life-only-what-is-due):
   * what he will wear is written down here, and asked for when he is this near, in the picture or behind the door he will come
   * out of, or when a film or a talk asks whether he is ready. Who has gone far for a while gives it back.
   */
  const owed = new Map<Human, () => void>(), farSince = new Map<Human, number>()
  const askNow = (h: Human) => { const go = owed.get(h); if (go) { owed.delete(h); go() } }
  const later = (h: Human, go: () => void) => { if (x.lite && !h.o.hero && (h.o.rank ?? 2) > 0) owed.set(h, go); else go() }
  let dueAt = 0
  const whoIsDue = (eye: THREE.Vector3, now: number) => {
    if (now < dueAt) return; dueAt = now + 0.25
    if (owed.size && inflight.size < DUE.atOnce) { let best: Human | null = null, d = Infinity
      for (const h of owed.keys()) { if (h.dead) { owed.delete(h); continue } h.root.getWorldPosition(v1); const k = v1.distanceTo(eye); if (k < (h.dist < 1e8 && (h.order ?? 0) < 1e3 ? DUE.seen : DUE.behind) && k < d) { d = k; best = h } }
      if (best) askNow(best) }
    if (!x.lite || hidden) return
    let left = false
    for (const [h, look] of looks) {
      if (h.dead || h.o.hero || !h.model || h.asset?.id !== look.asset) { farSince.delete(h); continue }
      h.root.getWorldPosition(v1); if (v1.distanceTo(eye) < DUE.gone) { farSince.delete(h); continue }
      const t = farSince.get(h) ?? now; farSince.set(h, t); if (now - t < DUE.rest) continue
      const plain = charNow(drawnBody(h.cast, true)) // (nobody has read the plain one: out here nobody sees that he has none)
      farSince.delete(h); looks.delete(h); strip(h); if (plain) build(h, plain); later(h, () => wearNow(h, look)); looks.set(h, look); left = true
    }
    if (left) dropLooks(new Set([...looks].filter(([h]) => !owed.has(h)).map(([, l]) => l.asset)))
  }
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), bs = new THREE.Sphere()
  const lensF = new THREE.Frustum(), spv = new THREE.Matrix4(), sb = new THREE.Sphere()
  /** the old body goes: its clips, its bones and everything hung on them (scarf, bag, catch-lights), its shadow */
  /**
   * His light body on a phone (owner's budget, 22.12.2026): the asset's LOD1 (one ~4k-triangle mesh, the same 55 bones)
   * bound to his own skeleton, so it plays exactly what his full body plays. A cast body takes his top and trim through the
   * LOD's tint mask (COLOR_0: r the top, b the trim), as the full body's tint materials do; a look keeps its own colours.
   */
  function lightBody(h: Human, a: CharAsset, model: THREE.Object3D): void {
    // somebody of ours dressed from the wardrobe: past the line he is a light body of his build in the same colours (his own light body is painted in his old clothes)
    const plainLod = !!a.look && !!h.o.outfit && CAST_LITE.includes(h.cast), look = !!a.look && !plainLod
    loadLodBody(plainLod ? h.cast : a.id).then(l => { try {
      if (gone || h.dead || h.asset !== a || h.model !== model || h.lod) return
      let src: THREE.SkinnedMesh | null = null
      l.scene.traverse(n => { if (!src && (n as THREE.SkinnedMesh).isSkinnedMesh) src = n as THREE.SkinnedMesh })
      if (!src) return
      const sm = src as THREE.SkinnedMesh, bones: THREE.Bone[] = []
      for (const b of sm.skeleton.bones) { const mine = model.getObjectByName(b.name) as THREE.Bone | undefined; if (!mine) return; bones.push(mine) }
      const map = (sm.material as THREE.MeshStandardMaterial).map ?? null, o = h.o
      const top = look ? '#ffffff' : /* his jacket stays his jacket past the line: a friend ran across an alley and changed from red to blue (25.12.2026) */ '#' + new THREE.Color(o.outfit?.top?.a ?? o.top).lerp(WHITE, 0.12).getHexString()
      const trim = look ? '#ffffff' : o.trim ?? (o.scarf ? o.scarf.s : '#' + new THREE.Color(o.top).multiplyScalar(0.62).getHexString())
      const fit = o.outfit?.only ? null : o.outfit, legs = fit ? [fit.bottom.a, /shorts|skirt/.test(fit.bottom.cut) ? '#dcae90' : fit.bottom.a] as const : null, ours = look && x.cloth ? x.cloth(CAST_RED) : CAST_RED, dye = ours !== CAST_RED, key = `lod|${map?.uuid ?? 'none'}|${top}|${trim}|${legs ?? ''}|${dye ? ours : ''}`
      let mat = mats.get(key)
      if (!mat) {
        const m = keep(new THREE.MeshStandardMaterial({map, vertexColors: true, roughness: 0.85}))
        const uTop = {value: new THREE.Color(top)}, uTrim = {value: new THREE.Color(trim)}
        m.onBeforeCompile = sh => { sh.uniforms.uTop = uTop; sh.uniforms.uTrim = uTrim
          sh.vertexShader = 'uniform vec3 uTop;\nuniform vec3 uTrim;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
          vColor.rgb = mix(vec3(1.0), uTop, color.r) * mix(vec3(1.0), uTrim, color.b);${legs ? '\n vLegs = aLegs;' : ''}`)
          clothFloor(sh, 'color')
          // the red he was painted in is the club's: cloth, never his skin (its red is not four times its green)
          if (dye) { sh.uniforms.uOurs = {value: new THREE.Color(ours)}; sh.fragmentShader = 'uniform vec3 uOurs;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { float g = max(diffuseColor.g, diffuseColor.b); diffuseColor.rgb = mix(diffuseColor.rgb, uOurs * diffuseColor.r * 1.82, smoothstep(3.6, 5.0, diffuseColor.r / max(g, .004))); }') }
          if (legs) { Object.assign(sh.uniforms, {uThigh: {value: new THREE.Color(legs[0])}, uShin: {value: new THREE.Color(legs[1])}}); sh.vertexShader = 'attribute vec2 aLegs; varying vec2 vLegs;\n' + sh.vertexShader
            sh.fragmentShader = 'uniform vec3 uThigh, uShin; varying vec2 vLegs;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float l = dot(diffuseColor.rgb, vec3(.3333)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uThigh * (.78 + .5 * min(l, .5)), uShin, step(.5, vLegs.y)), step(.5, vLegs.x)); }') } }
        m.customProgramCacheKey = () => 'life-lod-body-2' + (legs ? '-legs' : '') + (dye ? '-dye' : '')
        mats.set(key, m); mat = m
      }
      if (legs && !sm.geometry.hasAttribute('aLegs')) legsOf(sm)
      const lm = new THREE.SkinnedMesh(sm.geometry, mat)
      lm.name = 'light-body'; lm.frustumCulled = false; lm.castShadow = false; lm.visible = false
      lm.bind(new THREE.Skeleton(bones, sm.skeleton.boneInverses.map(m => m.clone())), sm.bindMatrix.clone())
      h.root.add(lm); h.lod = lm; h.lodOn = false
      { const D = lm.morphTargetDictionary, inf = lm.morphTargetInfluences; if (D && inf && D[LAP] !== undefined) h.lap.push({inf, i: D[LAP]!, l: D[STEP_L]!, r: D[STEP_R]!}) }
      // what he carries does not vanish at the line
      if (h.worn) { const w = new THREE.SkinnedMesh(h.worn.geometry, h.worn.material); w.name = 'light-worn'; w.frustumCulled = false; w.bind(h.worn.skeleton, h.worn.bindMatrix.clone()); lm.add(w) }
    } catch (e) { warnOnce('lightBody', e) } }, () => undefined)
  }
  /** on a light body, what is trousers (x) and what of it is under the knee (y): by the bones that carry it */
  function legsOf(m: THREE.SkinnedMesh): void {
    const b = m.skeleton.bones.map(x => /^thigh_/.test(x.name) ? 1 : /^calf_/.test(x.name) ? 2 : 0), J = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'), C = m.geometry.getAttribute('color'), n = J.count, at = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) { let t = 0, c = 0; for (let q = 0; q < 4; q++) { const k = b[J.getComponent(i, q)], w = W.getComponent(i, q); if (k === 1) t += w; else if (k === 2) c += w } if (t + c > 0.5 && (!C || C.getX(i) < 0.3)) { at[i * 2] = 1; if (c > t) at[i * 2 + 1] = 1 } }
    m.geometry.setAttribute('aLegs', new THREE.BufferAttribute(at, 2))
  }
  function strip(h: Human): void {
    forgetCarriage(h)
    if (h.lod) { h.lod.skeleton.dispose(); h.lod.removeFromParent(); h.lod = null; h.lodOn = false }
    h.mixer?.stopAllAction(); if (h.model) { h.mixer?.uncacheRoot(h.model); h.model.traverse(n => { const sk = (n as THREE.SkinnedMesh).skeleton; if (sk) sk.dispose() }); h.root.remove(h.model) }
    if (h.blob) h.root.remove(h.blob)
    Object.assign(h, {asset: null, model: null, mixer: null, acts: new Map(), b: {}, qb: {}, qi: {}, mem: [], morph: [], lap: [], mouth: [], fine: [], far: false, tails: [], pack: null, scarf: [], blob: null, worn: null, rig: null, hair: null})
    h.s.fresh = true; h.s.gName = ''; h.s.gT = 0; h.s.kick = 0
  }
  /** the file a person's plain body comes from (a phone downloads a few: whoever is not among them is played by his stand-in) */
  const bodyOf = (cast: CastId): CastId => x.lite && !CAST_LITE.includes(cast) ? STAND_IN[cast] : charNow(cast) ? cast : charNow(STAND_IN[cast]) ? STAND_IN[cast] : cast
  const bareNow = (h: Human): void => { const put = (a: CharAsset) => { if (!gone && !h.dead && !h.model) build(h, a) }, p = loadChar(bodyOf(h.cast)).then(put, () => loadChar(STAND_IN[h.cast]).then(put, () => { standIn(h) })); inflight.set(p, h); void p.finally(() => inflight.delete(p)) }
  /** his look is asked for and put on as soon as it may be */
  const wearNow = (h: Human, look: LookRow): void => {
    const p = loadLook(look, !x.lite || !!h.o.hero).then(a => { if (gone || h.dead || looks.get(h) !== look) return; if (hidden || !h.model) { strip(h); build(h, a) } else waiting.set(h, {a, look, at: performance.now() / 1000}) }, () => { looks.delete(h); if (!h.model) bareNow(h) })
    inflight.set(p, h); void p.finally(() => inflight.delete(p))
  }
  return {
    make(cast, o, fallback) {
      const root = new THREE.Group()
      const h: Human = {root, o, cast, asset: null, model: null, classic: null, fallback, mixer: null, acts: new Map(), b: {}, qb: {}, qi: {}, mem: [], morph: [], lap: [], mouth: [], fine: [], far: false, tails: [], pack: null, scarf: [], blob: null,
        s: {sp: 0, ph: o.phase ?? Math.random(), yaw: 0, yr: 0, hy: 0, hx: 0, sx: 0, sy: 0, sac: 0, blink: 1 + Math.random() * 4, seed: o.seed !== undefined ? (o.seed % 4000) / 100 : Math.random() * 40, fresh: true, bend: 0, ikR: 0, ikL: 0, gName: '', gT: 0, face: new Float32Array(UNITS.length), kick: 0},
        skinned: (o.rank ?? 2) <= 1, dist: 0, tR: new THREE.Vector3(), tL: new THREE.Vector3(), scale: 1, dead: false}
      root.userData = {human: h, J: new Proxy({}, {get: () => DUMMY}), scarf: [], meshes: [], materials: [], face: {eyes: [], irises: [], brows: [], tails: []}, blink: 0, phase: 0, child: !!o.child, tall: o.height / 1.87,
        pose: (fig: THREE.Object3D, st: Pose, t: number, dt: number, classicPose: (f: THREE.Object3D, st: Pose, t: number, dt: number) => void) => poseHuman(h, st, t, dt, classicPose)}
      h.madeAt = performance.now() / 1000; all.push(h); h.look = newLook(h.s.seed); h.faces = faces
      faces.push(h.self = {root, says: false, get shown() { return !h.dead && h.dist < 1e8 }, eyes: out => eyesOf(h, out)})
      // a phone downloads five bodies: whoever is not among them is played by his stand-in
      const id = bodyOf(cast), now = charNow(id)
      if (now) build(h, now)
      else later(h, () => bareNow(h))
      // on a desk the player's own body comes up to its high tier when it arrives (never waited for), unless a look has him; a phone never fetches it: his look comes in its own high body
      if (o.hero && !x.lite) heroHi(h, cast, id)
      return root
    },
    recast(fig, cast, patch) {
      const h = humanOf(fig); if (!h || gone || h.dead) return
      const o = {...h.o, ...patch}
      if (h.cast === cast && Math.abs(o.height - h.o.height) < 0.005 && !!o.child === !!h.o.child && !!o.pack === !!h.o.pack && o.top === h.o.top && o.trim === h.o.trim && o.leadFallback === h.o.leadFallback && o.kitKey === h.o.kitKey && o.outfit?.key === h.o.outfit?.key && o.jersey?.tex === h.o.jersey?.tex) return
      h.o = o; h.cast = cast
      // he is already in a look: he is dressed again in it now, never through his plain body first (it was seen for a frame when
      // the scarf went on, 24.12.2026)
      const lk = looks.get(h), worn = lk && h.asset?.id === lk.asset ? lookNow(lk, !x.lite || !!o.hero) : null
      strip(h)
      const u = h.root.userData as {child: boolean; tall: number}
      u.child = !!o.child; u.tall = o.height / 1.87
      if (worn) { build(h, worn); return }
      const id = bodyOf(cast), now = charNow(id)
      if (now) build(h, now)
      else if (!owed.has(h)) loadChar(id).then(a => { if (h.cast === cast && !h.model) build(h, a) }, () => undefined)
      if (o.hero && !x.lite) heroHi(h, cast, id)
      // a body that changed (the boy grew) is dressed again in whatever look he was given
      if (lk && !owed.has(h)) loadLook(lk, !x.lite || !!o.hero).then(a => { if (!gone && !h.dead && looks.get(h) === lk && h.cast === cast) { strip(h); build(h, a) } }, () => undefined)
    },
    wear(fig, look) {
      const h = humanOf(fig); if (!h || gone || h.dead) return
      if (!look) { owed.delete(h); if (looks.delete(h)) { const now = charNow(h.cast) ?? charNow(STAND_IN[h.cast]); if (now) { strip(h); build(h, now) } } return }
      // asked again while it is on its way, it is not fetched a second time (asked every frame, it never went on: 23.12.2026)
      if (looks.get(h)?.asset === look.asset && (!h.asset || owed.has(h) || waiting.has(h) || [...inflight.values()].includes(h) || dressedAt.get(h)===period(look.asset))) return
      looks.set(h, look)
      // the boot card waits for the player's and the first voice's look (life-hero-waited-for); for anyone else he stands in his plain body until the look is here; it goes on at once behind the boot card,
      // otherwise at the next moment nobody sees (a cut, out of the frame, far away: swap.ts, checked in `update`)
      waiting.delete(h)
      // a desk dresses the people with a name in the look's high tier (kit.ts loadLook: the shipped look when it has none)
      // and so is the player on a phone, from the first picture: the two files weigh the same, and a second change of body
      // in the middle of the street was seen (the hair turned from curls to a fringe twelve seconds in)
      later(h, () => wearNow(h, look))
    },
    unseen(on) { hidden = on },
    here(fig) { const h = humanOf(fig); if (h) askNow(h); return !h || !!h.model },
    coming(fig) { const h = humanOf(fig); if (h) askNow(h); return !!h && (waiting.has(h) || [...inflight.values()].includes(h)) },
    cut() { cutNow = true },
    async dressing(fig) { const only = fig ? humanOf(fig) : null
      for (const h of [...owed.keys()]) if (!only || h === only) askNow(h)
      // (a look that has just gone on asks for its shirt: the shirt is waited for too)
      for (let i = 0; i < 3; i++) { const p = [...inflight].filter(([, h]) => !only || h === only).map(([q]) => q); if (!p.length) return; await Promise.allSettled(p) } },
    update(eye, speaker, lens, cam) {
      // rank the people by how near the eye they are (the player, then whoever is spoken to, then names, then the street)
      // nobody behind the lens is drawn (rule two): a skinned body's meshes are never frustum-culled (its bones move it out of
      // its own bounds), so on a phone, where no shadow is cast, the troupe tests a body-sized sphere against the lens itself
      const lensCut = x.lite && !!cam
      if (lensCut) { cam!.updateMatrixWorld(); lensF.setFromProjectionMatrix(spv.multiplyMatrices(cam!.projectionMatrix, cam!.matrixWorldInverse)) }
      // (through a talk's narrow lens a man over the road is as large as one at his elbow)
      const narrow = cam instanceof THREE.PerspectiveCamera ? Math.min(2.2, Math.max(1, 0.53 / Math.tan(cam.fov * Math.PI / 360))) : 1
      for (const h of all) {
        let vis = true; for (let p: THREE.Object3D | null = h.root; p; p = p.parent) if (!p.visible) { vis = false; break }
        h.root.getWorldPosition(v1)
        const rank = h.o.rank ?? 2
        const d = v1.distanceTo(eye), named = rank === 1 && !!x.lite
        // below zero means the player or the spoken-to and nobody else: a phone's cuts (the light body, nobody behind the lens) ask for it
        h.dist = !vis ? 1e9 : rank === 0 || h.root === speaker ? -1 : x.lite ? Math.max(0, d - (h.skinned ? 1.2 : 0)) : d + (rank === 1 ? -2 : 0) - (h.skinned ? 1.2 : 0)
        h.order = bodyOrder(h.dist, named)
        // the eight bodies go to who can be seen: a person well outside the lens waits behind everybody inside it (the nearest were
        // mostly behind the boy, 23.12.2026, and Dad ahead of him went without), and is dressed at once when the lens turns to him
        if (lensCut && h.dist >= 0 && h.dist < 1e8 && (sb.center.set(v1.x, v1.y + 0.9, v1.z), sb.radius = UNSEEN_BY, !lensF.intersectsSphere(sb))) { h.order += 1e4; h.tierAt = undefined }
        // and who is near the lens but not in the picture waits behind who is in it: seven people at the camera's back held seven of
        // the eight, and the two the boy stood in front of went without (the gate, 24.12.2026)
        else if (lensCut && h.dist >= 0 && h.dist < 1e8 && (sb.center.y = v1.y + 0.9 * h.o.height / 1.75, sb.radius = bodyReach(h.o.height), !lensF.intersectsSphere(sb))) { h.order += 1e3; h.tierAt = undefined }
        h.tier = named && h.dist >= 0 && h.dist < 1e8 ? Math.max(0, h.dist - NAMED_FURTHER) : h.dist
      }
      const order = all.slice().sort((p, q) => p.order! - q.order!), clockNow = performance.now() / 1000
      whoIsDue(eye, clockNow)
      farPool.begin()
      const near = x.lite && x.crowded?.() ? LOD_CROWD : LOD_BODY
      order.forEach((h, i) => {
        // nobody walks through the lens: a head within reach of it is not in the picture (lens.ts)
        if (lens) { const cut = h.dist < 1e8 && (h.o.rank ?? 2) >= lens.minRank && h.root !== speaker && !lens.keep?.(h.root) && (h.root.getWorldPosition(v1), inLens(eye, v1.x, v1.y, v1.z, h.o.height, lens.reach))
          if (cut || lensHidden(h.root)) lensHide(h.root, cut) } else if (lensHidden(h.root)) lensHide(h.root, false)
        // a face's small parts are a pixel or two past FINE metres: each was a draw call of its own, for every person
        if (h.dist < 1e8) { h.root.getWorldPosition(v1); const far = (h.o.rank ?? 2) > 0 && v1.distanceTo(eye) > FINE
          if (far !== h.far) { h.far = far; for (const f of h.fine) f.layers.mask = far ? 2 : 1 } }
        // enter and leave the skinned body at two distances and hold it half a second (skinTier.ts): no flicker at the line
        const on = skinnedNext({was: h.skinned, slot: i < x.max || !!x.lite && !!h.lod && i < x.max + LIGHT_MORE, dist: h.tier!, lite: !!x.lite, now: clockNow, since: h.tierAt ?? -1e9})
        if (on !== h.skinned) { h.skinned = on; h.s.fresh = true; h.tierAt = clockNow }
        // (`whole`: a game's one far man keeps his own clothes) past LOD_BODY metres a phone draws his light body on the same bones (one draw, ~4k triangles) instead of the full one
        if (h.lod) { const d = h.dist >= 0 ? (h.root.getWorldPosition(v2), v2.distanceTo(eye)) : 0; h.lodOn = h.dist >= 0 && !h.root.userData.whole && (i >= x.max - (h.lodOn ? 1 : 0) || d > near + (h.lodOn ? -0.6 : 0.6)) }
        { const shown = on && !(lensCut && h.dist >= 0 && (h.root.getWorldPosition(v2), sb.center.set(v2.x, v2.y + 0.9 * h.o.height / 1.75, v2.z), sb.radius = bodyReach(h.o.height), !lensF.intersectsSphere(sb)))
          if (h.model) h.model.visible = shown && !(h.lod && h.lodOn)
          if (h.model?.visible) h.updateYosef?.()
          if (h.lod) h.lod.visible = shown && !!h.lodOn }
        // a held prop hangs off the root, so a stand-in or far-tier body must not keep the skinned body's phone floating beside it
        if (h.prop && !on) h.prop.visible = false
        if (h.puff && !on) h.puff.visible = false
        const wasFar = h.farOn; h.farOn = false
        if (!(on && h.model) && h.dist >= 0 && h.dist < 1e8 && (h.o.rank ?? 2) > 0 && (h.root.getWorldPosition(v1), v1.distanceTo(eye) < DOLL_WAIT.near * narrow)) {
          h.dollAt ??= clockNow
          if (clockNow - h.dollAt < DOLL_WAIT.s) { if (h.classic) h.classic.visible = false; if (h.merged) h.merged.visible = false; return }
        } else h.dollAt = undefined
        // the far body: not the player, not who is spoken to once his own body is here, not somebody sitting; packed into the troupe's one draw
        if (!(on && h.model) && h.dist < 1e8 && (h.dist >= 0 || !h.model) && (h.o.rank ?? 2) > 0 && !h.root.userData.onPave && !lensHidden(h.root) && (h.root.getWorldPosition(v1), v1.distanceTo(eye) > (x.lite ? DOLL_TO + (wasFar ? -1 : 0) : farFrom))) {
          h.root.getWorldQuaternion(fq); fe.setFromQuaternion(fq, 'YXZ')
          if (farPool.put(h, v1.x, v1.y, v1.z, fe.y, h.o.height, topOf(h), h.o)) {
            h.farOn = true
            if (h.classic) h.classic.visible = false
            if (h.merged) h.merged.visible = false
            return
          }
        }
        const c = on && h.model ? h.classic : h.dist < 1e8 ? standIn(h) : h.classic
        // the far tier: past MERGED_FROM metres a stand-in is its one merged mesh (built once, the first time it is far)
        const far = !!c && !(on && h.model) && h.dist > MERGED_FROM && h.dist < 1e8
        if (far && c && !h.merged) { const u0 = c.userData as {base?: number}; u0.base ??= c.scale.x; const sv = c.scale.x; c.scale.setScalar(1); const mm = (x.lite ? mergeFar(h.fallback, c) : null) ?? mergeFigure(c); c.scale.setScalar(sv); if (mm) { mm.scale.setScalar(u0.base); h.root.add(mm); h.merged = mm } }
        if (h.merged) { h.merged.visible = far; const u0 = (c?.userData ?? {}) as {base?: number}; h.merged.scale.setScalar((u0.base ?? 1) / (h.root.scale.x || 1)) }
        if (c) { c.visible = !(on && h.model) && !(far && h.merged); const u = c.userData as {base?: number}; u.base ??= c.scale.x; c.scale.setScalar(u.base / (h.root.scale.x || 1)) }
      })
      // a look that waited goes on when nobody sees the change (swap.ts)
      if (waiting.size) {
        if (cam) { cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) }
        const now = performance.now() / 1000
        for (const [h, w] of waiting) {
          if (gone || h.dead || looks.get(h) !== w.look) { waiting.delete(h); continue }
          h.root.getWorldPosition(v1)
          const drawn = h.dist < 1e8, inView = drawn && (!cam || frustum.intersectsSphere(bs.set(v1.setY(v1.y + h.o.height / 2), Math.max(0.8, h.o.height * 0.7))))
          if (!swapNow({unseen: hidden, cut: cutNow, inView, dist: drawn ? v1.distanceTo(eye) : Infinity, heldFor: now - w.at, fresh: now - (h.madeAt ?? 0) < 0.7})) continue
          waiting.delete(h); strip(h); build(h, w.a)
        }
      }
      cutNow = false
      farPool.end()
      // everybody who is drawn stands on a soft shadow (nearest first, at most SHADOW_CAP)
      let n = 0
      for (const h of order) {
        if (n >= SHADOW_CAP || h.dist >= 1e8 || h.o.noBlob || h.root.userData.noFloor || lensHidden(h.root)) continue // (nothing under his feet: on a ladder, off an edge)
        h.root.getWorldPosition(sp); if (sp.distanceTo(eye) > (x.lite ? 40 : 70)) continue
        const w = h.o.height * (x.streetLight ? h.o.child ? 0.86 : 0.7 : h.o.child ? 0.46 : 0.4) // (in the real streets the shoes covered nearly all of it)
        sp.y += x.streetLight ? FOOT_SHADOW.street : FOOT_SHADOW.room; sq.setFromAxisAngle(up, h.root.rotation.y); ss.set(w, 1, w * 0.8)
        shadows.setMatrixAt(n++, sm.compose(sp, sq, ss))
      }
      shadows.count = n; shadows.instanceMatrix.needsUpdate = true
    },
    shadows,
    far: farPool.mesh,
    roots: () => all.map(h => h.root),
    count: () => ({made: all.length, skinned: all.filter(h => h.skinned && h.model && h.dist < 1e8).length, far: farPool.count}),
    dispose() {
      gone = true; waiting.clear(); inflight.clear(); owed.clear()
      // (another year, another street: what these people wore is given back with them)
      if (x.lite) dropLooks(new Set())
      for (const h of all) { h.dead = true; h.mixer?.stopAllAction(); if (h.model) h.mixer?.uncacheRoot(h.model); h.model?.traverse(n => { const sk = (n as THREE.SkinnedMesh).skeleton; if (sk) sk.dispose() }); if (h.classic) (h.classic.userData as {materials?: THREE.Material[]}).materials?.forEach(m => m.dispose()) }
      portraits.forEach(g => g.dispose()); portraits.clear()
      for(const cache of characterShapes.values())cache.forEach(g=>g.dispose())
      characterShapes.clear()
      olderPortraits.forEach(g => g.dispose()); olderPortraits.clear()
      shadows.removeFromParent(); shadows.dispose(); farPool.dispose(); (farPool.mesh.material as THREE.Material).dispose(); farPool.mesh.geometry.dispose(); mats.forEach(m => m.dispose()); own.forEach(d => d.dispose()); all.length = 0; faces.length = 0
    },
  }
}

function act(h: Human, name: string, layer: Layer): Act | null {
  const key = name + '.' + layer
  let A = h.acts.get(key)
  if (A === undefined) {
    const clip = h.asset!.clip(name, layer); if (!clip || !h.mixer) return null
    const a = h.mixer.clipAction(clip), once = ONCE.has(name), manual = name === 'walk' || name === 'run' || name === 'carry' || GAIT_CLIPS.has(name)
    if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true }
    A = {a, w: 0, want: 0, once, manual, dur: clip.duration, on: false}; h.acts.set(key, A)
  }
  return A
}
/** captured gaits played by the ground covered, not the clock */
const GAIT_CLIPS = new Set(['ual_walk', 'ual_walk_formal', 'cmu_stride', 'cmu_run'])
const want = (h: Human, name: string, layer: Layer, w: number) => { const A = act(h, name, layer); if (A && w > A.want) A.want = w }
/** a turn in the figure's own axes (x down/forward, y to his left, z a tilt) laid on a bone after the clips */
function turn(h: Human, bone: string, x: number, y: number, z: number): void {
  const b = h.b[bone], qb = h.qb[bone]; if (!b || !qb || (x === 0 && y === 0 && z === 0)) return
  q2.setFromEuler(e1.set(x, y, z, 'YXZ'))
  b.quaternion.multiply(q1.copy(h.qi[bone]!).multiply(q2).multiply(qb))
}
/* which clip a gesture is, what is laid over it and the hand it makes: bodyLanguage.ts GESTURE_READ (a triple of its own
   for every gesture; three talking clips used to stand for fifteen) */
/** the clips that carry the arms only (the legs keep walking or kneeling under them) */
const ARMS = new Set(['hand_on_shoulder', 'hug', 'ruffle_hair', 'put_scarf_on', 'child_on_shoulders_carrier'])

/** the fingers of a gesture whose arms are the clip's own (every pose of holds.ts brings its own) */
const GEST_HAND: Partial<Record<Gesture, ShapeName>> = {shoulder: 'laid', ruffle: 'rest', wave: 'open', cheer: 'fist', scarfOn: 'pinch', hug: 'laid', hold: 'hold', held: 'hold', nod: 'rest', laugh: 'loose', kick: 'loose'}
/** a gesture whose arms are a pose of their own (holds.ts); the others are the clip's */
const GEST_HOLD: Partial<Record<Gesture, HoldName>> = {open: 'open', point: 'point', shrug: 'shrug', lift: 'lift', thumb: 'thumb', give: 'give', carryKid: 'carryKid', play: 'play'}
/** where his lips are now, in the body's own frame: under his eyes, carried by his head */
function lips(rig: Rig, out: THREE.Vector3): THREE.Vector3 {
  const A = rig.A, k = A.k, eye = A.p.eye_l, head = A.p.head!
  out.set(0, (eye ? eye.y - head.y : 0.04 * k) - 0.068 * k, (eye ? eye.z - head.z : 0.1 * k) + 0.018 * k)
  LIP_Q.copy(A.q.head!).invert().premultiply(rig.j.head.q)
  return out.applyQuaternion(LIP_Q).add(rig.j.head.p)
}
const LIP_Q = new THREE.Quaternion()
/** a cigarette: 9 cm, its filter toward −y and its ember at +y; a little thicker than life, so it reads across a street */
function cigarette(): THREE.BufferGeometry {
  return paintedParts([[new THREE.CylinderGeometry(0.0055, 0.0055, 0.062, 7).translate(0, 0.008, 0), '#f1efe9'], [new THREE.CylinderGeometry(0.0057, 0.0057, 0.026, 7).translate(0, -0.036, 0), '#c98a55'], [new THREE.SphereGeometry(0.0062, 7, 5).translate(0, 0.04, 0), '#ff6a2a']])
}
/** a bottle of SUNNY (lib/life/products.ts) in the fist: brown glass, its blue label, and no cap: he drinks from it (owner, 31.12.2026); the neck toward +y */
function beerBottle(): THREE.BufferGeometry {
  const v = (x: number, y: number) => new THREE.Vector2(x, y)
  return paintedParts([[new THREE.LatheGeometry([v(0, -0.09), v(0.029, -0.09), v(0.031, -0.083), v(0.031, 0.03), v(0.026, 0.055), v(0.0135, 0.085), v(0.0125, 0.133), v(0.0138, 0.135), v(0.0138, 0.139), v(0.0095, 0.139), v(0.0088, 0.122), v(0, 0.122)], 12), '#4a2612'], [new THREE.CylinderGeometry(0.0316, 0.0316, 0.066, 12, 1, true).translate(0, -0.03, 0), '#2f6fb0'], [new THREE.CylinderGeometry(0.0319, 0.0319, 0.02, 12, 1, true).translate(0, -0.026, 0), '#f4efe4']])
}
/** a soft round of breath */
function puff(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')
  if (g) for (const [x, y, r, a] of [[30, 34, 27, .7], [22, 28, 16, .4], [42, 26, 15, .4]] as const) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64) }
  return new THREE.CanvasTexture(c)
}
/** where an idle's hands are */
const IDLE_HOLD: Partial<Record<IdleKind, HoldName>> = {loose: 'clasp', hip: 'hip', crossed: 'crossed', pockets: 'pockets', behind: 'behind', phone: 'phone', paper: 'paper', count: 'count', bounce: 'bounce', camera: 'camera', watch: 'watch', drum: 'slap', smoke: 'smoke', beer: 'beer'}
/** a drag or a mouthful: every so many seconds, for a part of them */
const SIP: Record<'smoke' | 'beer', readonly [number, number]> = {smoke: [10, 0.24], beer: [16, 0.2]}
/** how far down an idle looks (radians of the head) */
const IDLE_DOWN: Partial<Record<IdleKind, number>> = {phone: 0.42, paper: 0.34, count: 0.45, drum: 0.12, bounce: 0.3, pockets: 0.04}

const seatAt = new THREE.Vector3(), rideQ = new THREE.Quaternion(), rideP = new THREE.Quaternion(), rideE = new THREE.Euler()
/**
 * Seated on the bicycle (wheels.ts BIKE), his root on the road under it: the hips on the saddle, tipped a little forward,
 * then each leg reaches for its own pedal (two bones, the knee over the foot) and the foot lies on it: the heel a little
 * down as he pushes, a little up as the pedal comes round. Nothing slides: the sole is wherever the pedal is.
 */
function rideBike(h: Human, cy: NonNullable<Pose['cycle']>): void {
  const on = cy.on ?? 1; if (on < 1) { mountBike(h, cy, on); return }
  const p = h.b.pelvis, qb = h.qb.pelvis; if (!p?.parent || !qb || !h.model) return
  const k = cy.size, sc = h.scale
  h.root.updateWorldMatrix(true, true); h.root.getWorldQuaternion(rideQ)
  // the pelvis faces the way he rides: level, tipped forward, and given a little to the leg that pushes
  p.parent.getWorldQuaternion(rideP).invert()
  p.quaternion.copy(rideP).multiply(rideQ).multiply(q1.setFromEuler(rideE.set(0.2 + 0.08 * cy.push + 0.12 * (cy.stand ?? 0), 0, Math.sin(cy.crank) * -0.02, 'YXZ'))).multiply(qb)
  // the hip joints a hand's breadth over the saddle (the bone's own place against his thighs is his skeleton's)
  p.updateMatrixWorld(true); h.b.thigh_l!.getWorldPosition(v1); h.b.thigh_r!.getWorldPosition(v2); v1.lerp(v2, 0.5)
  // up on the pedals when he rides fast: off the saddle, over the crank, his weight going from foot to foot
  const st = cy.stand ?? 0
  h.root.localToWorld(seatAt.set(Math.sin(cy.crank) * 0.035 * st * k / sc, (BIKE.seatY + 0.075 + 0.085 * st) * k / sc, (BIKE.seatZ + 0.015 + 0.13 * st) * k / sc)).sub(v1); p.getWorldPosition(v2).add(seatAt); p.position.copy(p.parent.worldToLocal(v2)); p.updateMatrixWorld(true)
  for (const [s, side, ph] of LEGS) {
    const foot = h.b['foot_' + s], calf = h.b['calf_' + s], fq = h.qb['foot_' + s]; if (!foot || !calf || !fq) continue
    const a = cy.crank + ph, pitch = 0.16 - 0.2 * Math.cos(a) * 0.6 + 0.14 * Math.max(0, Math.sin(a)), ch = Math.cos(pitch), sh = Math.sin(pitch), back = 0.115, up = 0.105
    // the ankle over and behind the ball of the foot, turned with the foot's own pitch (toes down is +)
    h.root.localToWorld(v1.set(side * BIKE.pedalX * 0.94 * k / sc, (BIKE.crankY + Math.sin(a) * BIKE.crank + up * ch + back * sh) * k / sc, (BIKE.crankZ + Math.cos(a) * BIKE.crank - back * ch + up * sh) * k / sc))
    reachTwoBone(h.b['thigh_' + s]!, calf, foot, v1, 1, 0.995)
    h.b['thigh_' + s]!.updateMatrixWorld(true); calf.getWorldQuaternion(rideP).invert()
    foot.quaternion.copy(rideP).multiply(rideQ).multiply(q1.setFromEuler(rideE.set(pitch, side * 0.06, 0, 'YXZ'))).multiply(fq); foot.updateMatrixWorld(true)
  }
}
/** how far beside the bicycle he stands before he gets on it (metres, for a rider of 1.78 m), and how far that is still to go */
export const BESIDE = 0.42
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const besideAt = (on: number): number => BESIDE * (1 - ease(0.22, 0.74, on))
/**
 * Getting on (0 … 1, and backwards getting off): he stands on the bicycle's left with both hands on the bars, his weight
 * goes to the left foot, the right leg swings back and over the rear wheel, he sits, and the left foot leaves the ground
 * last. His root goes from beside it to under it (`besideAt`); every foot is put where the BICYCLE has it, so the standing
 * foot stays where it stands while the rest of him moves.
 */
const SWING: readonly (readonly [number, number, number])[] = [[0.33, 0.09, 0.0], [0.36, 0.3, -0.34], [0.2, 0.86, -0.72], [-0.06, 1.0, -0.62], [-0.24, 0.72, -0.26]]
const swingAt = (t: number, i: 0 | 1 | 2) => { const f = clamp(t, 0, 1) * (SWING.length - 1), a = Math.min(SWING.length - 2, Math.floor(f)), u = f - a, g = (n: number) => SWING[clamp(n, 0, SWING.length - 1)]![i], p0 = g(a - 1), p1 = g(a), p2 = g(a + 1), p3 = g(a + 2)
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u) }
const mountN = new THREE.Vector3(), mountT = new THREE.Vector3(), mountQ = new THREE.Quaternion()
function mountBike(h: Human, cy: NonNullable<Pose['cycle']>, on: number): void {
  const p = h.b.pelvis, qb = h.qb.pelvis; if (!p?.parent || !qb || !h.model) return
  const k = cy.size, sc = h.scale, ox = besideAt(on), sit = ease(0.26, 0.76, on), over = ease(0.14, 0.8, on), swing = Math.sin(Math.PI * over), own = ease(0, 0.12, on)
  h.root.updateWorldMatrix(true, true); h.root.getWorldQuaternion(rideQ)
  // where his feet are of themselves, before the hips move them
  const feet = LEGS.map(([s]) => h.b['foot_' + s]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3())
  p.parent.getWorldQuaternion(rideP).invert()
  mountQ.copy(rideP).multiply(rideQ).multiply(q1.setFromEuler(rideE.set(0.2 * sit + 0.3 * swing, 0.12 * swing, 0.3 * swing, 'YXZ'))).multiply(qb)
  p.quaternion.slerp(mountQ, own)
  p.updateMatrixWorld(true); h.b.thigh_l!.getWorldPosition(v1); h.b.thigh_r!.getWorldPosition(v2); v1.lerp(v2, 0.5)
  mountN.copy(v1); h.root.worldToLocal(mountN)
  mountT.set(-ox * k / sc, (BIKE.seatY + 0.075) * k / sc, (BIKE.seatZ + 0.015) * k / sc)
  // over, not through, the saddle: the hips come across a little high, and he lets himself down on it
  mountT.lerpVectors(mountN, mountT, sit); mountT.y += 0.075 * Math.sin(Math.PI * ease(0.3, 0.9, on)) * k / sc
  h.root.localToWorld(seatAt.copy(mountT)).sub(v1); p.getWorldPosition(v2).add(seatAt); p.position.copy(p.parent.worldToLocal(v2)); p.updateMatrixWorld(true)
  LEGS.forEach(([s, side, ph], n) => {
    const foot = h.b['foot_' + s], calf = h.b['calf_' + s], fq = h.qb['foot_' + s]; if (!foot || !calf || !fq) return
    const a = cy.crank + ph, pedal = s === 'l' ? ease(0.78, 1, on) : ease(0.8, 0.97, on), t = s === 'l' ? null : over
    const px = side * BIKE.pedalX * 0.94, py = BIKE.crankY + Math.sin(a) * BIKE.crank + 0.12, pz = BIKE.crankZ + Math.cos(a) * BIKE.crank - 0.1
    const gx = t === null ? BESIDE + 0.09 : swingAt(t, 0), gy = t === null ? 0.09 + 0.03 * swing : swingAt(t, 1), gz = t === null ? 0.01 : swingAt(t, 2)
    v1.set((lerp(gx, px, pedal) - ox) * k / sc, (lerp(gy, py, pedal) + (s === 'l' ? 0.06 * Math.sin(Math.PI * pedal) : 0)) * k / sc, lerp(gz, pz, pedal) * k / sc)
    h.root.localToWorld(v1); v1.lerpVectors(feet[n]!, v1, own)
    reachTwoBone(h.b['thigh_' + s]!, calf, foot, v1, 1, 0.995)
    h.b['thigh_' + s]!.updateMatrixWorld(true); calf.getWorldQuaternion(rideP).invert()
    const down = t === null ? 0.35 * swing * (1 - pedal) : 0.9 * swing
    mountQ.copy(rideP).multiply(rideQ).multiply(q1.setFromEuler(rideE.set(down + 0.12 * pedal, side * 0.06, 0, 'YXZ'))).multiply(fq)
    foot.quaternion.slerp(mountQ, own); foot.updateMatrixWorld(true)
  })
}

/** how a hand lies on the bicycle's grip, in the rider's own axes (kept beside the bind pose, `qb`): the back of the hand on
 *  the line of the forearm, the knuckles along the grip, the thumb to the middle, whatever way this body's hands were modelled */
function gripPose(h: Human, inv: THREE.Quaternion): void {
  const basis = (fwd: THREE.Vector3, thumb: THREE.Vector3) => { const f = fwd.clone().normalize(), a = thumb.clone().addScaledVector(f, -thumb.dot(f)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, a, f.clone().cross(a))) }
  for (const [s, side] of LEGS) {
    const hand = h.b['hand_' + s], mid = h.b['middle_01_' + s], idx = h.b['index_01_' + s], pin = h.b['pinky_01_' + s]; if (!hand || !mid || !idx || !pin) continue
    const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3()).applyQuaternion(inv), was = basis(at(mid).sub(at(hand)), at(idx).sub(at(pin)))
    const now = basis(new THREE.Vector3(side * 0.2, -0.22, 0.95), new THREE.Vector3(-side, 0, 0.24))
    h.qb['grip_' + s] = now.multiply(was.invert()).multiply(hand.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv))
  }
}
function gripBars(h: Human, s: 'l' | 'r', w: number): void {
  const hand = h.b['hand_' + s], q = h.qb['grip_' + s]; if (!hand?.parent || !q) return
  hand.parent.updateWorldMatrix(true, false); hand.parent.getWorldQuaternion(rideP).invert(); h.root.getWorldQuaternion(rideQ)
  hand.quaternion.slerp(rideP.multiply(rideQ).multiply(q), w)
}
const LEGS = [['l', 1, 0], ['r', -1, Math.PI]] as const

/** the middle of his eyes in the world: his own, or where the eyes of somebody his height are while a simpler body stands for him */
function eyesOf(h: Human, out: THREE.Vector3): THREE.Vector3 {
  const l = h.b.eye_l, r = h.b.eye_r
  if (h.model && h.skinned && l && r) return out.setFromMatrixPosition(l.matrixWorld).lerp(EYE.setFromMatrixPosition(r.matrixWorld), 0.5)
  return out.setFromMatrixPosition(h.root.matrixWorld).setY(out.y + h.o.height * 0.93)
}
const EYE = new THREE.Vector3(), THERE = new THREE.Vector3()
/** the turn (down, to his left) that lays one eye on `at`, from where his head has got to */
function eyeOn(h: Human, eye: 'eye_l' | 'eye_r' | 'head', at: THREE.Vector3, out: {x: number; y: number}): void {
  const b = h.b[eye]!; b.updateWorldMatrix(true, false)
  EYE.copy(at).sub(eye === 'head' ? eyesOf(h, v1) : v1.setFromMatrixPosition(b.matrixWorld)).normalize().applyQuaternion(b.getWorldQuaternion(q1).multiply(h.qi[eye]!).invert())
  out.y = Math.atan2(EYE.x, EYE.z); out.x = Math.atan2(-EYE.y, Math.hypot(EYE.x, EYE.z))
}
const TWO = {x: 0, y: 0}, EYES = [['eye_l', 0], ['eye_r', 2]] as const

/** a hand from the lens the neck of a shirt lies over the skin (a centimetre toward us): the two were cut to be seen from across a road */
function nearFace(h: Human, on: boolean): void {
  if (!h.model) return
  h.model.userData.near = on
  h.model.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && (o === h.worn || /tint_top|tint_trim|_clothes/.test(m.name))) { m.polygonOffset = on; m.polygonOffsetFactor = on ? -2 : 0; m.polygonOffsetUnits = on ? -24000 : 0 } })
}

/** a lens stands close before his face (acts/face.ts): the body is moved under its own feet until his eyes are there, a boy's or a man's; before the hands reach */
function toEyes(h: Human, at: {y: number; z: number}, k: number): void {
  const l = h.b.eye_l, r = h.b.eye_r, m = h.model; if (!l || !r || !m) return
  h.root.updateWorldMatrix(true, false); m.updateMatrixWorld(true)
  h.root.worldToLocal(l.getWorldPosition(v1).lerp(r.getWorldPosition(v2), 0.5))
  const q = m.userData.toEyes ? k : 1; m.userData.toEyes = true
  m.position.x -= v1.x * q; m.position.y += (at.y / h.scale - v1.y) * q; m.position.z += (at.z / h.scale - v1.z) * q; HELD_FACE.raised = m.position.y * h.scale
}

/** the arms' scratch: one pose, one want, filled for whoever is posed (nothing is made per frame) */
const HOLD = newHold(), HOLD_IN: HoldIn = {t: 0, phase: 0, seed: 0, g: 0, yaw: 0, beat: 1, drum: false}
const WANT: ArmWant = {key: '', w: 1, aim: null, at: null, pole: null, turn: null, hang: 0, shape: SHAPES.rest, straight: 0, easy: 0}
const AT = new THREE.Vector3(), POLE = new THREE.Vector3(), TURN = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UP_Y = new THREE.Vector3(0, 1, 0)
const MIXED: Record<string, number> = {...SHAPES.rest}
const mixShape = (a: Shape, b: Shape, k: number): Shape => { for (const n of Object.keys(MIXED) as (keyof Shape)[]) MIXED[n] = a[n] + (b[n] - a[n]) * k; return MIXED as Shape }
/** on the bicycle: his hands on its grips and his feet on its pedals (a hand somewhere else, `reach`, leaves the bar) */
function ridesHands(h: Human, st: Pose, cy: NonNullable<Pose['cycle']>, R: Pose['reach'], L: Pose['reachL'], dt: number, live: boolean): void {
  const S = h.s, sc = h.scale, ez = live ? Math.min(1, dt * 4.5) : 1
  // (the wrist stands behind and a little over the grip his hand is closed on; `gripBars` turns the hand to it)
  // getting on and off he stands beside it: the grips stay where the bicycle has them
  const beside = besideAt(cy.on ?? 1)
  const bar = (side: number, out: THREE.Vector3) => h.root.localToWorld(out.set((side * (BIKE.gripX - 0.014) - beside) * cy.size / sc, (BIKE.gripY + 0.05) * cy.size / sc, (BIKE.gripZ - 0.08) * cy.size / sc))
  rideBike(h, cy)
  if (R) h.tR.set(R.x, R.y, R.z); else bar(-1, h.tR)
  if (L) h.tL.set(L.x, L.y, L.z); else bar(1, h.tL)
  S.ikR += (1 - S.ikR) * ez; S.ikL += (1 - S.ikL) * ez
  h.root.updateWorldMatrix(true, false); h.model!.updateMatrixWorld(true)
  reachTwoBone(h.b.upperarm_r!, h.b.lowerarm_r!, h.b.hand_r!, h.tR, S.ikR * S.ikR * (3 - 2 * S.ikR), 0.985, st.hang)
  reachTwoBone(h.b.upperarm_l!, h.b.lowerarm_l!, h.b.hand_l!, h.tL, S.ikL * S.ikL * (3 - 2 * S.ikL), 0.985, st.hang)
  if (!R) gripBars(h, 'r', S.ikR); if (!L) gripBars(h, 'l', S.ikL)
  if (h.rig && h.arms) { for (const s of SIDES) h.arms[s].shape = SHAPES.grip; fingers(h.rig, h.arms, ez, () => 0)
    // off it, his arms come down from the grips at an arm's own pace and his feet stand where the last one landed: no pop
    // (and getting on, they go to the grips from wherever they were, a pocket or a folded chest)
    const mounting = (cy.on ?? 1) < 1; if (mounting) readRig(h.rig)
    remember(h.rig, h.arms, dt, live && mounting) }
  if (h.stance) { h.stance.w = 0; h.stance.set = false }
}

/** a skirt goes with the knee that is ahead (cloth.ts) */
function skirtStep(h: Human, sit: boolean | undefined): void {
  if (h.lap.length && h.b.thigh_l && h.b.thigh_r) { const z = (t: THREE.Object3D, c?: THREE.Object3D) => c ? LEG.copy(c.position).applyQuaternion(t.quaternion).applyQuaternion(t.parent!.quaternion).applyQuaternion(t.parent!.parent!.quaternion).normalize().z : 0
    const gap = z(h.b.thigh_l, h.b.calf_l) - z(h.b.thigh_r, h.b.calf_r); for (const l of h.lap) { l.inf[l.l] = sit ? 0 : Math.max(0, gap); l.inf[l.r] = sit ? 0 : Math.max(0, -gap) } }
}

function poseHuman(h: Human, st: Pose, t: number, dt: number, classicPose: (f: THREE.Object3D, st: Pose, t: number, dt: number) => void): void {
  if (h.classic && h.classic.visible && (h.classic.userData as {J?: unknown}).J) classicPose(h.classic, st, t, dt)
  if (!h.model || !h.mixer || !h.asset || !h.skinned) return
  const S = h.s, a = h.asset, live = dt > 0 && !S.fresh, sc = h.scale
  const ez = (rate: number) => live ? Math.min(1, dt * rate) : 1
  const spIn = st.speed ?? 0
  S.sp += (spIn - S.sp) * ez(7)
  const sp = S.sp
  // the body's own turning: a head leads a turn
  { let d = h.root.rotation.y - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw = h.root.rotation.y; S.yr += ((live ? clamp(d / dt, -6, 6) : 0) - S.yr) * ez(8) }
  /* the legs: idle ↔ walk ↔ run by the pace, the stride played by the ground covered */
  // his own walk and run where they have arrived (motion.ts), LIFE's captured stride otherwise
  const M = h.motion, gw = M && M.walk !== 'walk' ? a.gait(M.walk) : null, gr = M && M.run !== 'run' ? a.gait(M.run) : null
  const walkName = gw ? M!.walk : 'walk', runName = gr ? M!.run : 'run', strideK = Math.min(1, M?.stride ?? 1)
  const wLen = (gw?.len ?? a.stride.walk) * strideK, wDur = gw?.dur ?? a.stride.walkT, rLen = (gr?.len ?? a.stride.run) * strideK, rDur = gr?.dur ?? a.stride.runT
  const B = gaitBand(BAND, sp, wLen, wDur, rLen, rDur, sc, walkName === 'cmu_stride'), moving = B.moving, run = B.run
  // a short step is the step with some of his standing in it, so the foot goes as far as the ground does
  const strides = B.moving > 0.01 ? Math.min(1, B.step / Math.max(0.25, B.moving)) * strideK : 1
  if (live) S.ph = (S.ph + dt * sp / B.cycle) % 1
  const sit = st.sit || st.ride, kneel = Math.max(st.kneel ?? 0, st.knees ? 1 : 0, (st.crouch ?? 0) * 0.6)
  const still = 1 - moving
  const gest = st.gesture ?? null
  const cheer = !!st.celebrate || !!st.scarfUp || gest === 'cheer'
  let full = sit ? 1 : kneel
  for (const A of h.acts.values()) A.want = 0
  // a child riding on somebody's shoulders holds on and waves (the pair's own clip), not a chair's sit
  if (st.ride && a.clip('child_on_shoulders_rider', 'full')) want(h, 'child_on_shoulders_rider', 'full', 1)
  // seated and talking: the library's seated talk, hands and all, once he is down (the stand-to-sit clip brings him down)
  // (the library's seated talk keeps a standing pelvis: played whole it floats him a chair's height over his seat, so the
  // legs and hips are always LIFE's own sit and the talk is only the chest, arms and hands over it, below)
  else if (sit) want(h, 'sit', 'full', 1)
  else if (kneel > 0) want(h, 'crouch_to_child', 'full', kneel)
  // a kick at the ball: the captured kick, once each time it starts (the hand-turned thigh is the code-built figure's)
  const kickClip = gest === 'kick' && !!a.clip('kick_ball', 'full')
  if (kickClip && !sit) { full = Math.max(full, 1); want(h, 'kick_ball', 'full', 1) }
  // hand in hand: the paired walk replaces the plain one while they move (mother and child)
  const pairWalk = (gest === 'hold' || gest === 'held') && !sit ? (gest === 'hold' ? 'hold_hand_walk_adult' : 'hold_hand_walk_child') : null
  const hasPair = !!pairWalk && !!a.clip(pairWalk, 'full')
  // his own way of standing (hood/streetWear.ts): only while nothing else has his body — no gesture, no line, no hand
  // somewhere, not seated, not riding, not kneeling — and only as much as he is standing still
  const talking = !!st.talk || (st.speak ?? 0) > 0.2
  const idle0: IdleKind | undefined = (st.idle ?? h.o.idle) && !st.busy && !gest && !cheer && !st.wave && !st.carry && !st.ticket && !sit && !kneel && !st.reach && !st.reachL && !st.cycle && !talking ? st.idle ?? (st.empty ? emptyHands(h.bare ?? '', h.o.idle!) : h.bare && !(h.drum && h.o.idle === 'drum') ? emptyHands(h.bare, h.o.idle!) : h.o.idle!) : undefined
  // (his ball is on the ground by him: he bounced a second one over it, 31.12.2026)
  const idleK: IdleKind | undefined = idle0 === 'bounce' && h.root.userData.hasBall ? 'weight' : idle0
  const pace = h.o.pace ?? 1, phase0 = h.o.phase ?? (S.seed % 1)
  const tb = t * pace
  // what the arms say (the chest, arms, neck and head), over whatever the legs are doing
  let up = 0, upName = '', gClip: readonly [string, number] | null = null
  if (cheer) { upName = 'cheer'; up = 1 }
  else if (st.wave) { upName = 'wave'; up = 1 }
  else if (st.carry) { upName = 'carry'; up = 1 }
  else if (st.ticket) { upName = 'talk_2'; up = 0.8 }
  else if (gest && (gAsset = a, gClip = gestureClip(gest, hasGestureClip))) { upName = gClip[0]; up = gClip[1] }
  // a person who talks talks with his hands too, when nothing else has them (the library's talking idle)
  else if (sit && (st.talk || (st.speak ?? 0) > 0.2) && a.clip('ual_sit_talk', 'up')) { upName = 'ual_sit_talk'; up = 0.6 }
  // seated and quiet: hands come to rest on the thighs (the library's seated idle), never hanging stiff beside the chair
  else if (sit && !st.ride && a.clip('ual_sit_idle', 'up')) { upName = 'ual_sit_idle'; up = 0.85 }
  else if ((st.talk || (st.speak ?? 0) > 0.2) && still > 0.5 && a.clip('ual_idle_talk', 'up')) { upName = 'ual_idle_talk'; up = 0.7 }
  // standing and talking with his hands to nobody we hear (the street's talkers); a point down the road now and then
  else if (idleK === 'talk' && a.clip('ual_idle_talk', 'up')) { upName = 'ual_idle_talk'; up = 0.75 * still }
  else if (idleK === 'talk' && a.clip('talk_2', 'up')) { upName = 'talk_2'; up = 0.6 * still }
  else if (idleK === 'point' && a.clip('talk_3', 'up')) { const b = idleBeat(tb, phase0, 11, 0.3); if (b > 0.02) { upName = 'talk_3'; up = 0.85 * b * still } }
  if (sit && upName === 'cheer') full = 0.35
  const lo = kickClip && !sit ? 0 : 1 - (sit ? 1 : kneel), bodyUp = (1 - full) * (1 - up)
  const pw = hasPair ? moving : 0
  // a hand on the hip, or hands held loosely in front: the captured idles of those (the rest stand his own idle, by his mien)
  // his own style of standing (bodyLanguage.ts): a weight shift of his own period and phase, a stoop by his age
  const style = styleOf(h)
  const idleWant = idleK === 'hip' ? 'idle_2' : idleK === 'loose' ? 'idle_3' : M && M.idle !== 'idle' ? M.idle : 'idle'
  // the clip of loosely held hands was drawn low: where no hold lifts them to his belly, both his hands lay in his lap the whole song (26.12.2026)
  const low = idleWant === 'idle_3' && idleK !== 'loose' && (!!st.busy || talking || still <= 0.4 || !!upName), idleName = !low && a.clip(idleWant, 'lo') ? idleWant : 'idle'
  want(h, idleName, 'lo', lo * (1 - moving * (pw > 0.5 ? 1 : strides))); want(h, walkName, 'lo', lo * moving * strides * (1 - run) * (1 - pw)); want(h, runName, 'lo', lo * moving * strides * run * (1 - pw))
  want(h, idleName, 'up', bodyUp * (1 - moving)); want(h, walkName, 'up', bodyUp * moving * (1 - run) * (1 - pw)); want(h, runName, 'up', bodyUp * moving * run * (1 - pw))
  if (hasPair) want(h, pairWalk!, 'full', pw)
  if (upName) want(h, upName, ARMS.has(upName) ? 'arms' : 'up', up * (1 - full) + (sit || kneel ? up * full : 0))
  // (somebody who was already sitting when the picture opened sits from its first frame: nothing is blended in)
  const rate = st.seated && !S.seated ? 1 : ez(5.5); S.seated = !!st.seated
  for (const A of h.acts.values()) {
    A.w += (A.want - A.w) * rate
    if (A.w < 0.004 && A.want === 0) { if (A.on) { A.a.stop(); A.on = false } A.w = 0; continue }
    if (!A.on) { A.on = true; A.a.reset(); A.a.play(); if (A.once && (S.fresh || st.seated)) A.a.time = A.dur; else if (!A.once && !A.manual) { A.a.time = (S.seed * 0.37 + phase0 * A.dur) % A.dur; A.a.timeScale = pace } }
    if (A.manual) { A.a.timeScale = 0; A.a.time = S.ph * A.dur }
    A.a.setEffectiveWeight(A.w)
  }
  h.mixer.update(live ? dt : 0)
  for (let i = 0; i < h.mem.length; i++) { const m = h.mem[i]!; if (m.b.quaternion.equals(m.last)) m.b.quaternion.copy(m.base); else m.base.copy(m.b.quaternion) }

  /* by hand, over the clips: a bend to somebody small, breath, the head and the eyes */
  S.bend += ((st.bend ?? 0) - S.bend) * ez(3.2)
  const breath = Math.sin(t * (st.panting ? 7 : 2.1) + S.seed) * (st.panting ? 0.035 : 0.012)
  const lean = (st.lean ?? 0) + S.bend * 0.5 + (st.stumble ? -0.25 : 0)
  if (S.gName !== (gest ?? '')) { S.gName = gest ?? ''; S.gT = 0 } else S.gT += dt
  const laugh = gest === 'laugh' || st.mood === 'laugh' ? 1 : 0, shake = laugh * Math.sin(t * 13 + S.seed)
  // his carriage over every clip: the lean into his walk, the chest he holds, the swing of his hips with each step
  const carry = M ? M.lean * (0.6 + 0.4 * moving) : 0, chest = M?.chest ?? 0, hips = M ? Math.sin(S.ph * Math.PI * 2) * M.swagger * moving : 0
  turn(h, 'spine_01', lean * 0.5 + carry * 0.5, hips, 0)
  turn(h, 'spine_02', lean * 0.5 - laugh * 0.03 + carry * 0.5 - chest * 0.5, -hips * 0.6, 0)
  // what his idle looks down at: the phone, the paper, the coins, his watch
  const idleDown = !idleK ? 0 : (idleK === 'watch' ? 0.42 * idleBeat(tb, phase0, 9, 0.22) : idleK === 'camera' ? -0.05 : IDLE_DOWN[idleK] ?? 0) * still
  let wantY = clamp(st.lookY ?? 0, -1.25, 1.25), wantX = clamp((st.lookDown ?? 0) + idleDown, -0.6, 0.7)
  // whom he looks at, and for how long (gaze.ts): an act's people, a held face and a lens that waits for his eyes are directed already
  const LK = h.look, says = talking || (st.speak ?? 0) > 0.05, staged = !!st.palm && !st.pass, directed = staged || (st.lookDown ?? 0) > 0.12 || st.eyeX !== undefined || st.eyeY !== undefined || h.o.hero && HELD_FACE.left > 0 || !!st.cycle || st.ride || !!st.stumble || cheer
  if (h.self) h.self.says = says
  const sees = !!LK && !!h.faces && !directed && h.dist < GAZE.dist, met = sees && !LK.on, found = sees && lookOn(LK, h.faces!, h.root, t, {yaw: st.gaze ? wantY : null, how: says ? 'speaks' : st.talk || (h.o.rank ?? 2) <= 1 || h.dist < 0 ? 'hears' : 'passes', fixed: !!st.awake || !!h.o.hero || !live,
    free: !h.o.hero && !gest && !upName && !st.busy && !st.lookY && !st.lookDown && !idleDown && run < 0.3 && kneel < 0.05})
  // (a face that is nowhere is looked at by nobody: one broken body never breaks another; and a scene that lifts his eyes well over
  //  that face, to a roof or a lens, is asking for the roof)
  let seen = sees && !!LK!.who && Number.isFinite(LK!.who.eyes(THERE).x), high = 0
  if (seen) { eyesOf(h, v1); v1.subVectors(THERE, v1); high = Math.atan2(-v1.y, Math.max(0.3, Math.hypot(v1.x, v1.z))); if ((st.lookDown ?? 0) < Math.min(-0.15, high - GAZE.over)) seen = false }
  const on = found && seen
  if (on) { const m = h.root.matrixWorld.elements, a = Math.atan2(v1.x, v1.z) - Math.atan2(m[8]!, m[10]!)
    wantY = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.2, 1.2) * 0.92; if ((st.lookDown ?? 0) <= 0) wantX = clamp(high, -GAZE.up, GAZE.down) * 0.92
    if (met && live && Math.abs(wantY - S.hy) > 0.35) S.blink = Math.min(S.blink, 0.02) }
  // off a face for a moment: only where there is one (told to look somewhere, with nobody there, he looks there)
  const aside = seen && !found && LK!.asked
  if (aside) { const back = says || (h.o.rank ?? 2) <= 1 || h.dist < 0; wantY = back ? clamp(wantY + LK!.ax * 0.3, -1.2, 1.2) : 0; wantX += back ? LK!.ay * 0.35 : 0 }
  S.hy += (wantY - S.hy) * ez(5.5); S.hx += (wantX - S.hx) * ez(5)
  const micro = (st.gaze ? 0.3 : 1) * still
  const nod = gest === 'nod' ? Math.sin(S.gT * 7.5) * 0.16 * Math.exp(-S.gT * 0.8) + 0.02 : 0
  const headY = S.hy + clamp(S.yr * 0.2, -0.45, 0.45) + (Math.sin(t * 0.31 + S.seed) * 0.06 + Math.sin(t * 0.83 + S.seed) * 0.025) * micro
  const headX = S.hx - S.bend * 0.3 - (M ? M.chin + M.lean * 0.6 : 0) + nod - laugh * 0.1 + shake * 0.02 + (st.mood === 'proud' ? -0.07 : 0) + Math.sin(t * 0.43 + S.seed * 2) * 0.025 * micro
  const rhythm = h.cadence
  const accent = rhythm && !gest ? Math.pow(Math.max(0, Math.sin(t * rhythm[1] * 6.283 + S.seed)), 4)
    * clamp(st.speak ?? (st.talk ? 1 : 0), 0, 1) * still : 0
  const tilt = accent * (rhythm?.[3] ?? 0) + (st.mood === 'warm' || st.mood === 'smile' ? 0.05 : 0) * Math.sin(S.seed) + Math.sin(t * 0.27 + S.seed) * 0.02 * micro
  turn(h, 'spine_03', breath + shake * 0.012, headY * 0.14, 0)
  turn(h, 'neck_01', headX * 0.4, headY * 0.36, tilt * 0.5)
  turn(h, 'head', headX * 0.6, headY * 0.5, tilt)
  // what the gesture says over its clip (bodyLanguage.ts overlayPose): shoulders up in a shrug, the chest in a laugh, the
  // head to the hand that offers; and, standing, his own weight shift and the stoop of his years
  const ov = gest ? overlayPose(GESTURE_READ[gest].overlay, S.gT, S.seed, st.gestureYaw ?? 0, OV) : null
  // (the player keeps his own carriage, heroMotion: no stoop or sway laid on him)
  const own = h.o.rank === 0 ? 0 : 1
  const sway = idleSway(style, t) * still * (gest || sit ? 0.3 : 1) * own, stoop = sit ? 0 : style.stoop * own
  turn(h, 'spine_01', 0, 0, sway)
  turn(h, 'spine_02', stoop * 0.6 + (ov?.spineX ?? 0), ov?.spineY ?? 0, -sway * 0.6)
  turn(h, 'spine_03', stoop * 0.4, 0, 0)
  turn(h, 'head', -style.chin * own + (ov?.headX ?? 0), 0, ov?.headZ ?? 0)
  if (ov && (ov.clavL || ov.clavR)) { turn(h, 'clavicle_l', 0, 0, ov.clavL); turn(h, 'clavicle_r', 0, 0, ov.clavR) }
  // a captured walk looks at the ground before its feet: whoever walks up to somebody looks at that person instead,
  // and whoever just walks looks where he is going (the player's own carriage is heroMotion's)
  if ((st.gaze || own) && moving > 0.02 && !sit && !kneel && h.model && h.b.head && h.qi.head) {
    h.b.head.updateWorldMatrix(true, false); v1.set(0, 0, 1).applyQuaternion(h.qi.head).applyQuaternion(h.b.head.getWorldQuaternion(q1)).applyQuaternion(h.model.getWorldQuaternion(q2).invert())
    const low = clamp(Math.atan2(-v1.y, Math.hypot(v1.x, v1.z)) - S.hx - (st.gaze ? 0 : 0.1), 0, 0.8) * Math.min(1, moving * 1.6); turn(h, 'neck_01', -low * 0.4, 0, 0); turn(h, 'head', -low * 0.6, 0, 0)
  }
  if (st.ride) { turn(h, 'thigh_l', 0, 0.42, 0); turn(h, 'thigh_r', 0, -0.42, 0) }
  // on a bicycle: his hips and his feet are put on it below (`rideBike`); here the back: a little over the bars, the chest open
  const cy = st.cycle
  if (cy) { const push = cy.push, rock = Math.sin(cy.crank) * (0.018 + 0.03 * push)
    turn(h, 'spine_01', 0.05 + 0.09 * push, 0, rock); turn(h, 'spine_02', 0.05 * push, 0, -rock * 0.7); turn(h, 'spine_03', -0.05, 0, -rock * 0.3)
    turn(h, 'neck_01', -0.08 - 0.05 * push, 0, 0); turn(h, 'head', -0.07 - 0.05 * push, 0, 0) }
  if (gest === 'kick' && !kickClip) { const kk = Math.sin(clamp(S.gT / 0.45, 0, 1) * Math.PI); turn(h, 'thigh_r', -kk * 1.0, 0, 0) }
  // the player's own walk and stance (owner, 21.12.2026: sure of himself, unhurried, a little swagger; heroGait.ts): only
  // him, only on his feet with his body his own (a gesture, a line or a look somewhere keeps only the posture)
  if (carriesHeroGait(h.o)) { turning = h
    CIN.walk = moving * (1 - run); CIN.still = still; CIN.t = t; CIN.seed = S.seed; CIN.dt = dt; CIN.live = live
    CIN.busy = !!(gest || talking || upName || st.gaze); CIN.on = !sit && !kneel && !cy && !st.carry && !cheer
    heroCarriage(h, CIN, turnHero); turning = null }
  // what he reads, his years or his walk hold his head down: before a face it comes up (or goes down) to it, and goes back after
  if (LK && (on || Math.abs(LK.nod) > 0.004)) { let goal = 0; if (on) { eyeOn(h, 'head', THERE, TWO); goal = clamp(TWO.x * 0.88, -0.75, 0.6) }
    LK.nod += (goal - LK.nod) * ez(on ? 6 : 4); turn(h, 'neck_01', LK.nod * 0.4, 0, 0); turn(h, 'head', LK.nod * 0.6, 0, 0) } else if (LK) LK.nod = 0
  // the eyes get there before the head, and are never quite still
  if (live) { S.sac -= dt; if (S.sac < 0) { S.sac = 0.5 + Math.random() * (st.gaze ? 2.4 : 1.5); const r = st.gaze ? 0.12 : 0.45; S.sx = (Math.random() - 0.5) * 2 * r; S.sy = (Math.random() - 0.5) * r } }
  // the act where he holds his own face straight: a lens waits for his eyes, and parts of his face are held (face.ts HELD_FACE)
  const wired = h.o.hero && HELD_FACE.left > 0; if (wired) HELD_FACE.left--
  const ex = clamp((wired ? HELD_FACE.eyeX : st.eyeX ?? 0) + S.sx + clamp((wantY - S.hy) * 2.2, -1, 1), -1, 1) * 0.42, ey = clamp(-(wired ? HELD_FACE.eyeY : st.eyeY ?? 0) + S.sy + clamp((wantX - S.hx) * 2, -0.8, 0.8), -1, 1) * 0.3
  if (on) { // the two eyes finish what the head began, each from its own place, with the small moves of eyes that read a face
    const E = LK!.e, near = Math.min(1, 0.9 / Math.max(0.3, THERE.distanceTo(eyesOf(h, v2)))), k = ez(24)
    for (const [e, i] of EYES) { eyeOn(h, e, THERE, TWO); E[i] = E[i]! + (clamp(TWO.x + S.sy * 0.18 * near, -GAZE.eyeY, GAZE.eyeY) - E[i]!) * k; E[i + 1] = E[i + 1]! + (clamp(TWO.y + S.sx * 0.24 * near, -GAZE.eyeX, GAZE.eyeX) - E[i + 1]!) * k; turn(h, e, E[i]!, E[i + 1]!, 0) }
  } else { const k = ez(16)
    for (const [e, i] of EYES) { if (LK) { LK.e[i] = LK.e[i]! + ((aside ? clamp(ey + LK.ay, -GAZE.eyeY, GAZE.eyeY) : ey) - LK.e[i]!) * k; LK.e[i + 1] = LK.e[i + 1]! + ((aside ? clamp(ex + LK.ax, -GAZE.eyeX, GAZE.eyeX) : ex) - LK.e[i + 1]!) * k; turn(h, e, LK.e[i]!, LK.e[i + 1]!, 0) } else turn(h, e, ey, ex, 0) } }

  for (const l of h.lap) l.inf[l.i] = l.inf[l.i]! + ((sit ? 1 : 0) - l.inf[l.i]!) * ez(6)
  skirtStep(h, sit)
  /* the feet on the ground, the hands where they belong, and nothing of him inside himself */
  const R = st.reach, L = st.reachL, rig = h.rig
  if (!cy) { S.ikR -= S.ikR * ez(6); S.ikL -= S.ikL * ez(6) } // (off the bicycle his hands forget its grips: the next ride reaches for them again)
  if (!(wired && HELD_FACE.eyes) && h.model.userData.toEyes) { h.model.userData.toEyes = false; h.model.position.set(0, 0, 0) }
  for (const x of h.scarf ?? []) if (wired && HELD_FACE.bare) { x.userData.was ??= x.visible; x.visible = false } else if (x.userData.was !== undefined) { x.visible = x.userData.was as boolean; delete x.userData.was }
  if (cy) ridesHands(h, st, cy, R, L, dt, live)
  else if (rig) {
    h.root.updateWorldMatrix(true, false); h.model.updateWorldMatrix(false, false)
    if (h.floor) liftGround(rig, h.ground!)
    readRig(rig)
    const onFeet = sit || kneel > 0 || kickClip || gest === 'kick' || st.stumble ? 0 : still
    stand(rig, h.stance!, h.root, onFeet > 0.35 ? 1 : 0, dt, live)
    // what he reaches for is further than his arm: he bends to it (toward.ts), before the arms are laid
    if (!st.ride && !(wired && HELD_FACE.eyes)) { REACHES.r = R ? h.model.worldToLocal(REACH_R.set(R.x, R.y, R.z)) : null; REACHES.l = L ? h.model.worldToLocal(REACH_L.set(L.x, L.y, L.z)) : null
      if (REACHES.r || REACHES.l || h.toward!.w > 0) goToward(rig, h.toward!, REACHES, h.stance!.w > 0.6 ? h.stance! : null, !!sit, dt, live, st.palm ? 0.6 * rig.A.hand : 0) }
    if (sit && !st.ride) { const down = h.acts.get('sit.full')?.w ?? 0; if (down > 0.6) seatFeet(rig, (down - 0.6) / 0.4) }
    if (h.floor && h.dist < SOLE.near) { footGround(rig, h.ground!, h.floor, !staged && !sit && kneel < 0.05 && !kickClip && !h.root.userData.hop && !h.root.userData.noFloor && h.root.userData.seatY === undefined, moving > 0.25, dt, live); if (h.lap.length) skirtStep(h, sit) }
    // what the arms are doing: a gesture's own pose, then his idle's, then what his standing clip was drawn as
    const calm = still > 0.4 && !sit && !kneel
    let hold: HoldName | undefined = gest ? GEST_HOLD[gest] : idleK && calm ? IDLE_HOLD[idleK] : calm && !upName && !talking && !st.busy ? CLIP_HOLD[idleName] : undefined
    if (hold === 'slap' && h.drum) hold = 'drum'
    if (hold) hold = onSkirt(hold, rig.A)
    // (his left hand is full: he does not fold his arms round a bag)
    if (h.carries && (hold === 'clasp' || hold === 'crossed' || hold === 'behind')) hold = 'hip'
    let holdW = 1
    if (hold) {
      HOLD_IN.t = tb; HOLD_IN.phase = phase0; HOLD_IN.seed = S.seed; HOLD_IN.g = S.gT; HOLD_IN.yaw = st.gestureYaw ?? 0; HOLD_IN.drum = !!h.drum
      HOLD_IN.beat = hold === 'watch' ? idleBeat(tb, phase0, 9, 0.22) : hold === 'camera' ? idleBeat(tb, phase0, 12, 0.28) : hold === 'smoke' || hold === 'beer' ? idleBeat(tb, phase0, ...SIP[hold]) : 1
      layHold(HOLD, hold, rig.A, HOLD_IN); if (hold === 'shrug') holdW = ov?.ik ? ov.ik / 0.6 : 0
    }
    // a lens that waits for his eyes moves the whole body to it, once he stands and before his hands reach (acts/face.ts)
    if (wired && HELD_FACE.eyes) { toEyes(h, HELD_FACE.eyes, ez(4)); h.model.updateMatrixWorld(true) }
    const lap = sit && !st.ride && !gest && !cheer && !st.busy && upName === 'ual_sit_idle'
    const k = rig.A.k
    for (const s of SIDES) {
      const W = WANT, to = s === 'r' ? R : L, aim = hold && HOLD[s].on ? HOLD[s] : null, side = s === 'r' ? -1 : 1
      W.key = ''; W.w = 1; W.aim = null; W.at = W.pole = null; W.turn = null; W.hang = st.hang ?? 0; W.straight = 0; W.easy = gest || cheer || st.busy || st.ride ? 0 : 1
      W.shape = SHAPES[run * moving > 0.4 ? 'loose' : gest ? GEST_HAND[gest] ?? 'rest' : cheer ? 'fist' : st.wave && s === 'r' ? 'open' : st.carry ? 'hold' : 'rest']
      if (gest === 'wave' && s === 'l') W.shape = SHAPES.rest
      if (cheer) W.straight = 0.85; else if (run * moving > 0.4) W.straight = 0.5
      W.palm = false; W.grasp = 0; const under = st.flat === 'under' || st.flat === (s === 'r' ? 'under-r' : 'under-l'); if (to) { W.key = 'reach'; W.palm = !!st.palm; W.at = h.model.worldToLocal(AT.set(to.x, to.y, to.z)); if (st.tip === s) { W.turn = TURN; W.palm = true; fingerHand(rig, s, AT, TURN); W.shape = SHAPES.point } else if (st.flat === true || st.flat === s || under) { W.turn = TURN; flatHand(rig, s, AT, TURN, under); W.shape = SHAPES.laid } else if (st.joins?.hand === s) { W.turn = TURN; handInHand(rig, s, AT, st.joins.over, TURN); /* palm on palm: the two wrists were put on one point, and his fingers hung open under the small hand (26.12.2026) */ W.palm = true; W.grasp = st.joins.over ? 0.7 : 0.3; W.shape = SHAPES.grip } }
      // (what hangs from his hand hangs: a cushion stood upright over a raised fist, 26.12.2026)
      else if (cheer && !(s === 'l' && h.carries && !sit && !kneel) && cheerAim(rig, s, AT)) { W.key = 'cheer'; W.at = AT }
      // hand in hand: the same height over the ground for the man and the child
      else if ((gest === 'hold' && s === 'r') || (gest === 'held' && s === 'l')) { W.key = 'hand'; W.at = AT.set(side * 0.27 / sc, 0.74 / sc, 0.03 / sc) }
      else if (aim) { W.key = hold!; W.aim = aim; W.w = holdW * aim.w; W.shape = aim.shape }
      else if (lap) { W.key = 'lap'; W.at = AT; W.pole = POLE; W.turn = TURN; lapAim(rig, s, AT, POLE, TURN); W.shape = SHAPES.laid }
      // what he carries hangs from an arm that hangs, walking or standing: never held out level by a talking hand
      else if (s === 'l' && h.carries && !sit && !kneel) { W.key = 'bag'; W.at = AT.set(0.26 * k, rig.A.hipY - 0.14 * k, (0.02 + 0.05 * Math.sin(S.ph * Math.PI * 2) * moving) * k); W.shape = SHAPES.grip; W.straight = 0.6 }
      if (st.joins?.hand === s && to) W.shape = mixShape(SHAPES.rest, SHAPES.grip, st.joins.over ? 0.86 : 0.34); else if (st.grip && st.tip !== s && st.flat !== true && st.flat !== s && !under && to) /* a hand that has nothing in it does not hold: it hangs open beside him (fists on nothing, 25.12.2026) */ { W.shape = mixShape(W.shape, SHAPES.grip, st.grip); W.grasp = Math.min(1, st.grip) }
      if (s === 'r' && st.pinch && to) W.shape = mixShape(SHAPES.rest, SHAPES.pinch, st.pinch)
      const a = h.arms![s]
      layOne(rig, h.arms!, s, W, dt, live)
      // (a child on his shoulders, somebody in his arms: that is not his own body)
      if (!st.ride && !(a.touch && a.w > 0.6)) guardArm(rig, s, h.o.outfit && !h.o.jersey ? 0.006 : 0)
    }
    if (h.arms!.l.w < 0.5 && h.arms!.r.w < 0.5 && !st.ride && gest !== 'hug') partHands(rig)
    remember(rig, h.arms!, dt, live && sp < 2.6 && !st.ride)
    if (h.dist < 16 || S.fresh) fingers(rig, h.arms!, live ? Math.min(1, dt * 9) : 1, s => Math.sin(t * 0.63 + S.seed + (s === 'l' ? 1.9 : 0)) * 0.7 + Math.sin(t * 0.29 + S.seed * 1.7) * 0.3)
  }

  for (let i = 0; i < h.mem.length; i++) { const m = h.mem[i]!; m.last.copy(m.b.quaternion) }

  if (idleK && idleK !== h.o.idle && HOLDS[idleK]) h.give?.(idleK)
  /* what his idle holds, in the hand that holds it, turned to his face (the ball drops from the hand to the ground and back) */
  if (h.prop) {
    const kind = idleK === 'bounce' ? 'ball' : idleK ? HOLDS[idleK] : undefined, w = h.arms ? Math.min(h.arms.r.w, kind === 'ball' || kind === 'phone' || kind === 'cig' || kind === 'bottle' ? 1 : h.arms.l.w) : 0
    const on = !!kind && !!rig && still > 0.6 && w > 0.75
    h.prop.visible = on
    if (on && rig) {
      const P = h.prop, bw = h.model.scale, J = rig.j.hand_r
      palmOf(rig, 'r', v1, kind === 'ball' ? 0.9 : kind === 'bottle' ? 0.72 : 1.05)
      if (kind === 'cig' || kind === 'bottle') {
        // the cigarette crosses the fingers and points away from the palm; the bottle stands in the fist, its neck by the thumb
        q2.copy(J.q).multiply(q1.copy(rig.A.q.hand_r!).invert()); v2.copy(rig.A.palm.r).applyQuaternion(q2); AT.copy(rig.A.point.r).applyQuaternion(q2)
        POLE.crossVectors(AT, v2).normalize(); AT.crossVectors(v2, POLE).normalize()
        if (kind === 'cig') { v1.addScaledVector(AT, 0.06 * rig.A.k).addScaledVector(v2, 0.005); P.quaternion.setFromRotationMatrix(M4.makeBasis(POLE, v2.negate(), AT)) }
        else { v1.addScaledVector(v2, 0.03 * rig.A.k); P.quaternion.setFromRotationMatrix(M4.makeBasis(AT, POLE, v2)) }
        // at his lips: the filter, or the neck, is turned to his mouth, whatever the hand is doing
        const b = idleBeat(tb, phase0, ...SIP[kind === 'cig' ? 'smoke' : 'beer'])
        if (b > 0.01) { lips(rig, AT); v2.subVectors(AT, v1).normalize(); if (kind === 'cig') { v1.lerp(v2.clone().multiplyScalar(-0.046 * rig.A.k).add(AT), smooth(0.7, 1, b)); v2.negate() }
          P.quaternion.slerp(q1.setFromUnitVectors(UP_Y, v2), b) }
      } else if (kind === 'phone') {
        // it lies along the fingers, its face the way the palm faces
        q2.copy(J.q).multiply(q1.copy(rig.A.q.hand_r!).invert()); v2.copy(rig.A.palm.r).applyQuaternion(q2); AT.copy(rig.A.point.r).applyQuaternion(q2)
        v1.addScaledVector(v2, 0.026 * rig.A.k); POLE.crossVectors(AT, v2).normalize(); AT.crossVectors(v2, POLE)
        P.quaternion.setFromRotationMatrix(M4.makeBasis(POLE, AT, v2))
      } else if (kind === 'ball') { const f = (tb * 1.5 + phase0) % 1, top = v1.y - 0.13 / sc, gy = 0.11 / sc; v1.y = gy + (top - gy) * Math.abs(Math.cos(f * Math.PI)) }
      else { palmOf(rig, 'l', v2, 1.05); v1.lerp(v2, 0.5); if (kind === 'paper') v1.y += 0.05 / sc }
      P.position.copy(v1.multiply(bw))
      if (kind !== 'ball' && kind !== 'phone' && kind !== 'cig' && kind !== 'bottle') { v2.copy(rig.j.head.p); v2.y += 0.08 * rig.A.k; M4.lookAt(v2, v1, UP_Y); P.quaternion.setFromRotationMatrix(M4) }
    }
    // the breath he lets out after the drag: one soft puff from the lips, forward and up, gone in three seconds
    if (h.puff) { const f = (tb / SIP.smoke[0] + phase0) % 1, u = (f - SIP.smoke[1]) * SIP.smoke[0] / 3, out = on && h.dist < 18 && u > 0 && u < 1
      h.puff.visible = !!out
      if (out && rig) { lips(rig, v2); h.puff.position.set(v2.x, v2.y + u * 0.22 * rig.A.k, v2.z + (0.05 + u * 0.36) * rig.A.k).multiply(h.model.scale); h.puff.scale.setScalar((0.07 + u * 0.3) * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85)) + 0.001) } }
  }

  /* the face: a feeling eased in, a blink, the lips of the line being said */
  const F = S.face, row = MOOD_ROWS[st.mood ?? ((st.joy ?? 0) > 0.75 ? 'smile' : (st.joy ?? 0) > 0.3 ? 'warm' : 'neutral')], fr = ez(6)
  S.blink -= dt
  if (S.blink < 0) S.blink = Math.random() < 0.18 ? 0.36 : 2.2 + Math.random() * 3.8
  const blinkSpan = rhythm?.[0] ?? .17
  const shut = S.blink < blinkSpan && !st.awake ? Math.sin((S.blink / blinkSpan) * Math.PI) : 0
  for (let i = 0; i < F.length; i++) F[i] = F[i]! + (row[i]! - F[i]!) * fr
  const sk = st.speak ?? (st.talk ? 1 : 0)
  // A hint of asymmetry at rest, fading completely when a directed expression takes over.
  const ease = !st.mood || st.mood === 'neutral' ? 1 - clamp(sk, 0, 1) : 0
  const resting = (h.identity?.smile ?? 0) * ease
  const open = Math.max(st.panting ? 0.3 + Math.abs(breath) * 4 : 0, cheer ? 0.4 + Math.sin(t * 5 + S.seed) * 0.15 : 0, (st.effort ?? 0) > 0.6 ? 0.18 : 0, laugh * (0.12 + Math.abs(shake) * 0.1))
  let mouthOpen = F[U.jawOpen]! + open
  for (let i = 0; i < F.length; i++) {
    let v = F[i]!
    if (resting > 0) {
      if (i === U.mouthSmileLeft) v += resting
      if (i === U.mouthSmileRight) v += resting * .62
      if (i === U.cheekSquintLeft) v += resting * .51
      if (i === U.cheekSquintRight) v += resting * .4
      if (i === U.browInnerUp) v += .07 * ease
      if (i === U.browOuterUpRight) v += .06 * ease
    }
    // a cast-book person's own face at rest: how he looks when nobody is talking to him (castWear.ts MIEN)
    const own = h.identity?.rest?.[UNITS[i]!]
    if (h.tell && i === h.tell[0] && !gest) v += h.tell[1] * ease
    if (own) v += own * (ease || 0.35)
    if (i === U.browInnerUp && rhythm) v += accent * rhythm[2]
    // a shout of joy opens the whole face, not the jaw alone
    if (cheer) { if (i === U.browInnerUp || i === U.browOuterUpLeft || i === U.browOuterUpRight) v += 0.38; else if (i === U.mouthUpperUpLeft || i === U.mouthUpperUpRight) v += 0.42; else if (i === U.browDownLeft || i === U.browDownRight) v = 0 }
    if (i === U.eyeBlinkLeft || i === U.eyeBlinkRight) v = Math.max(v, shut)
    else if (i === U.jawOpen) v += open
    else if (i === U.eyeLookDownLeft || i === U.eyeLookDownRight) v = Math.max(0, ey) * 1.6
    else if (i === U.eyeLookUpLeft || i === U.eyeLookUpRight) v = Math.max(0, -ey) * 1.6
    else if (i === U.eyeLookOutLeft || i === U.eyeLookInRight) v = Math.max(0, ex) * 1.2
    else if (i === U.eyeLookInLeft || i === U.eyeLookOutRight) v = Math.max(0, -ex) * 1.2
    else if ((i === U.browDownLeft || i === U.browDownRight) && (st.effort ?? 0) > 0.5) v += 0.4
    FACE[i] = v
  }
  if (h.ownFace) calm(FACE, sk)
  if (sk > 0) { speak(FACE, t, S.seed, h.ownFace ? sk * .72 : sk); mouthOpen += 0.2 }
  if (wired) { for (let i = 0; i < FACE.length; i++) if (HELD_FACE.row[i]! >= 0) FACE[i] = HELD_FACE.row[i]!; mouthOpen = FACE[U.jawOpen]! }
  for (let i = 0; i < FACE.length; i++) { const ch = h.morph[i]!; if (!ch.length) continue; const v = clamp(FACE[i]!, 0, wired ? 1.4 : 1); for (let k = 0; k < ch.length; k++) ch[k]!.inf[ch[k]!.i] = v }
  const teeth = mouthOpen > 0.06
  for (let i = 0; i < h.mouth.length; i++) h.mouth[i]!.visible = !h.updateYosef && teeth
  if (!!wired !== !!h.model?.userData.near) nearFace(h, !!wired)

  /* what hangs on him comes after him */
  const k = clamp(sp / 6, 0, 1.2)
  for (let i = 0; i < h.tails.length; i++) {
    const tp = h.tails[i]!
    const drag = rhythm && live ? 1 - Math.exp(-dt * (i ? 12 : 16)) : 1
    // the end in front lies on his chest and never goes into it; the one behind him flies out as he runs
    const free = Math.sin(S.ph * Math.PI * 4 + i) * 0.14 * moving + Math.sin(t * 1.7 + i + S.seed) * 0.035 - lean * 0.6
    const tip = (tp.userData.tip as number | undefined) ?? 0.3
    const pitchTarget = tp.userData.back ? Math.max(0.05, 0.1 + k * 0.7 + free) : Math.min(-tip, -tip + k * 0.1 + free)
    const swayTarget = (i ? 1 : -1) * (0.06 + k * 0.16) + clamp(S.yr * 0.06, -0.3, 0.3)
    tp.rotation.x += (pitchTarget - tp.rotation.x) * drag
    tp.rotation.z += (swayTarget - tp.rotation.z) * drag
  }
  if (h.pack) { const bob = Math.sin(S.ph * Math.PI * 4 - 0.6) * moving; h.pack.position.y = -0.13 * (a.height / 1.78) + bob * 0.012; h.pack.rotation.z = -clamp(S.yr * 0.03, -0.1, 0.1); h.pack.rotation.x = 0.06 + bob * 0.02 }
  if (h.hair && (h.dist < 12 || S.fresh)) hangHair(h, live ? dt : 0)
  S.fresh = false
}
/** his hair after his head: where the back of the head is now, which way down is for it, and what is left of the last move (hairSwing.ts) */
function hangHair(h: Human, dt: number): void {
  const hd = h.b.head, qi = h.qi.head, {bone, s} = h.hair!; if (!hd || !qi || dt <= 0 && s.on) return
  hd.updateWorldMatrix(true, false); hd.matrixWorld.decompose(v1, q1, v2); q2.copy(q1).multiply(qi) // how he has turned from how he was built
  HAIR_V.set(0, 0, -.12).applyQuaternion(q2).add(v1); HAIR_AT[0] = HAIR_V.x; HAIR_AT[1] = HAIR_V.y; HAIR_AT[2] = HAIR_V.z
  HAIR_V.set(0, 1, 0).applyQuaternion(q2); HAIR_SAG[0] = HAIR_V.x * .05; HAIR_SAG[1] = (HAIR_V.y - 1) * .05; HAIR_SAG[2] = HAIR_V.z * .05
  swing(s, HAIR_AT, HAIR_SAG, dt, h.o.reduced); bone.position.set(s.x[0], s.x[1], s.x[2]).applyQuaternion(q1.invert()).divide(v2)
}
const HAIR_V = new THREE.Vector3(), HAIR_AT: [number, number, number] = [0, 0, 0], HAIR_SAG: [number, number, number] = [0, 0, 0]
const FACE = new Float32Array(UNITS.length)

/** the hood's neighbour is two of THE WORKER's people (cast round, 1.12.2026): Ilan, an older man, until 1999; Batya
 *  (a woman of sixty, 1.60 m) from 2000. The body follows the street's year; no year: Batya. */
export const NEIGHBOUR_WOMAN_FROM = 2000
export function neighbourBody(year: number | null | undefined): {cast: CastId; female: boolean; height: number} {
  return year !== null && year !== undefined && year < NEIGHBOUR_WOMAN_FROM ? {cast: 'grandfather', female: false, height: 1.72} : {cast: 'grandmother', female: true, height: 1.6}
}
/** the cream blouse under Mum's cardigan (her sheet in the Drive) */
const BLOUSE = '#ece2cd'
/** the red the cast was drawn in */
const CAST_RED = '#c41e2a'
/** what the canon says a named person never wears (THE WORKER's plates): Rafi has reading glasses pushed up and no cap; Ofir and Amit no glasses */
export const NEVER_WORN: Readonly<Record<string, readonly string[]>> = {kiosk: ['Acc_cap_flat', 'Hair_hat'], mate: ['Acc_glasses_round', 'Acc_glasses_square']}

/** the eyeballs' scale (see build) */
export const EYE_SCALE = 0.9
/** the head height each kind of body should have, as a fraction of standing height (docs/life/characters/*-contract.md) */
export const HEAD_FRAC = {man: 0.133, woman: 0.138, teen: 0.145, elder: 0.135} as const
/** a child's head by age: 0.170 at six to 0.147 at twelve (the hero's age is read back from his height, `age.ts heroBody`) */
export const childHeadFrac = (height: number): number => { const age = clamp(6 + (height - 1.16) / ((1.5 - 1.16) / 6), 6, 12); return 0.170 - (age - 6) * (0.023 / 6) }
/** what scale the head bone needs to bring a body's measured head (`measured`, a fraction of its height) to its contract */
export function headScale(o: {child?: boolean; height: number}, measured: {frac: number; id: string} | null): number {
  if (!measured || !(measured.frac > 0.05)) return 1
  const id = measured.id, want = o.child ? childHeadFrac(o.height) : id === 'teen' || id.includes('ofir') || id.includes('friend') || id.includes('amit') || id.includes('efi') ? HEAD_FRAC.teen
    : /grandmother|mother|rachel|neighbour|keren/.test(id) ? HEAD_FRAC.woman : /grandfather|kiosk/.test(id) ? HEAD_FRAC.elder : HEAD_FRAC.man
  // a bigger head also stands taller by about its own growth: 3% over the plain ratio lands inside the tolerance
  // and past a metre ninety a man grows in his legs and arms, not in his head
  const tall = !o.child && o.height > 1.9 ? Math.pow(1.86 / o.height, 0.8) : 1
  return clamp(want * tall / measured.frac * (o.child ? 1.03 : 1.01), tall < 1 ? 0.86 : 0.97, 1.32)
}
const HEAD_MEASURE = new Map<string, {frac: number; id: string} | null>()
/** a body's own head, measured once in its bind pose: 2 × (skull top − eye line) over its standing height */
function measureHead(a: CharAsset, model: THREE.Object3D): {frac: number; id: string} | null {
  const key = a.hi ? a.id + '+hi' : a.id
  if (HEAD_MEASURE.has(key)) return HEAD_MEASURE.get(key)!
  let out: {frac: number; id: string} | null = null
  try {
    model.updateMatrixWorld(true)
    const box = (name: string) => { const o = model.getObjectByName(name); if (!o) return null; const bx = new THREE.Box3(); o.traverse(n => { const sm = n as THREE.SkinnedMesh; if (!sm.isSkinnedMesh) return; sm.computeBoundingBox(); bx.union(sm.boundingBox!.clone().applyMatrix4(sm.matrixWorld)) }); return bx.isEmpty() ? null : bx }
    const hd = box('Head'), ey = box('Eyes'), ws = model.getWorldScale(new THREE.Vector3()).y
    if (hd && ey && a.height > 0.5 && ws > 0) out = {frac: 2 * (hd.max.y - (ey.min.y + ey.max.y) / 2) / (a.height * ws), id: String(a.id)}
  } catch { out = null }
  HEAD_MEASURE.set(key, out); return out
}

/** the depth a phone's denim is given (it has no pass of its own there: `wornDenim` is a desk's) */
const DENIM_PHONE = new THREE.Color('#b4c6dd')

/** which body plays whom: a child, a woman, a man of an age and a build — the same person always the same body */
export function castFor(o: {child?: boolean; female?: boolean; grey?: boolean; heavy?: boolean; teen?: boolean; pick?: number}): CastId {
  const n = Math.abs(o.pick ?? 0)
  if (o.child) return o.female ? 'girl' : n % 4 === 3 ? 'girl' : 'boy'
  if (o.teen) return 'teen'
  if (o.female) return o.grey ? 'grandmother' : o.heavy || n % 3 === 1 ? 'mother_heavy' : 'mother'
  if (o.grey) return 'grandfather'
  return o.heavy || n % 4 === 1 ? 'father_heavy' : n % 4 === 3 ? 'teen' : 'father'
}
