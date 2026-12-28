/**
 * LIFE · the clips' first frame. Nearly every clip of the kit was exported with frame 0 still in the pose the skeleton had
 * before the action was read (the build pose, or the action before it), so everybody twitched once a loop: a walker's arms
 * jumped 20 cm and back every 1.1 s, a wave dropped the hand and threw it up again, and a far body baked at the moment 0 of
 * its walk stood in the pose for ever (measured 24.12.2026: 28 clips of 36; the arms up to 170 degrees off).
 *
 * A first key that does not belong to the movement is written again: as the last one where the clip comes round, as the
 * second where it does not. And frame 0 is one frame for the whole body: a leg's wrong key hides inside the leg's own fast
 * swing (both feet jumped 7 to 29 cm once a stride and nobody's code said so, measured 28.12.2026), so once one bone of a clip
 * that comes round gives the frame away, every bone's first key is its last. A single key out of line with two neighbours that agree goes the same way.
 */
import * as THREE from 'three'

const a = new THREE.Quaternion(), b = new THREE.Quaternion(), c = new THREE.Quaternion()
/** a step this large between two keys is looked at (a clip that closes on its own first key is a fast one, not a broken one): radians, metres */
const TURN = 0.1, MOVE = 0.02

/** the keys of `clip` that were out of its movement, written again in place; how many */
export function mendSeams(clip: THREE.AnimationClip): number {
  let n = 0, round = 0; const held: (() => boolean)[] = []
  for (const t of clip.tracks) {
    const size = t.getValueSize(), V = t.values as Float32Array, N = t.times.length, turn = t.name.endsWith('.quaternion'); if (N < 5 || !(turn || t.name.endsWith('.position'))) continue
    const gap = turn ? (i: number, j: number) => a.fromArray(V, i * 4).normalize().angleTo(b.fromArray(V, j * 4).normalize()) : (i: number, j: number) => Math.hypot(V[i * 3]! - V[j * 3]!, V[i * 3 + 1]! - V[j * 3 + 1]!, V[i * 3 + 2]! - V[j * 3 + 2]!)
    const small = turn ? TURN : MOVE, first = gap(0, 1), pace = Math.max(gap(1, 2), gap(2, 3))
    if (first > small && first > pace * 2.5 && gap(0, N - 1) > small) { const from = gap(N - 1, 1) < Math.max(small, pace * 2.5) ? N - 1 : 1; V.copyWithin(0, from * size, (from + 1) * size); n++; round += from === N - 1 ? 1 : -1 }
    else if (gap(0, N - 1) > small / 8) held.push(() => { if (gap(N - 1, 1) > Math.max(small, pace * 2.5)) return false; V.copyWithin(0, (N - 1) * size, N * size); return true })
    for (let i = 1; i < N - 1; i++) { const d = Math.min(gap(i - 1, i), gap(i, i + 1)); if (d < small * 6 || d < gap(i - 1, i + 1) * 3) continue
      if (turn) c.fromArray(V, (i - 1) * 4).slerp(b.fromArray(V, (i + 1) * 4), 0.5).toArray(V, i * 4); else for (let k = 0; k < size; k++) V[i * size + k] = (V[(i - 1) * size + k]! + V[(i + 1) * size + k]!) / 2
      n++ }
  }
  if (round > 0) for (const close of held) if (close()) n++
  return n
}
