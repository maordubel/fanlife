/** LIFE · the money of a life: what he holds at each age across seeded lives (economy audit). */
import {newLife, nextMissions, accept, resolve, isFinished, endDay} from '@/lib/life/hood/story/director'
import {withTrack} from '@/lib/life/hood/story/tracks'
const ages = [12, 18, 21, 25, 30, 40, 50, 59], rows: Record<number, number[]> = {}, flats: Record<string, number> = {}, weeks: number[] = []
for (let seed = 1; seed <= 30; seed++) {
  let r = seed * 7919; const R = () => (r = (r * 16807) % 2147483647) / 2147483647
  let s = withTrack(newLife(), 'celtic'), n = 0, ai = 0
  while (!isFinished(s) && n++ < 5000) {
    if (R() < 0.05) { s = endDay(s).state; continue }
    const o = nextMissions(s), main = o.filter(x => x.why === 'main'), pick = main.length && R() < 0.5 ? main[0]! : o[Math.floor(R() * o.length)]!
    s = accept(s, pick.mission.id, pick.approaches[Math.floor(R() * pick.approaches.length)]!.id)
    const cs = pick.mission.complication?.choices ?? []; s = resolve(s, cs.length ? cs[Math.floor(R() * cs.length)]!.id : undefined).state
    while (ai < ages.length && s.age >= ages[ai]!) { (rows[ages[ai]!] ??= []).push(s.money); ai++ }
  }
  flats[String(s.flags.flat ?? 'home')] = (flats[String(s.flags.flat ?? 'home')] ?? 0) + 1; weeks.push(s.week)
}
const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
for (const a of ages) console.log('age', a, 'median money', med(rows[a] ?? [0]), 'max', Math.max(...(rows[a] ?? [0])))
console.log('flat at the end', flats, 'weeks median', med(weeks))
