/**
 * Writes every repository club's compiled base to content/compiled/ (lib/clubs/precompiled.ts says why and when it is read).
 * Runs as the first half of `npm run build`. Compiles with the precompiled reader OFF, so it can never copy an older file.
 */
import {mkdirSync,readFileSync,readdirSync,writeFileSync,rmSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
process.env.FANLIFE_PRECOMPILED='off'
async function main(){
 const {loadClubBase,CORE_CLUB_IDS}=await import('@/lib/clubs/resolver')
 const {COMPILED_DIR}=await import('@/lib/clubs/precompiled')
 rmSync(COMPILED_DIR,{recursive:true,force:true});mkdirSync(COMPILED_DIR,{recursive:true})
 const {clubLife}=await import('@/lib/clubs/life/pack')
 const life:Record<string,boolean>={}
 const stamp=`${new Date().toISOString()}-${randomUUID().slice(0,8)}`,done:string[]=[]
 for(const id of CORE_CLUB_IDS){const t=Date.now(),r=await loadClubBase(id);if(!r)continue
  writeFileSync(path.join(COMPILED_DIR,`${id}.json.gz`),gzipSync(JSON.stringify({stamp,...r})));done.push(id);life[id]=clubLife(r.data).readiness.playable
  console.log(`precompiled ${id} in ${Date.now()-t} ms`)}
 const waves=path.join('research-data','daily-waves'),packed=path.join(COMPILED_DIR,'waves');mkdirSync(packed)
 for(const f of readdirSync(waves).filter(n=>n.endsWith('.json')))writeFileSync(path.join(packed,`${f}.gz`),gzipSync(readFileSync(path.join(waves,f))))
 // the manifest is written last: a build that stopped half-way leaves no manifest, and the server compiles
 writeFileSync(path.join(COMPILED_DIR,'manifest.json'),JSON.stringify({schema:1,stamp,clubs:done,life},null,1)+'\n')
 await gates(stamp).catch(e=>console.log(`gates: left to the server (${String((e as Error)?.message||e).slice(0,160)})`))
}
/** The front page's heaviest answer, where the builder's processor is free (rule vercel-free-tier). No store or no certain answer: the server works it out. */
async function gates(stamp:string){
 const {durable}=await import('@/lib/master/durable')
 if(!durable())return console.log('gates: left to the server (no store here)')
 const {COMPILED_DIR,BUILT_GATES}=await import('@/lib/clubs/precompiled')
 const [{readState},{gatesForBuild}]=await Promise.all([import('@/lib/master/store'),import('@/lib/home/club-gates')])
 const t=Date.now(),ids=(await readState()).clubs.map(c=>c.id)
 const built=await Promise.race([gatesForBuild(ids),new Promise<null>(r=>setTimeout(()=>r(null),120_000).unref())])
 if(!built)return console.log('gates: left to the server (no certain answer)')
 writeFileSync(path.join(COMPILED_DIR,BUILT_GATES),gzipSync(JSON.stringify({stamp,...built})))
 console.log(`gates of ${ids.length} clubs in ${Date.now()-t} ms`)
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
