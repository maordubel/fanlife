/**
 * Which clubs may open a Legends career, proven once instead of on every cold server (the check drafts each club 24 times:
 * seconds of the one processor the whole site runs on). Writes `lib/legends/ready.json`: club -> digest of the cards that passed.
 * A club whose cards changed since is simply checked live. Run after a data wave: `npm run legends:ready`.
 */
import {writeFileSync} from 'node:fs'
import {EMPTY_CONTROL} from '@/lib/legends/ratings'
import {readiness} from '@/lib/legends/readiness'
import {allCatalogs} from '@/lib/legends/server'

async function main(){
 const out:Record<string,string>={}
 for(const {catalog,elig} of await allCatalogs(EMPTY_CONTROL)){const r=readiness(catalog.club,catalog.clubName,elig);console.log(catalog.club,r.verdict,r.men);if(r.verdict==='READY')out[catalog.club]=catalog.digest}
 writeFileSync('lib/legends/ready.json',JSON.stringify(Object.fromEntries(Object.entries(out).sort()),null,1)+'\n')
}
void main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
