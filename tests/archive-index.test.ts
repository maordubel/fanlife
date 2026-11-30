import {describe,expect,it} from 'vitest'
import {buildClubIndex,canOffer,fromWire,nameFinder,revealAt,seasonYear,toWire,whyText,type ClubIn} from '@/lib/archive-index/model'
import {approveAll,approveAllPreview} from '@/lib/master/approve-all'
import type {State} from '@/lib/master/types'

// invented club, invented men
const club:ClubIn={club:'testers',version:'v1',players:[
 {eid:'testers:a',name:'Petar Alpha',aliases:['P. Alpha'],from:2010,to:2012,person:'pl_0000000001'},
 {eid:'testers:b',name:'Ivan Beta',aliases:[],from:null,to:null,person:null},
 {eid:'testers:c',name:'Marko Beta',aliases:[],from:2011,to:2011,person:null},
 {eid:'testers:d',name:'Jon Gamma',aliases:[],from:1990,to:1992,person:null},
],matches:[
 {id:'m1',on:'2011-09-10',year:null,season:null,homeGoals:null,score:'2-1',lineup:['Petar Alpha','Ivan Beta','Unknown Man'],bench:['Marko Beta'],scorers:[{name:'P. Alpha',minute:12},{name:'Ivan Beta',minute:null}],hasEvents:false,rebuildable:false},
 {id:'m2',on:'2012-03-01',year:null,season:null,homeGoals:null,score:'0-0',lineup:['I. Beta'],bench:[],scorers:[],hasEvents:false,rebuildable:false},
]}

describe('the connected archive index',()=>{
 it('keys a match by its football year, July to June',()=>{expect(seasonYear('2011-09-10',null)).toBe(2011);expect(seasonYear('2012-03-01',null)).toBe(2011);expect(seasonYear(null,'1987/88')).toBe(1987)})
 it('puts a man in a season for a start, the bench and a goal, each with its own reason',()=>{
  const i=buildClubIndex(club),s=i.seasons.find(x=>x.year===2011)!
  const a=s.men.find(m=>m.eid==='testers:a')!,b=s.men.find(m=>m.eid==='testers:b')!,c=s.men.find(m=>m.eid==='testers:c')!
  expect([a.l,a.g]).toEqual([1,1]);expect(c.b).toBe(1);expect(b.l).toBe(1)
  expect(whyText(a)).toBe('1 recorded start · 1 goal')
 })
 it('never joins an initial that two men of the club could carry',()=>{
  const i=buildClubIndex(club),s=i.seasons.find(x=>x.year===2011)!
  expect(s.unlinked).toContain('I. Beta');expect(s.unlinked).toContain('Unknown Man')
 })
 it('keeps a line-up man no record answers as a man of that season, by his printed name — never an ambiguous name',()=>{
  const i=buildClubIndex(club),s=i.seasons.find(x=>x.year===2011)!
  expect(s.named).toEqual([{name:'Unknown Man',l:1,b:0,g:0}])
  expect(s.named.some(n=>n.name==='I. Beta')).toBe(false)
  const r=fromWire('testers',JSON.parse(JSON.stringify(toWire(i))))
  expect(r.seasons.find(x=>x.year===2011)!.named).toEqual(s.named)
 })
 it('marks a man held only by his years as the weakest reason',()=>{
  const i=buildClubIndex(club),s=i.seasons.find(x=>x.year===1991)!
  expect(s.men).toEqual([{eid:'testers:d',l:0,b:0,g:0,y:true}]);expect(whyText(s.men[0]!)).toBe('At the club that season')
 })
 it('finds a record by alias and keeps a shared written name ambiguous',()=>{
  const f=nameFinder([...club.players,{eid:'testers:e',name:'Petar Alpha',aliases:[],from:1950,to:1951,person:null}])
  expect(f.find('p alpha',null)).toEqual(['testers:a'])
  expect(f.find('Petar Alpha',null).sort()).toEqual(['testers:a','testers:e'])
 })
 it('survives the compact wire unchanged',()=>{
  const i=buildClubIndex(club),r=fromWire('testers',JSON.parse(JSON.stringify(toWire(i))))
  expect(r.seasons.map(s=>s.year)).toEqual(i.seasons.map(s=>s.year))
  expect(r.byEid.get('testers:a')!.seasons).toEqual([2010,2011,2012])
  expect(r.seasons.find(s=>s.year===2011)!.men).toEqual(i.seasons.find(s=>s.year===2011)!.men)
 })
 it('reveals the score and the scorers only as the evening reaches them',()=>{
  const m={score:'2-1',scorers:[{name:'A',minute:12},{name:'B',minute:null}]}
  expect(revealAt(m,5)).toMatchObject({score:null,scorers:[],revealed:false})
  expect(revealAt(m,30).scorers.map(s=>s.name)).toEqual(['A'])
  expect(revealAt(m,90)).toMatchObject({score:'2-1',revealed:true})
  expect(revealAt(m,null).scorers).toHaveLength(2)
 })
 it('offers a door only when the match is documented enough for it',()=>{
  expect(canOffer('rebuild','scorers')).toBe(false);expect(canOffer('identify','scorers')).toBe(true);expect(canOffer('life','result')).toBe(true)
 })
})

describe('approve everything',()=>{
 const state=():State=>({clubs:[{id:'x',version:1,sources:[{id:'s1',title:'T',url:'u',excerpt:'old',reviewed:false,retrievedAt:'2026-01-01'},{id:'s2',title:'T2',url:'u',excerpt:'old',reviewed:true,retrievedAt:'2026-01-01',incoming:{excerpt:'new',retrievedAt:'2026-02-01',contentHash:'h'}}],
  findings:[{id:'f1',field:'a',value:'1',sources:['s1']},{id:'f2',field:'b',value:'2',sources:['s2'],decision:'rejected'},{id:'f3',field:'c',value:'3',sources:['s1'],superseded:{at:'',runId:'',adapter:'',reason:'newer'}}]}]} as unknown as State)
 it('approves every waiting fact, checks every page and takes a changed page’s new copy',()=>{
  const s=state();expect(approveAllPreview(s,null)).toEqual({facts:1,pages:2,clubs:1})
  const r=approveAll(s,null,'2026-11-29T00:00:00Z'),c=s.clubs[0]!
  expect(r).toEqual([{club:'x',facts:1,pages:2,newCopies:1,left:0}])
  expect(c.findings.map(f=>f.decision)).toEqual(['approved','rejected',undefined])
  expect(c.sources.every(x=>x.reviewed&&!x.incoming)).toBe(true);expect(c.sources[1]!.excerpt).toBe('new');expect(c.version).toBe(2)
 })
 it('touches only the club it is given',()=>{const s=state();expect(approveAll(s,'other')).toEqual([]);expect(s.clubs[0]!.version).toBe(1)})
})
