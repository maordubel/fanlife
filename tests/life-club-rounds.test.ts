import {describe,expect,it} from 'vitest'
import {rounds,fillTeam,shape,dayOK,validPick,type Man,type Shelf} from '@/lib/life/hood/clubRounds'
import type {HoodThings} from '@/lib/life/hood/things'

const men:Man[]=shape.map((role,i)=>({name:'Player '+i,from:1980,id:'p'+i,roles:[role],mystery:i===1}))
const shelf:Shelf={men,club:'club',version:'a',polls:[{id:'p',prompt:'Captain?'}],legends:true,rumble:true,shirts:true,quiz:true,kits:true,
  lineups:[{day:'1990-04-04',name:'Match',q:{id:'m',prompt:'Who?',options:['A','B','C'],right:0,explain:'A'}}],
  clips:[{day:'1990-03-04',id:'g',vs:'Other',minute:''}]}
const things:HoodThings={shelf,crest:null,cards:[],kits:[1987,1988,1989].map(year=>({year,season:String(year),src:String(year)}))}
const kinds=(m:string,age=20,night:string|null=null)=>rounds(things,'club',1991,m,night,'s',age).map(r=>r.kind)

describe('club memories',()=>{
  it('uses the right club and only a completed year or the date on the slip',()=>{
    expect(rounds(things,'other',1991,'cupboard',null,'s')).toEqual([])
    expect(dayOK('1990-02-29')).toBe(false)
    expect(kinds('open-wall',20,'1990-03-03')).toEqual([])
    expect(kinds('open-wall',20,'1990-03-04')).toEqual(['goal'])
    expect(rounds(things,'club',1990,'open-wall',null,'s')).toEqual([])
    expect(validPick('Z9','shot')).toBe(false)
    expect(validPick('C1','header')).toBe(true)
  })
  it('offers one optional round and leaves the closing walk alone',()=>{
    for(const [m,k] of Object.entries({'f06-envelope':'pairs','f19-shelf':'shirt','train-debut':'goal','train-last-sub':'xi','dads-hero':'cow','the-vote':'vote','bio-kiosk':'rumble'})){
      expect(kinds(m)).toEqual([k])
    }
    expect(kinds('f32-road',60,'1990-03-04')).toEqual([])
    expect(kinds('cupboard',53)).not.toContain('legends')
    expect(kinds('f29-open-page',54)).toEqual(['legends'])
    expect(kinds('cupboard',54)).toContain('legends')
  })
  it('does not consume a required forward as a midfielder or let a player take two places',()=>{
    const flex:Man={...men[9]!,roles:['MF','FW']}
    const pool=[flex,...men.filter((_,i)=>i!==9)]
    const team=fillTeam(pool)!
    expect(team.slice(9).map(m=>m.id).sort()).toEqual([men[10]!.id,flex.id].sort())
    expect(new Set(team.map(m=>m.id)).size).toBe(11)
    expect(fillTeam(pool.slice(1))).toBeNull()
    expect(fillTeam(pool,[men[0],men[1],men[1]])).toBeNull()
  })
})
