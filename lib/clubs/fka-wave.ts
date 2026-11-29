import 'server-only'
import {mergeWave} from './waves'
import supply from '@/content/manual/kit-supply-tables.json'
import type {ClubData} from './contract'
/**
 * The kit archive completion waves of 28.11.2026:
 *  - wave-kit-archive-fka-*: every outfield kit Football Kit Archive lists (scripts/kits/import-fka-collection.py) — fills a pack kit's
 *    missing colours, maker and sponsor by id and adds the seasons/variants the pack lacks;
 *  The supply-table fill (maker/sponsor by season) runs after every wave: withKitSupply below, applied in withBaseWaves.
 */
import fenerbahce from '@/club-packs/fenerbahce/wave-kit-archive-fka-2026-11-28.json'
import partizan from '@/club-packs/partizan-belgrade/wave-kit-archive-fka-2026-11-28.json'
import hapoelPetahTikva from '@/club-packs/hapoel-petah-tikva/wave-kit-archive-fka-2026-11-28.json'
import zrinjski from '@/club-packs/zrinjski-mostar/wave-kit-archive-fka-2026-11-28.json'
import wydad from '@/club-packs/wydad-casablanca/wave-kit-archive-fka-2026-11-28.json'
import maccabiHaifa from '@/club-packs/maccabi-haifa/wave-kit-archive-fka-2026-11-28.json'
import alAhly from '@/club-packs/al-ahly/wave-kit-archive-fka-2026-11-28.json'
const FKA:Record<string,unknown>={fenerbahce,'partizan-belgrade':partizan,'hapoel-petah-tikva':hapoelPetahTikva,'zrinjski-mostar':zrinjski,'wydad-casablanca':wydad,'maccabi-haifa':maccabiHaifa,'al-ahly':alAhly}
/** Merged last (compilePackEuro), so a fill record reaches a kit of any earlier wave by its id. */
export const withKitWave=<T extends Record<string,unknown>>(club:string,pack:T):T=>FKA[club]?mergeWave(pack,FKA[club] as never):pack
type Row=[string,string,string]
const SUPPLY_TABLES=(supply as unknown as {clubs:Record<string,{url:string;rows:Row[]}>}).clubs
/** 'A–B' → A/A+1 … (B-1)/B; 'A–' → A/A+1 only (rules in content/manual/kit-supply-tables.json). */
export function supplySeasons(period:string):string[]{
 const m=/^(\d{4})[–-](\d{4})?$/.exec(period);if(!m)return []
 // before 1975 makers' marks were not printed on shirts: a table maker there would draw a logo the shirt never had
 const a=Math.max(1975,Number(m[1])),b=m[2]?Number(m[2]):Number(m[1])+1
 return Array.from({length:Math.max(0,b-a)},(_,i)=>`${a+i}/${String(a+i+1).slice(-2)}`)
}
/** season → value per field; '—', two-sponsor cells and seasons two rows disagree on give nothing */
export function supplyTable(rows:readonly Row[]):{manufacturer:Map<string,string>;sponsor:Map<string,string>}{
 const out={manufacturer:new Map<string,string|false>(),sponsor:new Map<string,string|false>()}
 for(const [period,maker,sponsor] of rows)for(const s of supplySeasons(period))for(const [f,v] of [['manufacturer',maker],['sponsor',sponsor]] as const){
  if(!v||/^[—–-]$/.test(v)||v.includes(' / '))continue
  const prev=out[f].get(s);out[f].set(s,prev===undefined||prev===v?v:false)
 }
 const keep=(m:Map<string,string|false>)=>new Map([...m].filter((e):e is [string,string]=>e[1]!==false))
 return {manufacturer:keep(out.manufacturer),sponsor:keep(out.sponsor)}
}
/**
 * After every wave: a kit that names no maker or no sponsor takes it from the club's supply table for its season (28.11.2026).
 * Never over a named field; the table's Wikipedia page joins the kit's sources so the card can show where it came from.
 */
export function withKitSupply(club:string,data:ClubData):ClubData{
 const t=SUPPLY_TABLES[club];if(!t||!data.kits)return data
 const tab=supplyTable(t.rows),sid=`${club}-wiki-kit-supply`
 let used=false
 const kits=data.kits.map(f=>{
  const v=f.value as unknown as Record<string,unknown>,s=String(v.season??''),add:Record<string,string>={}
  for(const p of ['manufacturer','sponsor'] as const){const x=tab[p].get(s);if(!v[p]&&x)add[p]=x}
  if(!Object.keys(add).length)return f
  used=true
  return {...f,value:{...v,...add} as never,sources:[...new Set([...f.sources,sid])]}
 })
 if(!used)return data
 const src={id:sid,title:'Kit manufacturers and shirt sponsors — Wikipedia',url:t.url,publisher:'Wikipedia',access:'available' as const,checkedAt:'2026-11-28'}
 return {...data,kits,sources:[...(data.sources??[]).filter(s=>s.id!==sid),src]}
}
