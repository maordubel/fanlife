import {edition} from '@/components/clubs/life/hood/acts/edition'
import type {HoodThings} from '@/lib/life/hood/things'
import {describe, expect, it} from 'vitest'
import {extraBeat,fitPlan,blocks,fabric,pack,pull,slide,rally,lit,doubles,valid,stencilOf} from '@/components/clubs/life/hood/acts/crewGame'
import {mosaic} from '@/lib/life/hood/acts/paths'
import {missionActEffects} from '@/lib/life/hood/story/script/act-owner'

describe('the end remembers the hands that made it',()=>{
  it('uses the specific way, never every visit to the kiosk or the corner',()=>{
    expect(extraBeat('night-thing','confetti','programme-hunt')).toBe('cut')
    expect(extraBeat('night-thing','flag','programme-hunt')).toBeNull()
    expect(extraBeat('the-wall','listen','radio-dial')).toBeNull()
    expect(extraBeat('the-wall','sandwiches','coin-count')).toBeNull()
    expect(extraBeat('their-banner','the-long-way','four-journeys')).toBe('raid')
    expect(extraBeat('missing-square','swap','sticker-triangle')).toBe('swap')
  })
  it('preserves every initial error when changing a plan, including retries',()=>{
    for(const level of [0,1,2])for(const seed of [17,18,19]){
      const s=mosaic(seed,level)
      const errors=()=>s.now.map((v,i)=>v!==s.plan[i])
      const before=errors()
      for(const mask of [1,32768,1234,65534]){
        fitPlan(s,mask)
        expect(errors()).toEqual(before)
        expect(s.plan).toEqual(s.plan.map((_,i)=>lit(mask,i)))
      }
    }
    for(const v of [0,65535,-1,NaN,true,'12'])expect(valid(v)).toBe(false)
  })
  it('protects the first copy and the tickets',()=>{
    const bits=(a:number[])=>a.reduce((m,i)=>m|1<<i,0)
    expect(doubles(bits([3,8,10,14]))).toBe(true)
    expect(doubles(bits([0,8,10,14]))).toBe(false)
  })
  it('keeps the exact painting while projecting a four by four pattern',()=>{
    const pixels=fabric(4178);pixels[730]=true
    expect(fabric(0,pack(pixels))).toEqual(pixels)
    expect(blocks(pixels)).toBe(4178)
    expect(pull(0,0,0,400)).toEqual([.35,0])
    expect(slide(1,0).cm).toBeNull()
    expect(slide(.87,0).cm).toBeLessThan(19)
    expect(rally([70,60,45],2,1)).toEqual([68,58,73])
  })
  it('keeps the piece he sprayed as the stencil of the next banner, and never an empty or a solid wall',()=>{
    const rows=(f:(x:number,y:number)=>boolean)=>Array.from({length:8},(_,y)=>Array.from({length:12},(_,x)=>f(x,y)?'2':'0').join('')).join('/')
    const s=stencilOf(rows((x,y)=>x<6&&y>1))
    expect(valid(s['crew:design'])).toBe(true)
    expect(s['crew:wall']).toBe(s['crew:design'])
    const cloth=fabric(s['crew:design'] as number,s['crew:print'])
    expect(cloth[12*40+3]).toBe(true);expect(cloth[12*40+30]).toBe(false)
    expect(stencilOf(rows(()=>false))).toEqual({})
  })
  it('keeps the custom design alongside the original result',()=>{
    const effects=missionActEffects('the-end',{grade:'clean',flags:{'crew:design':345},keep:null})
    expect(effects).toContainEqual(expect.objectContaining({flag:'crew:design',v:345}))
  })
})

it('does not borrow a shirt from another club or from a season still to come',()=>{
  const things:HoodThings={crest:null,cards:[],kits:[1991,1992,1993].map(year=>({year,season:String(year),src:String(year)})),shelf:{club:'test',version:'1',men:[],polls:[],clips:[],lineups:[],kits:true,shirts:true,quiz:false,rumble:false,legends:false}}
  const deal=(club:string,year:number)=>edition(things,club,year,'kit-detective','shirt-swap/swap',16)
  expect(deal('other',1995).file).toBeUndefined()
  expect(deal('test',1993).file).toBeUndefined()
  expect(deal('test',1994).file?.q.options).toEqual(['1993','1992','1991'])
})
