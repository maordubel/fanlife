/** LIFE · every face of the story flat on and at rest, with the head's own points: `fit.py` reads the landmarks from these.  node scripts/life/faces/rest.mjs <out> */
import {mkdirSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {openBench} from '../pose/bench.mjs'
const out = process.argv[2], cell = 640; mkdirSync(out, {recursive: true})
const M = (s, age, cast, height, child) => ({story: s, age, club: 'hapoel-tel-aviv', cast, height, child, rank: s === 'hero' ? 0 : 1, hero: s === 'hero'})
const ALL = [[1985, [M('hero', 7, 'boy', 1.2, true), M('mate', 7, 'boy', 1.2, true), M('amit', 7, 'boy', 1.2, true), M('efi', 7, 'boy', 1.2, true), M('keren', 7, 'girl', 1.2, true), M('dad', 7, 'father', 1.8), M('mum', 7, 'mother', 1.64), M('kiosk', 7, 'grandfather', 1.74), M('neighbour', 7, 'grandmother', 1.6), M('elder', 7, 'grandfather', 1.76), M('ilan', 7, 'grandfather', 1.76), M('yonatan', 7, 'teen', 1.74), M('hero', 9, 'boy', 1.3, true), M('hero', 12, 'boy', 1.5, true)]],
  [1993, [M('hero', 15, 'teen', 1.66), M('hero', 18, 'teen', 1.75), M('mate', 15, 'teen', 1.66), M('amit', 15, 'teen', 1.66), M('efi', 15, 'teen', 1.66), M('keren', 15, 'mother', 1.66)]],
  [2010, [M('hero', 32, 'father', 1.79), M('mate', 32, 'father', 1.79), M('amit', 32, 'father', 1.79), M('efi', 32, 'father', 1.79), M('keren', 32, 'mother', 1.66)]]]
/** the people of the cast book who have a plate of their own (fit.py WHO `cast-…`) */
// (Asaf and Soko wait for a better source: their sheets came out drawn, not photographed)
const BOOK = ['freddy', 'melamed', 'teacher', 'usher', 'vendor', 'yaron', 'melanie', 'gur-katamin', 'crowd-erez', 'crowd-inbal', 'crowd-lior', 'crowd-shani', 'crowd-noam', 'michal', 'alex', 'adam', 'coach', 'ilan-broadcast', 'pl-winger', 'pl-keeper', 'pl-stopper', 'yosef']
for (let i = 0; i < BOOK.length; i += 5) ALL.push([1995, BOOK.slice(i, i + 5).map(own => ({own, cast: 'father', height: 1.8, rank: 1}))])
const B = await openBench(), list = {}
try { for (const [year, who] of (process.argv[3] ? ALL.filter(([, w]) => w[0].own) : ALL).flatMap(([y, w]) => Array.from({length: Math.ceil(w.length / 6)}, (_, k) => [y, w.slice(k * 6, k * 6 + 6)]))) { await B.page.setViewportSize({width: who.length * cell, height: cell})
  const got = await B.page.evaluate(o => window.__pose.shoot(o), {who, pose: {idle: 'loose'}, seconds: 0.1, yaw: 0, view: 'face', year, decade: '80s', w: who.length * cell, h: cell})
  const shot = await B.page.locator('canvas').screenshot({type: 'png'})
  for (const [i, g] of got.entries()) { if (g && who[i].own) g.look = 'cast-' + who[i].own; if (!g || list[g.look]) continue; list[g.look] = 1; await sharp(shot).extract({left: i * cell, top: 0, width: cell, height: cell}).png().toFile(path.join(out, g.look + '.png')); writeFileSync(path.join(out, g.look + '.json'), JSON.stringify(g)); console.log(year, who[i].story ?? who[i].own, g.look, g.px.length / 3) } } } finally { await B.close() }
