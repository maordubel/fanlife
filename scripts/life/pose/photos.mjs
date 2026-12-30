/**
 * LIFE · the photographs: what is on Dad's shelf and in the street's paper is the game's own people, not a drawing of anybody
 * (owner, 29.12.2026: "designs that speak the language of the game and of our graphics"; rule life-photographs).
 *
 *   node scripts/life/pose/photos.mjs [--raw <folder>]     what he holds goes to public/life/photos (its hash into lib/life/photographs.ts); what is
 *                                                         printed in a paper goes to scripts/life/paperwork/photos, and is on the sheet (paperwork/sheet.mjs)
 */
import {createHash} from 'node:crypto'; import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import {openBench} from './bench.mjs'
const man = (own, o) => ({own, cast: 'father', height: 1.8, ...o}), W = 960, H = 680
const stand = {idle: 'weight', speed: 0, lookY: 0}
export const PHOTOS = {
  // THE WORKER's own words: "Black and white: Dad, young, no moustache, Yaakov beside him, and somebody you do not know. Behind them a fence, and over it something large that did not fit in."
  fence: {set: 'fence', cam: [0.12, 1.5, 3.1], look: [0.04, 1.42, 0], fov: 33, who: [
    {story: 'dad', age: 6, cast: 'father', height: 1.8, x: -0.56, z: 0, turn: 0.12, set: 'seventies-check', p: {idle: 'hip', speed: 0, mood: 'smile', joy: 0.3}},
    {cast: 'father_heavy', height: 1.75, seed: 33, look: 'look-fan-man-80s', x: 0.02, z: -0.14, turn: 0, set: 'seventies-knit', p: {idle: 'crossed', speed: 0, mood: 'laugh', joy: 0.6}},
    {cast: 'father', height: 1.86, seed: 91, look: 'look-father', x: 0.6, z: -0.04, turn: -0.25, set: 'blouse-man', p: {idle: 'pockets', speed: 0, mood: 'neutral'}}]},
  // "A boy sits on somebody's shoulders, and a big hand holds his shoe": outside the same gate. The boy is Dad; the shoulders are his father's
  shoulders: {set: 'gate', cam: [0.42, 1.62, 3.0], look: [0, 1.62, 0], fov: 36, who: [
    {cast: 'father', height: 1.82, seed: 12, look: 'look-father', x: 0, z: 0, turn: 0.14, set: 'suit-sixties', shoes: 1, p: {speed: 0, mood: 'laugh', joy: 0.6}},
    {story: 'hero', age: 7, cast: 'boy', height: 1.2, child: true, x: -0.012, z: -0.085, y: 1.1, turn: 0.14, set: 'kid-check', legs: true, p: {ride: true, speed: 0, mood: 'laugh', joy: 1}}]},
  // everybody who was there that day, outside the ground, and a hand of somebody who did not get into it whole: what the pictures of his own years show
  together: {set: 'fence', cam: [0.12, 1.55, 3.3], look: [0.06, 1.5, 0], fov: 29, who: [
    {cast: 'father', height: 1.8, seed: 44, look: 'look-fan-man-80s', x: -0.7, z: -0.16, turn: 0.3, set: 'blouse-man', p: {gesture: 'thumb', speed: 0, mood: 'laugh', joy: 1}},
    {own: 'pl-winger', cast: 'father', height: 1.74, x: -0.24, z: 0.12, turn: 0.12, set: 'seventies-check', p: {idle: 'hip', speed: 0, mood: 'smile', joy: 1}},
    {own: 'crowd-shani', cast: 'mother', height: 1.66, x: 0.2, z: -0.06, turn: -0.08, p: {idle: 'crossed', speed: 0, mood: 'smile', joy: 0.9, lookY: 0}},
    {cast: 'father_heavy', height: 1.76, seed: 71, look: 'look-fan-older-80s', x: 0.66, z: -0.12, turn: -0.3, set: 'seventies-knit', p: {idle: 'pockets', speed: 0, mood: 'smile', joy: 0.8}},
    {cast: 'father', height: 1.82, seed: 15, look: 'look-father', x: 1.42, z: 0.24, turn: -0.5, set: 'seventies-check', p: {gesture: 'wave', speed: 0, mood: 'laugh', joy: 0.8}}]},
  // the street's own paper: the lift works again, and the neighbour from the house committee shows it
  lift: {set: 'lift', cam: [0.2, 1.5, 2.3], look: [0.06, 1.46, -0.5], fov: 37, who: [
    {own: 'ilan', cast: 'father', height: 1.76, x: 0.62, z: -0.3, turn: -0.22, set: 'mens-cardigan', p: {gesture: 'thumb', speed: 0, mood: 'laugh', joy: 0.5}}]},
  // the sports page: the referee saw. Everybody saw
  referee: {set: 'pitch', cam: [0.1, 1.62, 3.1], look: [0.06, 1.62, 0], fov: 33, who: [
    {cast: 'father', height: 1.84, seed: 21, look: 'look-fan-older-80s', x: -0.48, z: 0, turn: 0.75, set: 'pitch-training', card: true, p: {gesture: 'wave', speed: 0, mood: 'neutral'}},
    {own: 'pl-winger', cast: 'father', height: 1.8, x: 0.62, z: 0.1, turn: -0.7, p: {gesture: 'open', speed: 0, mood: 'surprised', speak: 0.8}}]},
}
const args = process.argv.slice(2), raw = args[0] === '--raw' ? args[1] : null, only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null
/** an old print of silver: soft, a little grain, the dark never black and the light never white; no colour, so no club's */
export async function print(png, seed) {
  const {data, info} = await sharp(png).grayscale().blur(0.7).normalise({lower: 1, upper: 99}).raw().toBuffer({resolveWithObject: true}); let r = seed; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648
  const out = Buffer.alloc(info.width * info.height * 3)
  for (let i = 0; i < info.width * info.height; i++) { const x = (i % info.width) / info.width - 0.5, y = Math.floor(i / info.width) / info.height - 0.5, v = Math.max(0, Math.min(1, (data[i * info.channels] / 255) * (1 - 0.55 * (x * x + y * y)) + (rnd() - 0.5) * 0.07)), k = 0.11 + v * 0.8
    out[i * 3] = Math.round(255 * Math.min(1, k * 1.0)); out[i * 3 + 1] = Math.round(255 * k * 0.972); out[i * 3 + 2] = Math.round(255 * k * 0.93) }
  return sharp(out, {raw: {width: info.width, height: info.height, channels: 3}}).png().toBuffer()
}
if (process.argv[1]?.endsWith('photos.mjs')) {
  const HELD = ['fence', 'shoulders', 'together'], dirs = ['public/life/photos', 'scripts/life/paperwork/photos'], TABLE = 'lib/life/photographs.ts'; for (const d of raw ? [raw] : dirs) mkdirSync(d, {recursive: true}); const B = await openBench('photos.ts')
  /* Dad before his moustache: his own face with the lip bare (a retouched copy, for this picture only) */ await B.page.route('**/faces/kobi.webp*', r => r.fulfill({path: 'scripts/life/pose/kobi-young.webp', contentType: 'image/webp'}))
  try { let seed = 7; for (const [id, o] of Object.entries(PHOTOS)) { seed += 13; if (only && !only.includes(id)) continue
    await B.page.setViewportSize({width: W, height: H}); const names = await B.page.evaluate(o => window.__photo(o), {...o, w: W, h: H}); if (raw) console.log(names.join('\n'))
    const p = await print(await B.page.locator('canvas').screenshot({type: 'png'}), seed), held = HELD.includes(id), e = 26
    // (what is held has the white edge of a print)
    const buf = await sharp(held ? await sharp(p).resize(W - 2 * e, H - 2 * e).extend({top: e, bottom: e, left: e, right: e, background: '#efe9de'}).png().toBuffer() : p).resize(512).webp({quality: 84}).toBuffer(), hash = createHash('sha256').update(buf).digest('hex').slice(0, 8)
    if (raw) { await sharp(p).jpeg({quality: 90}).toFile(path.join(raw, `${id}.jpg`)); continue }
    writeFileSync(path.join(dirs[held ? 0 : 1], `${id}.webp`), buf); if (held) writeFileSync(TABLE, readFileSync(TABLE, 'utf8').replace(new RegExp(`(${id}: )'[0-9a-f]*'`), `$1'${hash}'`)); console.log(id, buf.length, hash) } } finally { await B.close() }
}
