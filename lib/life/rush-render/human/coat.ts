/**
 * LIFE · the cut of a top, drawn in the cloth (lib/life/wardrobe). Every point of a garment knows where it lies on the
 * person who wears it (`coatOf`: across, up from the hem, front or back, how far down the arm), measured in his bind pose,
 * so a zip runs down the middle, a rib sits at the hem and a stripe follows the sleeve on any body and in any movement.
 * One program for every cut: a street of forty outfits compiles nothing new in the middle of a walk.
 */
import * as THREE from 'three'
import {BOTTOM_CUTS, TOP_CUTS, type BottomCut, type TopCut} from '../../wardrobe/types'

/** the frame a garment is measured in: metres of a grown man (`k`), the shoulder line, the arms */
export type Frame = {k: number; hem: number; neck: number; cz: number; /** a stoop: over this height his back goes forward by so much a metre */ lean: {y: number; by: number}; arms: {p: THREE.Vector3; ax: THREE.Vector3; len: number; elbow: THREE.Vector3; hand: THREE.Vector3}[]}

const v = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3()
/** where a point lies round its arm: `out` away from the body, `z` to the front, metres from the arm's own line */
export function armAt(a: Frame['arms'][number], p: THREE.Vector3): {out: number; z: number} {
  const low = q.copy(p).sub(a.elbow).dot(d.copy(a.hand).sub(a.elbow)) > 0, o = low ? a.elbow : a.p; d.copy(low ? a.hand : a.elbow).sub(o).normalize()
  q.copy(p).sub(o); q.addScaledVector(d, -q.dot(d)); const side = Math.sign(a.ax.x) || 1 // square to the arm, up and out
  return {out: q.x * side * Math.abs(d.y) + q.y * Math.abs(d.x), z: q.z}
}
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** the garment with its own measurements on it, sharing everything else with the asset's geometry. `space`: mesh → body */
export function coatOf(m: THREE.SkinnedMesh, f: Frame, space: THREE.Matrix4): THREE.BufferGeometry {
  const src = m.geometry, n = src.getAttribute('position').count, at = new Float32Array(n * 4)
  const J = src.getAttribute('skinIndex'), W = src.getAttribute('skinWeight'), arm = m.skeleton.bones.map(b => /^(upperarm|lowerarm|hand)_/.test(b.name))
  for (let i = 0; i < n; i++) {
    m.getVertexPosition(i, v).applyMatrix4(space)
    let w = 0; if (J && W) for (let q = 0; q < 4; q++) if (arm[J.getComponent(i, q)]) w += W.getComponent(i, q)
    const a = f.arms[v.x >= 0 ? 0 : 1], s = a ? Math.max(0, (v.x - a.p.x) * a.ax.x + (v.y - a.p.y) * a.ax.y + (v.z - a.p.z) * a.ax.z) / a.len * w : 0
    // on a sleeve the measure is the arm's own: which side of it, not which side of him
    const e = ss(0.1, 0.22, s), l = e > 0 ? armAt(a!, v) : null
    at.set([(v.x * (1 - e) + (l?.out ?? 0) * e) / f.k, (v.y - f.hem) / f.k, ((v.z - f.cz - Math.max(0, v.y - f.lean.y) * f.lean.by) * (1 - e) + (l?.z ?? 0) * e) / f.k, s], i * 4)
  }
  return withCoat(src, at)
}
export function withCoat(src: THREE.BufferGeometry, at: Float32Array): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(src.attributes)) g.setAttribute(name, a)
  g.setAttribute('aCoat', new THREE.BufferAttribute(at, 4)); g.morphAttributes = src.morphAttributes; g.morphTargetsRelative = src.morphTargetsRelative
  if (src.index) g.setIndex(src.index); for (const p of src.groups) g.addGroup(p.start, p.count, p.materialIndex)
  return g
}

const HEAD = `
uniform vec3 coA, coB, coC; uniform vec4 coP; varying vec4 vCoat;
float coLine(float d, float h) { float w = max(fwidth(d), .0006); return 1. - smoothstep(h - w * .5, h + w, abs(d)); }
float coStep(float e, float x) { float w = max(fwidth(x), .0006); return smoothstep(e - w, e + w, x); }
float coBars(float x, float p, float h) { float d = abs(fract(x / p) - .5) * p, w = max(fwidth(x), .0006); return mix(1. - smoothstep(h * .5 - w * .5, h * .5 + w * .5, d), h / p, smoothstep(p * .4, p * 1.2, w)); }
vec2 coHash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
/** a block numeral, seven bars of cloth: 0 … 9 */
float coDig(vec2 p, float n) {
  float w = .16, a = abs(p.x), h = 0.;                   // p: x −.5 … .5, y −.8 … .8
  #define coBar(X, Y, LX, LY) (step(abs(p.x - X), LX) * step(abs(p.y - Y), LY))
  float A1 = step(.5, abs(n - 1.)) * step(.5, abs(n - 4.)), G = step(.5, abs(n - 1.)) * step(.5, abs(n - 7.)) * step(.5, n), D = A1 * step(.5, abs(n - 7.));
  float F = step(.5, abs(n - 1.)) * step(.5, abs(n - 2.)) * step(.5, abs(n - 3.)) * step(.5, abs(n - 7.)), E = mod(n, 2.) < .5 ? step(.5, abs(n - 4.)) : 0.;
  float T = step(.5, abs(n - 5.)) * step(.5, abs(n - 6.)), R = step(.5, abs(n - 2.));
  h = max(h, A1 * coBar(0., .8, .5, w)); h = max(h, G * coBar(0., 0., .5, w)); h = max(h, D * coBar(0., -.8, .5, w));
  h = max(h, F * coBar(-.5, .4, w, .56)); h = max(h, T * coBar(.5, .4, w, .56)); h = max(h, E * coBar(-.5, -.4, w, .56)); return max(h, R * coBar(.5, -.4, w, .56));
}
/** the number, z metres high in half: one numeral in the middle, or two side by side */
float coNum(float x, float y, float n, float z) {
  if (n < .5 || abs(y) > z * 1.2) return 0.; vec2 p = vec2(x, y) / z;
  if (n < 9.5) return coDig(p, n); return max(coDig(p + vec2(.76, 0.), floor(n / 10.)), coDig(p - vec2(.76, 0.), mod(n, 10.)));
}
vec3 coTop(vec4 c, float cut, float neck) {
  vec3 A = coA, B = coB, C = coC, o = A;
  float x = c.x, y = c.y, s = c.w, front = step(0., c.z), ax = abs(x), sleeve = smoothstep(.08, .16, s);
  float t = neck - y;                                   // down from the neck
  float rib = 1. - coStep(.045, y), cuff = coStep(.93, s);
  float mid = front * (1. - sleeve);
  float seam = 0., hi = 0.;
  float vee = coStep(0., .245 - t - ax * 2.1) * mid;    // the opening of a vest, a cardigan
  if (cut < .5) { seam = coLine(y - .02, .0016) * .5; o = mix(A, B, coLine(t - .165, .02) * mid * coStep(.0, .09 - ax) * .0); }
  else if (cut < 1.5) { o = mix(A, B, coBars(sleeve > .5 ? c.z + .019 : x + .019, .076, .038)); seam = coLine(sleeve - .5, .1) * .45; }
  else if (cut < 2.5) o = mix(A, B, coBars(sleeve > .5 ? s * .55 : y, .09, .04));
  else if (cut < 3.5) { float u = sleeve > .5 ? c.z : x, w = sleeve > .5 ? s * .55 : y; float bx = coBars(u, .07, .028), by = coBars(w, .07, .028);
    o = mix(A, B, .5 * bx + .5 * by); o = mix(o, B * .8, .55 * (coBars(u + .035, .07, .004) + coBars(w + .035, .07, .004))); seam = coLine(x, .001) * mid + coLine(x - .016, .001) * mid; }
  else if (cut < 4.5) { vec2 p = vec2(sleeve > .5 ? c.z : atan(x, (c.z < 0. ? -1. : 1.) * max(abs(c.z), .1)) * .16, sleeve > .5 ? s * .55 : y) / .052, q = floor(p); float d1 = 9., k = 0.;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g = q + vec2(float(i), float(j)), h = coHash(g), r = g + .2 + .6 * h - p; float a = atan(r.y, r.x), d = length(r) / (.34 + .1 * cos(a * 5. + h.x * 6.)); if (d < d1) { d1 = d; k = h.y; } }
    float f = 1. - coStep(1., d1); o = mix(A, k > .55 ? C : B, f); o = mix(o, A * .7, f * (1. - coStep(.34, d1))); }
  else if (cut < 5.5) { o = mix(A, B, .0); hi = coLine(x - .017, .0012) + coLine(x + .017, .0012); seam = hi * mid; hi = 0.;
    seam += mid * (coLine(length(vec2(x, mod(y, .085) - .042)), .0045)) * .9;
    float px = x - .085, py = y - (neck - .19); seam += mid * (step(abs(px), .046) * (coLine(py - .05, .0015) + coLine(py + .05, .0012)) + step(abs(py), .05) * coLine(abs(px) - .045, .0012)) * .8;
    seam += coLine(s - .93, .004) * .6; }
  else if (cut < 6.5) { float edge = max(coLine(t - .0, .02), cuff); o = mix(A, B, edge); float pl = mid * step(t, .17); o = mix(o, B, coLine(x, .012) * pl * .55); seam = pl * coLine(length(vec2(x, mod(t, .05) - .025)), .0045); }
  else if (cut < 7.5) { float yoke = coStep(0., .165 - t + ax * -.42 + .055 + (c.z < 0. ? .03 : 0.));  // the V of the yoke, down to the breastbone
    float v0 = t - .075 - ax * .0; float ch = (t + ax * .62); float band = coStep(.17, ch) * (1. - coStep(.235, ch)); band *= (1. - sleeve);
    float arm = sleeve * step(0., x) * (coLine(c.z - .009, .0045) + coLine(c.z + .009, .0045)); arm = clamp(arm, 0., 1.); o = mix(A, B, max(band, arm)); o = mix(o, A * .8, max(rib, cuff) * (.4 + .6 * coBars(sleeve > .5 ? c.z : x, .012, .006)));
    seam = coLine(x, .0022) * mid; hi = coLine(x - .006, .0012) * mid; yoke *= 0.; }
  else if (cut < 8.5) { float r = max(rib, cuff); o = mix(A, B, r); seam = r * coBars(sleeve > .5 ? c.z : x, .011, .005) * .7; seam += coLine(x, .0022) * mid; hi = coLine(x - .006, .0014) * mid * .8;
    float d = (ax - .1) * .55 + (y - .15); seam += mid * coLine(d, .0025) * step(abs(ax - .1), .045); o = mix(o, C, mid * coLine(d + .008, .0035) * step(abs(ax - .1), .043) * .6); }
  else if (cut < 9.5) { float hb = t - .19 + (sleeve > .5 ? .0 : 0.); float up = sleeve > .5 ? 1. - coStep(.42, s) : coStep(0., -hb); o = mix(A, B, up); o = mix(o, C, sleeve > .5 ? coLine(s - .42, .022) : coLine(hb, .0075));
    seam = coLine(x, .0022) * mid + coLine(y - .03, .0016) + coLine(s - .93, .006); hi = coLine(x - .006, .0014) * mid * .8; float d = (ax - .105) * 2.2 + (y - .13); seam += mid * coLine(d, .003) * step(abs(y - .13), .05); }
  else if (cut < 10.5) { float yk = coLine(t - .155, .0016), v1 = coLine(ax - .07 - (neck - y) * .06, .0014) * step(.155, t) * (1. - sleeve); seam = (yk + v1) * .9 + coLine(y - .035, .0016) + coLine(s - .9, .005); hi = coLine(t - .161, .001) + coLine(ax - .076 - (neck - y) * .06, .001) * step(.155, t) * (1. - sleeve) * .8;
    float px = ax - .082, py = t - .185; seam += mid * (step(abs(px), .046) * (coLine(py + .028, .0018) + coLine(py - .014 + abs(px) * .28, .0018)) + step(abs(py), .028) * coLine(abs(px) - .046, .0014));
    float pl = mid * coStep(0., .018 - ax); seam += mid * coLine(ax - .018, .0014); hi += mid * coLine(length(vec2(x, mod(y, .075) - .037)), .0058) * 1.6;
    float wear = .5 + .5 * sin(y * 61. + x * 23.) * sin(x * 47. - y * 19.); o = A * (.93 + .14 * wear) * (1. - .06 * pl);
    vec2 b = vec2(x, t - .3); float back = (1. - front) * (1. - sleeve); o = mix(o, B, back * (1. - coStep(.062, length(b)))); o = mix(o, C, back * coLine(length(b) - .047, .004)); o = mix(o, C, back * (1. - coStep(.024, length(b))));
    vec2 b2 = vec2(x - .082, t - .11); o = mix(o, B, mid * (1. - coStep(.022, length(b2)))); o = mix(o, C, mid * coLine(length(b2) - .015, .002)); }
  else if (cut < 11.5) { float r = max(rib, cuff); seam = r * coBars(sleeve > .5 ? c.z : x, .011, .005) * .5; o = mix(A, B, r * .5);
    float px = ax - (.135 - .055 * smoothstep(.13, .2, y)); float in1 = step(y, .2) * step(.05, y); seam += mid * (in1 * coLine(px, .0018) + step(ax, .08) * coLine(y - .2, .0018)); o = mix(o, o * .93, mid * in1 * (1. - coStep(0., px)));
    hi = mid * (coLine(ax - .028 - .012 * t, .0022) * step(t, .15) * step(.02, t)) * 1.5; float bd = mid * step(ax, .115) * coLine(t - .2, .021); o = mix(o, C, bd * step(.001, distance(C, B)) * (1. - coBars(x + .004, .034, .006))); }
  else if (cut < 12.5) { float vst = (1. - sleeve) * (1. - vee) * (1. - coStep(.0, ax - .163 - smoothstep(.17, .25, t) * .2)); o = mix(B, A, vst); float ed = mid * coLine(.245 - t - ax * 2.1, .012); o = mix(o, A * .74, ed * vst); seam = mid * coLine(x, .0016) * step(.245, t); hi = mid * coLine(length(vec2(x - .008, mod(t - .02, .062) - .031)), .0055) * step(.25, t);
    seam += vee * coLine(x, .0012) + (1. - sleeve) * coLine(ax - .163, .002) * step(t, .2); float px = ax - .085; seam += mid * coLine(y - .13, .002) * step(abs(px), .035); o = mix(o, o * .82, (1. - sleeve) * vst * (coBars(x, .013, .003) * .35)); }
  else if (cut < 13.5) { o = mix(A, B, vee); float ed = mid * coLine(.245 - t - ax * 2.1, .02); o = mix(o, A * .8, ed * (1. - vee)); float knit = coBars(sleeve > .5 ? c.z : x, .016, .004); o = mix(o, o * .84, knit * (1. - vee)); seam = max(rib, cuff) * coBars(sleeve > .5 ? c.z : x, .012, .006) * .5 + mid * coLine(ax - .02, .0015) * step(.245, t); hi = mid * coLine(length(vec2(x, mod(t - .02, .07) - .035)), .007) * step(.25, t) * 1.2; }
  else if (cut < 14.5) { float op = coStep(0., .27 - t - ax * 2.5) * mid; o = mix(A, B, op); float tie = op * coStep(0., .013 + t * .03 - ax); o = mix(o, C, tie * step(.001, distance(C, B)));
    float lap = mid * (1. - op) * coStep(0., .32 - t - ax * 1.55) * step(t, .27); o = mix(o, A * 1.22 + .008, lap); seam = mid * (coLine(.32 - t - ax * 1.55, .003) * step(t, .27) + coLine(x + .006, .0018) * step(.27, t)); hi = mid * coLine(length(vec2(x, mod(t - .295, .1) - .03)), .007) * step(.28, t) * .7;
    seam += mid * coLine(y - .15, .0028) * step(abs(ax - .1), .055) + mid * coLine(t - .2, .002) * step(abs(x - .095), .04) + coLine(s - .95, .004); }
  else if (cut < 15.5) { float sh = max(sleeve, coStep(0., .035 + ax * .42 - t)); o = mix(A, B, sh * step(.001, distance(A, B))); o = mix(o, A, max(cuff, coLine(t - .0, .012))); seam = coLine(sh - .5, .2) * .25; }
  else if (cut < 16.5) { float bibx = coStep(0., .148 - ax + smoothstep(.12, .0, t) * -.03), w = (1. - sleeve) * bibx * coStep(.05, y); w *= 1. - mid * coStep(0., .12 - t - ax * 1.6); o = mix(A, B, w); float ed = w * (coLine(.148 - ax, .009) + coLine(y - .055, .007)); o = mix(o, C, clamp(ed, 0., 1.)); vec2 b = vec2(x, t - (front > .5 ? .24 : .26)); float r = length(b); o = mix(o, C, w * coLine(r - .062, .006)); o = mix(o, C, w * coLine(b.y - .02, .006) * step(abs(b.x), .042)); o = mix(o, C, w * coLine(b.y + .012, .012) * step(abs(b.x), .042)); }
  else if (cut < 17.5) { float g = .5 + .5 * sin(y * 37. + x * 19.) * sin(x * 31. - y * 11.); o = A * (.94 + .12 * g); vec2 b = vec2(x, t - .225); float r = length(b); float pr = mid * (coLine(r - .066, .008) + (1. - coStep(.044, r)) * step(.35, coHash(floor(b * 90.)).x)); o = mix(o, B, clamp(pr, 0., 1.) * .72); }
  else if (cut > 21.5) {                                 // a zipped tracksuit of the old kind: the shoulders of the second colour, a band of the third on the arm, the body of the first
    float ed = sleeve > .5 ? s - .4 : t - .135 - ax * .1, yk = 1. - coStep(0., ed); o = mix(A, B, yk); o = mix(o, C, sleeve > .5 ? coBars(0., 1., 0.) * step(0., ed) * step(ed, .1) : coLine(ed - .008, .016) * step(ax, .168));
    seam = mid * coLine(x, .0055) + max(rib, cuff) * coBars(sleeve > .5 ? c.z : x, .011, .005) * .6 + (1. - sleeve) * coLine(ax - .163, .002) * step(t, .2); hi = mid * coLine(x, .0016) * 1.4; seam += (1. - sleeve) * front * coLine(ax - .09 - (y - .12) * .4, .0024) * step(abs(y - .12), .06); }
  else if (cut > 18.5) {                                 // worn open over a tee: a shirt or a track jacket (its sleeves are its own), a gilet (the tee's arms); a third colour is a band round the hem
    float gil = step(19.5, cut) * step(cut, 20.5), gap = ax - (.034 + .024 * step(20.5, cut) + .022 * smoothstep(.0, .5, t) + .05 * smoothstep(.17, 0., t)), shut = gil * step(.001, distance(C, B)) * (1. - vee), on1 = max(shut, 1. - front * (1. - coStep(0., gap))), arm = gil * max(sleeve, coStep(.0, ax - .163 - smoothstep(.17, .25, t) * .2));
    float w = mix(on1, 1., sleeve) * (1. - arm); o = mix(B, A, w); o = mix(o, C, w * (1. - sleeve) * step(.001, distance(C, B)) * (coLine(y - .09, .017) + coLine(y - .2, .017)));
    seam = w * (1. - sleeve) * front * coLine(gap - .012, .0016) + cuff * .25 * (1. - gil) + gil * (1. - sleeve) * coLine(ax - .163, .002) * step(t, .2); float px = ax - .105; seam += w * front * (1. - sleeve) * step(abs(px), .04) * (coLine(y - .19, .002) + gil * coLine(t - .15, .002)) * .8;
    if (cut > 20.5) {                                    // a leather jacket: a belted hem, the creases of a worn hide (its fronts, lapels and collar are cloth of their own: outfit.ts openJacket)
      float worn = coHash(floor(vec2(x * 160., y * 150.))).x, crease = .5 + .5 * sin(y * 71. + sin(x * 23.) * 3.4 + sin(y * 19.) * 2.);
      o = mix(o, o * (.86 + .2 * crease + .08 * worn), w);
      seam += w * (1. - sleeve) * (coLine(y - .045, .0024) + coLine(ax - .163, .002) * step(t, .2)) + w * sleeve * coLine(s - .2, .003); }
    o *= 1. - .3 * front * (1. - sleeve) * (1. - w) * (1. - coStep(.0, -gap - .014)) * (1. - arm); }
  else {                                                 // a basketball vest over a tee: cut-away arms, a scooped neck, two pipings, the number
    float hole = ax - .148 - smoothstep(.2, .3, t) * .045 + smoothstep(.1, .0, t) * .02, scoop = t - (front > .5 ? .105 : .045) + ax * ax * 6.;
    float vst = (1. - sleeve) * (1. - coStep(0., hole)) * coStep(0., scoop); o = mix(C, A, vst);
    float ed = (1. - sleeve) * clamp(coLine(hole + .008, .0075) * coStep(-.004, scoop) + coLine(scoop - .008, .0075) * (1. - coStep(0., hole)), 0., 1.); o = mix(o, B, ed);
    o = mix(o, B, vst * coLine(y - .03, .006)); seam = (1. - sleeve) * coLine(c.z, .0014) * .5 + coLine(s - .3, .003) * sleeve * .5;
    float w = coNum((c.z < 0. ? -x : x), y - (neck - (front > .5 ? .27 : .235)), floor(coP.z * 100. + .5), front > .5 ? .062 : .095); o = mix(o, B, w * vst); }
  o = mix(o, o * .52, clamp(seam, 0., 1.) * .8); o = mix(o, min(o * 1.7 + .1, vec3(.92)), clamp(hi, 0., 1.) * .75);
  return o;
}
#ifdef CO_PRINT
uniform sampler2D coBody, coArm;
/** a picture over the whole garment: laid round the body from the middle of the chest to the side seam and again on the back, and down the sleeve */
vec3 coPrint(vec4 c, float neck) {
  float s = c.w, sl = smoothstep(.135, .145, s), y = c.y, flat1 = sign(c.x) * atan(abs(c.x) / .19, max(abs(c.z), .0001) / .12) * .1566;
  vec2 q = vec2(flat1 / .644, (y + .025) / .963); vec2 uv = vec2(.5 + (c.z < 0. ? -q.x : q.x), q.y);
  vec3 body = textureGrad(coBody, uv, dFdx(q), dFdy(q)).rgb;
  float a = atan(c.z, c.x), t = mod(s * 2.15, 2.); vec2 g = vec2(c.z / .5, s * 2.15);
  vec3 arm = textureGrad(coArm, vec2(.5 + a * .1146, .05 + .95 * (1. - abs(t - 1.))), dFdx(g), dFdy(g)).rgb;
  vec3 o = mix(body, arm, sl); float cuff = coStep(.93, s), rib = max(max(1. - coStep(.045, y), cuff), coStep(neck - .012, y) * (1. - sl));
  o *= 1. - .3 * rib * coBars(sl > .5 ? c.z : c.x, .011, .005);
  return o * (1. - .4 * clamp(coLine(s - .14, .004) + coLine(y - .045, .0014) * (1. - sl) + coLine(s - .93, .004), 0., 1.));
}
#endif
vec3 coLeg(vec4 c, float cut) {
  vec3 A = coA, B = coB, o = A; float x = c.x, y = c.y, ax = abs(x), out1 = ax - .09, front = step(0., c.z); // y: up from the sole
  float side = coLine(c.z, .0016) * step(.015, c.w), seam = side, hi = 0.;
  float hipF = front * coStep(.84, y);
  if (cut < .5) seam = side * .4 + front * coLine(out1, .0012) * .5;                                                  // trousers: a pressed crease
  else if (cut < 1.5 || cut > 5.5 && cut < 6.5 || cut > 7.5) { float wear = .5 + .5 * sin(y * 53. + x * 31.) * sin(c.z * 47. - y * 17.); float th = front * smoothstep(.45, .62, y) * (1. - smoothstep(.72, .86, y)) * (1. - smoothstep(.02, .07, abs(out1))); o = A * (.92 + .14 * wear) + vec3(.05, .055, .06) * th * .8; hi = side * .4; seam = side * .7 + hipF * coLine(ax - .06 - (.95 - y) * .5, .0018); }
  if (cut > 8.5) { vec2 r = vec2(out1 + .004 * sin(y * 300.), y - (out1 * sign(x) * .1 + .5 + .012 * sign(x))) / vec2(.05, .02); vec2 q = vec2(out1 + .01, y - .66 - .02 * sign(x)) / vec2(.034, .011); float d = min(length(r), length(q)), hole = front * (1. - coStep(1., d)); o = mix(o, vec3(.55, .36, .26), hole); o = mix(o, vec3(.86), max(hole * coBars(y, .0062, .0026), front * coLine(d - 1.05, .16)) * .85); }
  else if (cut > 1.5 && cut < 2.5 || cut > 4.5 && cut < 5.5) { float px = c.z, py = y - .56, b = step(.015, c.w) * step(abs(px), .062) * step(abs(py), .085); seam = side * .5 + b * (coLine(abs(px) - .06, .002) + coLine(py - .083, .003) + coLine(py - .045, .0022) + coLine(py + .083, .002)); o = mix(o, o * .93, b); }
  else if (cut > 2.5 && cut < 3.5) { float st = step(.015, c.w) * (coLine(c.z - .009, .0045) + coLine(c.z + .009, .0045)); o = mix(o, B, clamp(st, 0., 1.)); seam = coLine(y - .11, .004) * .6; }
  else if (cut > 3.5 && cut < 4.5 || cut > 6.5 && cut < 7.5) seam = side * .5;
  o = mix(o, o * .55, clamp(seam, 0., 1.) * .7); return mix(o, min(o * 1.5 + .06, vec3(.9)), clamp(hi, 0., 1.) * .6);
}
`
type Cut = {kind: 'top'; /** worn under the jacket */ inside?: boolean; cut: TopCut; a: string; b: string; c: string; /** the vest's number */ no?: number; neck: number; /** the store's picture over it (life/store/prints.ts) */ print?: {body: THREE.Texture; arm: THREE.Texture}; /** under a skirt: the top gives way to it below this height (metres of a grown man, from its hem) */ under?: number; /** its own sleeve ends here (0 … 1 of the arm): a longer one is worn over it; under zero: only the sleeve is there, from this far down */ arm?: number} | {kind: 'leg'; cut: BottomCut; a: string; b: string; /** shorts end here (metres of a grown man, from the sole) */ knee: number; /** the shirt's hem falls from here (his hip) */ hip?: number; /** under a loose shirt: the trousers end here, so their waist never comes through it */ waist?: number}
/** what gives way where two garments meet: the trousers under a hem, a blouse under a skirt. It is drawn that far behind where it
 *  stands, so in no stride does the cloth beneath come through the cloth over it and tear its edge */
const BEHIND = 0.04
/** a pure red in a noon sun: the film tone map pushes it over to orange, and a rival wears orange. A breath of blue in it holds it red (26.12.2026) */
export const redHeld = (c: THREE.Color): THREE.Color => { if (c.r > 0.2 && c.r > 4 * c.g && c.r > 4 * c.b) { c.g *= 0.4; c.b = Math.max(c.b, c.r * 0.065); c.multiplyScalar(0.88) } return c }
/** and the shirt under an open jacket: a hair behind where it lies, or its white shows through the shoulders in patches */
const INSIDE = 0.009
/** the cut goes on a material: the asset's own shading stays under it as folds, its own colour does not */
export function coat(m: THREE.MeshStandardMaterial, c: Cut): void {
  const soft = (hex: string) => { const k = new THREE.Color(hex); k.convertLinearToSRGB().lerp(new THREE.Color(1, 1, 1), 0.05).convertSRGBToLinear(); return redHeld(k) }
  const u = {coA: {value: soft(c.a)}, coB: {value: soft(c.b)}, coC: {value: soft(c.kind === 'top' ? c.c : c.b)}, coP: {value: c.kind === 'top' ? new THREE.Vector4(TOP_CUTS.indexOf(c.cut), c.neck, (c.no ?? 0) / 100, c.arm ?? 0) : new THREE.Vector4(BOTTOM_CUTS.indexOf(c.cut), c.waist ?? 0, 1, c.knee)}}
  // the height the other garment ends at, and which side of it gives way (trousers above, a blouse below)
  const over = c.kind === 'leg' ? c.hip : c.under, inside = c.kind === 'top' && !!c.inside && over === undefined, give = {value: inside ? new THREE.Vector3(99, -1, INSIDE) : new THREE.Vector3(over ?? 0, over === undefined ? 0 : c.kind === 'leg' ? 1 : -1, BEHIND)}
  const print = c.kind === 'top' ? c.print : undefined
  Object.assign(u, {coG: give}, print ? {coBody: {value: print.body}, coArm: {value: print.arm}} : {})
  // the colour itself, for whoever photographs him in another (stills.ts); a copy of the material shares it
  if (c.kind === 'top') Object.defineProperty(m.userData, 'coat', {value: u, enumerable: false, configurable: true})
  const base = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.color.set('#ffffff'); m.emissive.set('#000000')
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r); Object.assign(sh.uniforms, u)
    sh.vertexShader = 'attribute vec4 aCoat; varying vec4 vCoat; uniform vec3 coG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCoat = aCoat;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      { float give = coG.y > .5 ? smoothstep(coG.x - .2, coG.x - .1, aCoat.y) : coG.y < -.5 ? 1. - smoothstep(coG.x, coG.x + .03, aCoat.y) : 0.;
        if (coG.x > 50.) give *= 1. - step(0., aCoat.z) * (1. - smoothstep(.09, .13, abs(aCoat.x))); // (at his open collar it lies on the skin)
        if (give > 0.) { vec4 far = projectionMatrix * vec4(mvPosition.xyz * (1. + coG.z * give / max(.3, length(mvPosition.xyz))), 1.); gl_Position.z = far.z / far.w * gl_Position.w; } }`)
    sh.fragmentShader = (print ? '#define CO_PRINT\n' : '') + HEAD + sh.fragmentShader
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        { float fold = dot(texture2D(map, vMapUv).rgb, vec3(.3333)); diffuseColor.rgb *= clamp(.72 + fold * .34, .74, 1.02); }
      #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (coP.z > .5 && (coP.w > 0. && vCoat.y < coP.w || coP.y > 0. && vCoat.y > coP.y)) discard;
      if (coP.z < .5 && (coP.w > 0. && vCoat.w > coP.w || coP.w < 0. && vCoat.w < -coP.w)) discard;
      diffuseColor.rgb *= coP.z > .5 ? coLeg(vCoat, coP.x) : ${print ? 'coPrint(vCoat, coP.y)' : 'coTop(vCoat, coP.x, coP.y)'};
      if (coP.z > .5 && coP.w > 0.) diffuseColor.rgb *= 1. - .35 * coLine(vCoat.y - coP.w - .022, .0018);`)
  }
  m.customProgramCacheKey = () => key + (print ? '-life-coat-print-1' : '-life-coat-7')
}
