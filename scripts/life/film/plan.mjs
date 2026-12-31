/** LIFE · the film kit: plan.json → the jobs of the workflow, every shot cut into equal stretches. `scenes`: what each shot needs written out first. */
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
export const NEEDS = {b1: ['b1'], h1: ['h1'], h2: ['h2'], h3: ['h3'], n1: ['n1'], p1: ['p1'], p2: ['p2'], a1: ['a1'], r1: ['r1'], r2: ['r2'], r3: ['r3'], r4: ['r4'], r5: ['r5'], r6: ['r6'], e1: ['e1', 'pcrowd'], e2: ['e2', 'pcrowd'], t1: ['t1'], t2: ['t2'], t3: ['t3'], t4: ['t4'], h1994: ['h1994', 'crowd90'], h2010: ['h2010', 'crowd00'], h2026: ['h2026', 'crowd20'], s2026: ['s2026', 'crowd20'], hall: ['hall', 'crowd00'], run: ['run'], airold: ['crowd90'], airnew: ['crowd20'], airtlv: ['crowd20'], airend: ['crowd20'],
  p1986: ['p1986', 'pcrowd80'], p2014: ['p2014', 'pcrowd'], p2022: ['p2022', 'pcrowd'], p2027: ['p2027', 'pcrowd'], pin: ['leo', 'pcrowd'], pover: ['leo', 'pcrowd'], pold: ['leoold', 'pcrowd80'], pdive: ['leo', 'pcrowd'], pring: ['leo', 'pcrowd'], pend: ['leo', 'pcrowd'], pacro: ['leo', 'pcrowd'], pring80: ['leoold', 'pcrowd80'], pmavro: [], psunny: []}
const AIR = /^(air|pdive|pring|pend|pacro)/
const RIDE = /^(r[1-6]|t[1-4]|b1|h[1-3]|n1|p[12]|a1)$/, END = /^e[12]$/ // which script shoots it: the car in Athens, the terrace, or the stands
const plan = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'plan.json'), 'utf8')), jobs = []
for (const p of plan.shots) { const n = p.parts ?? 1, a = p.from ?? 0, len = Math.ceil((p.to - a) / n); for (let i = 0; i < n; i++) jobs.push({script: RIDE.test(p.shot) ? 'ride' : END.test(p.shot) ? 'end' : 'render', town: AIR.test(p.shot), shot: p.shot, scenes: NEEDS[p.shot].join(' '), from: a + i * len, to: Math.min(p.to, a + (i + 1) * len), step: p.step ?? 1, wide: p.wide ?? 0, road: p.road ?? '', scale: p.scale ?? 100, samples: p.samples ?? 48}) }
const which = process.argv[2]
if (which === 'town' || which === 'people' || which === 'club') console.log(plan[which] ?? '')
else if (which === 'scenes') console.log([...new Set(plan.shots.flatMap(p => NEEDS[p.shot]))].join(' '))
else console.log(JSON.stringify(jobs.filter(j => !which || j.town === (which === 'air'))))
