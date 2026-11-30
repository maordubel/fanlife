import {describe,expect,it} from 'vitest'
import {squadNames,seasonOfTitle} from '@/scripts/research/season-squads'
import {buildClubIndex,whyText} from '@/lib/archive-index/model'

const article=`==Squad==
{{Fs start}}
{{Fs player|no=1|nat=GER|pos=GK|name=[[Jon Keeper]]}}
{{Fs player|no=4|nat=SRB|pos=DF|name=[[Ivan Back (footballer)|Ivan Back]]|other=[[Captain (association football)|captain]]}}
{{Fs2 player|no=9|nat=ENG|pos=FW|name={{sortname|Tom|Striker}}}}
{{Fs end}}
==Transfers==
{{Football transfer|name=[[Sold Man]]}}`
describe('season squads from a season article',()=>{
 it('reads the squad templates only',()=>{expect(squadNames(article)).toEqual(['Jon Keeper','Ivan Back','Tom Striker'])})
 it('takes the season from the title',()=>{expect(seasonOfTitle('2013–14 Testers FC season')).toBe(2013);expect(seasonOfTitle('2019 Testers SC season')).toBe(2019);expect(seasonOfTitle('Testers FC')).toBeNull()})
 it('puts a squad man in his season between a played match and the years only',()=>{
  const i=buildClubIndex({club:'t',version:'v',players:[{eid:'t:a',name:'Jon Keeper',aliases:[],from:null,to:null,person:null},{eid:'t:b',name:'Old Man',aliases:[],from:2013,to:2013,person:null}],
   matches:[],squads:{2013:['Jon Keeper','New Face']}})
  const s=i.seasons.find(x=>x.year===2013)!
  expect(s.men.map(m=>[m.eid,!!m.q,m.y])).toEqual([['t:a',true,false],['t:b',false,true]])
  expect(whyText(s.men[0]!)).toBe("In the season's squad")
  expect(s.named).toEqual([{name:'New Face',l:0,b:0,g:0,q:true}])
 })
})
