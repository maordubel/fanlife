import {it,expect} from 'vitest'
import {chart,expire,judge,record} from '../components/clubs/life/hood/acts/standBeat'
it('scores perfect streaks through three responses',()=>{
 const s=chart(1)
 s.notes.forEach((zone,i)=>judge(s,i+4+4*Math.floor(i/4),zone))
 expect([s.points,s.combo,s.perfect]).toEqual([1860,12,12])
})
it('breaks a streak on silence and on the wrong sound',()=>{
 const s=chart(1)
 judge(s,4,0);expect(expire(s,5.32)).toBe(true)
 judge(s,6,1);expect(s.combo).toBe(1)
 judge(s,7,1);expect(s.combo).toBe(0)
 expect(s.best).toBe(1)
})
it('keeps rests and rejects double taps and out-of-turn recording',()=>{
 const a=[-1,-1,-1,-1]
 for(const b of [-1,0,.1,2,4])record(a,b,b===0?1:0)
 expect(a).toEqual([1,-1,0,-1])
})
it('varies the replay without changing the level or number of rim notes',()=>{
 for(const level of [0,1,2]){
 const a=chart(level),b=chart(level,1)
 expect(a.notes).not.toEqual(b.notes)
 expect(a.notes.filter(Boolean)).toHaveLength(b.notes.filter(Boolean).length)
 expect(a.goal).toBe(b.goal)
 }
})
it('awards fewer points for a loose beat',()=>{
 const s=chart(1)
 judge(s,4.24,0);expect(s.points).toBe(60)
})
