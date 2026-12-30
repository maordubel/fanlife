/**
 * LIFE · the hood — THROUGH HIS EYES (owner, 30.12.2026: "it is out of control, and the hands are not our hero's hands";
 * rule life-free-roam, "Through his eyes"). Pure.
 *
 * Before, the lens looked wherever his body faced, and his body faced wherever the stick pointed: a push to the side span
 * the picture, and the next push was read against the new picture. Now the look is the player's own:
 *   · THE LOOK is a yaw and a pitch of its own. A drag (or the mouse, or a pad's right stick) turns it; nothing else does.
 *   · THE STICK is read against the look at every step: up is where he looks, sideways is a step to the side.
 *   · ONE THUMB is enough: with no hand on the look, a push to the side also turns him, gently.
 *   · THE HANDS are his own body's: the same arms, skin and sleeves, brought into the foot of the picture as he goes.
 */
export const EYES = {
  /** a drag across the whole width of the glass turns this far, rad; the same metre of thumb turns as far up and down */ drag: 2.5,
  /** how far up and down he may look */ up: 1.15, down: 1.25,
  /** the look catches the hand up this fast (1/s): it takes the grain out of a thumb and is never felt as a delay */ follow: 26,
  /** the look comes level again by itself: after so many seconds untouched, walking, this slowly (1/s) */ level: 2.2, ease: 0.9,
  /** one thumb: a full push to the side turns this fast (rad/s), once the look has been left alone this long (s) */ turn: 1.35, alone: 0.6,
  /** a step to the side, and a step back, against a step ahead */ side: 0.72, back: 0.62,
  /** the arrow keys turn this fast (rad/s) */ keys: 2.1,
  /** the move between his shoulder and his eyes, s */ move: 0.45,
  /** his head is out of the picture once the lens is this near it, m */ head: 0.5,
  /** how wide he sees across, rad, and the least and most of it from top to bottom, degrees */ wide: 1.48, least: 56, most: 74,
} as const

export type Look = {/** where the hand has asked for */ yaw: number; pitch: number; /** what is on the glass */ y: number; p: number; /** seconds since the hand was on it */ idle: number}
const round = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** the eyes open where the picture already looked: nothing swings on the way in */
export const lookFrom = (yaw: number): Look => ({yaw: round(yaw), pitch: 0, y: round(yaw), p: 0, idle: 9})
/** the hand turns the look (rad; pitch up is positive) */
export const lookBy = (l: Look, dyaw: number, dpitch: number): Look => ({...l, yaw: round(l.yaw + dyaw), pitch: clamp(l.pitch + dpitch, -EYES.down, EYES.up), idle: 0})
/** px of a drag as an angle: by the glass's width, the same both ways */
export const dragOf = (px: number, width: number): number => (px / Math.max(320, width)) * EYES.drag

/** one frame of the look. `side` is the stick's push to the side (−1..1); `walking` that he is on the move */
export function lookStep(l: Look, dt: number, side: number, walking: boolean): Look {
  const idle = l.idle + dt, turn = idle > EYES.alone && Math.abs(side) > 0.2 ? -side * EYES.turn * dt : 0
  const yaw = round(l.yaw + turn), pitch = walking && idle > EYES.level ? l.pitch * Math.exp(-dt * EYES.ease) : l.pitch
  const k = 1 - Math.exp(-dt * EYES.follow)
  return {yaw, pitch, y: round(l.y + round(yaw - l.y) * k), p: l.p + (pitch - l.p) * k, idle}
}

/** the stick as a step in the world, against the look: ahead, back and to the side (x right, y down, as the stick gives it) */
export function eyesStep(stick: {x: number; y: number}, yaw: number): {x: number; z: number} {
  const f = -stick.y * (stick.y > 0 ? EYES.back : 1), r = stick.x * EYES.side, sx = Math.sin(yaw), cz = Math.cos(yaw)
  return {x: sx * f - cz * r, z: cz * f + sx * r}
}

/** the lens for this glass: as wide across as a man sees, whatever the shape of the screen, and never a fisheye. Degrees, top to bottom */
export function eyesFov(aspect: number, quick = 0): number {
  return clamp((2 * Math.atan(Math.tan(EYES.wide / 2) / Math.max(0.3, aspect)) * 180) / Math.PI, EYES.least, EYES.most) + 3 * clamp(quick, 0, 1)
}

/** where a hand is, from between his eyes: to his side, down, and ahead, in metres of a man of 1.78 */
export type HandAt = {side: number; down: number; ahead: number}
/**
 * His hands as he goes. `up` is how far they are raised into the picture (0 standing, hanging at his sides; 1 running),
 * `beat` his step (rad), `half` half the lens from top to bottom (rad): a hand is held just inside the foot of the picture.
 */
export function handAt(s: 1 | -1, up: number, beat: number, half: number): HandAt {
  const k = clamp(up, 0, 1), e = k * k * (3 - 2 * k), swing = Math.sin(beat) * s, ahead = 0.4 + swing * 0.07
  // (an upright glass is narrow, and its stick and buttons sit on its foot: there the hands come up over them and nearer together)
  const tallK = clamp((half - 0.52) / 0.12, 0, 1)
  const foot = ahead * Math.tan(half * (0.84 - 0.2 * tallK)) - Math.max(0, swing) * 0.05
  const mix = (a: number, b: number) => a + (b - a) * e
  return {side: s * mix(0.27, 0.19 - 0.055 * tallK - Math.max(0, swing) * 0.03), down: mix(0.86, Math.min(0.42, foot)), ahead: mix(0.1, ahead)}
}
