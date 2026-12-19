import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {expect, it} from 'vitest'
import {leadKey, leads} from './leads'
import {parts} from './storyLook'
import {signatures} from './signatures'

it('covers every shipped principal and every story rig, preserving Batya',()=>{
  const manifest=JSON.parse(readFileSync(join(process.cwd(),'public/life/assets/manifest.json'),'utf8')) as {looks:{index:{asset:string}[]}}
  const ids=[...manifest.looks.index.map(row=>row.asset),...Object.keys(parts).map(k=>'look-hta-'+k)]
  expect(leadKey('look-hta-neighbour')).toBe('')
  for(const id of ids){
    if(id==='look-hta-neighbour')continue
    const key=leadKey(id)
    expect(signatures[key],id).toBeDefined()
    expect(leads[key]?.iris,id).toMatch(/^#[a-f0-9]{6}$/)
    expect(leads[key]!.shape.every(n=>Math.abs(n)<.5)).toBe(true)
  }
})
it('keeps hero and parent distinct even when both use the same adult body',()=>{
  for(const prefix of ['look-hero','look-hta-pogi']){
    const child=leads[leadKey(prefix+'-6')]!
    expect(child).toBe(leads[leadKey(prefix+'-adult')])
    expect(child).not.toBe(leads[leadKey('look-father-90s')])
  }
  expect(leadKey('look-hero-12-00s')).toBe('hero')
  expect(leadKey('cast:barry')).toBe('')
})
