import type {CastId, LookRow} from './kit'

type Part = [body:CastId, top:string, trim:string, wear:string[]]
// Reuse animation rigs, never the source character's appearance or asset cache entry.
export const parts:Record<string,Part> = {
  'ofir-teen':['teen','#a2232d','#ebe4dc',[]],
  'ofir-adult':['father','#343e4c','#687587',[]],
  'amit-teen':['teen','#273650','#9b3336',[]],
  'amit-adult':['father','#667e95','#d4d7d0',['Acc_glasses_square','Hair2']],
  'efi-teen':['teen','#86212c','#392a2e',[]],
  'efi-adult':['father_heavy','#6e3238','#383638',['Hair2']],
  'keren-teen':['mother','#733d43','#ede7da',['Hair2']],
  'keren-adult':['mother','#434e56','#c3c5be',['Hair2']],
  barry:['grandfather','#92413d','#e4ded2',[]],
  ilan:['grandfather','#615d56','#b2a99d',['Acc_glasses_round','Hair2']],
  yonatan:['teen','#485258','#b9ac92',[]]
}
const rows = new Map<string,LookRow>()
export function storyLook(who:string,age:number,club:string,index:LookRow[]) {
  if(club!=='hapoel-tel-aviv')return null
  const name=who==='mate'?'ofir':who==='elder'?'barry':who
  if(!['ofir','amit','efi','keren','barry','ilan','yonatan'].includes(name))return null
  const key=parts[name]?name:name+(age<13?'':age<19?'-teen':'-adult')
  const part=parts[key]
  if(!part)return index.find(r=>r.club===club && r.id==='hta-'+name) ?? null
  const cached=rows.get(key)
  if(cached)return cached
  const id='hta-'+key
  const row:LookRow={id,asset:`look-hta-${key}`,rig:part[0],role:name,family:'canon',club,age:key.endsWith('-teen')?15:32,decade:'80s',wear:part[3],optional:[],bytes:0}
  rows.set(key,row)
  return row
}
