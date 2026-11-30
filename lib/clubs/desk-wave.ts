import desk from '@/content/generated/desk-waves.json'
import wiki from '@/content/generated/wiki-years.json'
import {mergeWave} from './waves'

/**
 * The approved desk facts of repository-pack clubs, and the years Wikipedia's infobox gives a man the index could place in no
 * season (scripts/research/wiki-years.ts, content/generated/wiki-years.json). Both: (lib/research/desk-wave.ts, built daily by
 * `.github/workflows/desk-waves.yml` into content/generated/desk-waves.json), merged last into a club's pack by the usual
 * wave rules: a new man is added, an existing man only gains the years his record lacked.
 */
const FILES=[desk,wiki] as {clubs:Record<string,unknown>}[]
export function withDeskWave<T extends Record<string,unknown>>(pack:T,clubId:string):T{
 // the builder reads the packs WITHOUT this wave, so a man it added yesterday is not "already held" today
 if(process.env.FAN_LIFE_NO_DESK_WAVE==='1')return pack
 let out=pack
 for(const f of FILES){const w=f.clubs[clubId];if(w)out=mergeWave(out,w as never)}
 return out
}
