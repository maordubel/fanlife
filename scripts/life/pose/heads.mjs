/**
 * LIFE · the head sheet: everybody of the story as he looks when the player is each age, from the front, three quarters and the side,
 * as the owner's character sheets are drawn (Drive, `R6_character_reference`). Read them side by side.
 *
 *   node scripts/life/pose/heads.mjs <out> [--club panathinaikos] [--ages 7,14,22] [--who mate,dad] [--cell 220] [--room 1] [--mood warm]
 *     --own soko,freddy   people of the cast book in their own clothes, in place of the story's
 *     --whirl 5 | --rush 5 [--after 0.1]   turning or running until so many seconds before the picture: his hair on the move
 */
import {mkdirSync} from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {openBench} from './bench.mjs'

const args = process.argv.slice(2), opt = {}; let out = ''
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else out = args[i]
if (!out) { console.error('usage: heads.mjs <out>'); process.exit(2) }
const club = opt.club || 'hapoel-tel-aviv', ages = (opt.ages || '7,14,22,38,55').split(',').map(Number), cell = Number(opt.cell || 220), born = 1978
const MATE = a => a < 13 ? ['boy', 1.16 + (a - 6) * .057, true] : a < 19 ? ['teen', 1.66] : ['father', 1.79]
const GIRL = a => a < 13 ? ['girl', 1.16 + (a - 6) * .055, true] : ['mother', 1.66]
const BODY = {hero: MATE, dad: () => ['father', 1.8], mum: () => ['mother', 1.64], mate: MATE, amit: MATE, efi: MATE, keren: GIRL, kiosk: () => ['grandfather', 1.74], neighbour: () => ['grandmother', 1.6], elder: () => ['grandfather', 1.76], ilan: () => ['grandfather', 1.76], yonatan: () => ['teen', 1.74], barry: () => ['grandfather', 1.74]}
const who = (opt.who || Object.keys(BODY).join(',')).split(','), decade = y => y < 1990 ? '80s' : y < 2000 ? '90s' : y < 2010 ? '00s' : y < 2020 ? '10s' : '20s'
mkdirSync(out, {recursive: true}); const B = await openBench()
try { for (const age of ages) { const w = (opt.own ? opt.own.split(',') : who).length * cell, h = cell * 3, year = born + age; await B.page.setViewportSize({width: w, height: h})
  await B.page.evaluate(o => window.__pose.shoot(o), {who: opt.own ? opt.own.split(',').map(own => ({own, cast: 'father', height: 1.8, rank: 1})) : who.map(id => { const [cast, height, child] = BODY[id](age); return {story: id, age, club, cast, height, child, hero: id === 'hero', rank: id === 'hero' ? 0 : 1} }), room: !!opt.room, pose: {idle: opt.idle === 'none' ? undefined : 'loose', ...(opt.speed ? {speed: +opt.speed, gaze: !!opt.gaze, idle: undefined} : {}), ...(opt.mood ? {mood: opt.mood} : {})}, seconds: 1, yaw: 0, ...(opt.whirl ? {whirl: +opt.whirl} : {}), ...(opt.rush ? {rush: +opt.rush} : {}), after: +(opt.after || 0), view: 'head', year, decade: decade(year), w, h})
  await sharp(await B.page.locator('canvas').screenshot({type: 'png'})).jpeg({quality: 90}).toFile(path.join(out, `heads-${club}-${age}.jpg`)); console.log(age, year, who.join(' ')) } } finally { await B.close() }
