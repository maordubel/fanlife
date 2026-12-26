import {describe, expect, it} from 'vitest'
import {storyLook} from '../lib/life/rush-render/human/storyLook'
import type {LookRow} from '../lib/life/rush-render/human/kit'
import {readFileSync} from 'node:fs'
import {CAST_BOOK, castBookName} from '../lib/life/hood/castBook'
import {castName, HOOD_CAST} from '../lib/life/hood/cast'
import {isMother, lookFor, ROLE_OF} from '../lib/life/hood/looks'
import {hoodWord} from '../lib/life/hood/words'
import {whoOf} from '../lib/life/hood/voice'
import {swapNow} from '../lib/life/rush-render/human/swap'

const club='hapoel-tel-aviv'
const ofir:LookRow={id:'hta-ofir',asset:'look-hta-ofir',family:'canon',club,role:'friend',age:8,decade:'80s',wear:[],optional:[],bytes:0}
describe('LIFE named actors',()=>{
  it('preserves Ofir but switches to a teen and then an adult skeleton',()=>{
    const pick=(age:number)=>storyLook('mate',age,club,[ofir])
    expect(pick(8)).toBe(ofir)
    expect(pick(12)).toBe(ofir)
    expect(pick(13)?.rig).toBe('teen')
    expect(pick(18)?.rig).toBe('teen')
    expect(pick(19)?.rig).toBe('father')
    expect(pick(40)?.asset).toBe('look-hta-ofir-adult')
    expect(pick(8)).toBe(ofir)
  })
  it('is the same person at every club: the look never changes, only the clothes\' colours (owner, 25.12.2026)',()=>{
    for(const c of ['celtic','panathinaikos','raja-casablanca'])for(const age of [8,15,32])for(const id of ['mate','amit','efi','keren','ilan','elder','yonatan'])
      expect(storyLook(id,age,c,[ofir])?.asset,`${c} ${id} ${age}`).toBe(storyLook(id,age,club,[ofir])?.asset)
  })
  it('keeps adult roles distinct even on a shared skeleton',()=>{
    const actors=['mate','amit','efi','keren','ilan','elder','yonatan'].map(id=>storyLook(id,32,club,[]))
    expect(new Set(actors.map(r=>r?.asset)).size).toBe(actors.length)
    expect(actors.every(r=>!!r?.rig)).toBe(true)
  })
})

/** the owner, 24.12.2026: "was the mother defined as two people, and comes as another every time?" She was: `rachel` at home, `mum` in a scene */
describe('LIFE his mother is one woman',()=>{
  const index=(JSON.parse(readFileSync('scripts/life/assets/looks.json','utf8')) as {looks:LookRow[]}).looks.map(r=>({...r,club:r.club??null}))
  it('has one look on a club, whatever the year and whichever of her two names asks',()=>{
    expect(['mum','rachel'].every(isMother)).toBe(true)
    for(const c of [club,'panathinaikos','celtic','raja-casablanca']){
      const seen=new Set(['70s','80s','90s','00s','10s','20s',null].map(decade=>lookFor(index as never,{role:ROLE_OF.mum!,club:c,decade})?.id))
      expect([c,...seen]).toEqual([c,'hta-rachel'])
    }
  })
  it('has one name and one voice',()=>{
    const book=CAST_BOOK.find(c=>c.id==='rachel')!
    for(const c of [club,'panathinaikos','olympiacos','celtic','fenerbahce']) expect(castBookName(c,book,hoodWord)).toBe(castName(c,'mum',null,hoodWord))
    expect(whoOf('rachel',true)).toBe(whoOf('mum',true))
  })
  it('is dressed in one place: nobody in the picture asks for a mother of his own',()=>{
    const stage=readFileSync('lib/life/rush-render/stage.ts','utf8'), host=readFileSync('components/clubs/life/hood/HoodHost.tsx','utf8')
    expect(stage.match(/role: 'mother'/g)).toHaveLength(1)
    // one place gives everybody his look (stage.ts lookOf), and it asks for her by who she is
    expect(stage).toMatch(/const lookOf = [^\n]*\n\s*if\(isMother\(id\)\)return motherLook\(\)/)
    // no scene is shown while anybody named in it, she too, is still on the way
    expect(stage).toMatch(/c\.who\.startsWith\('row:'\) \? null : named\.get\(c\.who\); if \(f && troupe\?\.coming\(f\)\) half = true/)
    expect(host).toMatch(/speakerFace\(sp: string\)[^\n]*isMother\(sp\) \? faceOf\('mum'\)/)
    expect(host).toMatch(/speakerName\(sp: string\)[^\n]*isMother\(sp\) \?/)
  })
  it('and she is the only one of the family who stood in the cast book as well',()=>{
    const twice=CAST_BOOK.filter(b=>Object.values(HOOD_CAST).some(p=>p.worker===b.id && p.who!==b.id)).map(b=>b.id)
    expect(twice.sort()).toEqual(['barry','rachel'])
  })
  it('never changes in front of him: a body made this moment takes its look at once',()=>{
    const m={unseen:false,cut:false,inView:true,dist:2,heldFor:0}
    expect(swapNow(m)).toBe(false)
    expect(swapNow({...m,fresh:true})).toBe(true)
  })
})
