import {describe, expect, it} from 'vitest'
import {storyLook} from '../lib/life/rush-render/human/storyLook'
import type {LookRow} from '../lib/life/rush-render/human/kit'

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
  it('does not share canonical actors with other clubs',()=>{
    for(const id of ['mate','amit','efi','keren','ilan','elder','yonatan'])
      expect(storyLook(id,32,'celtic',[ofir])).toBeNull()
  })
  it('keeps adult roles distinct even on a shared skeleton',()=>{
    const actors=['mate','amit','efi','keren','ilan','elder','yonatan'].map(id=>storyLook(id,32,club,[]))
    expect(new Set(actors.map(r=>r?.asset)).size).toBe(actors.length)
    expect(actors.every(r=>!!r?.rig)).toBe(true)
  })
})
