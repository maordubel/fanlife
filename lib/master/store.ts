import 'server-only'
import {appendFile,mkdir,readFile,readdir,rename,writeFile} from 'node:fs/promises'
import {AUDIT_ARCHIVE_DIR,SYSTEM_ACTOR,actorOf,newArchiveLines,splitAudit} from './audit-log'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {createHash} from 'node:crypto'
import type {State,Finding,AuditEntry} from './types'
import {seedState} from './seed'
import LAUNCH from './launch-defaults.json'
import HOLD from './owner-hold.json'
import {dataRoot,onServerless} from '@/lib/dataRoot'
import {durable,blobAuthReport,storeSoftFailure,migrationPending,blobRetired} from './durable'
const root=dataRoot
const globals=globalThis as typeof globalThis & {fanWrites?:Promise<unknown>}
/** Owner, 8.10.2026: "open everything that can open". A non-paused club with a compiled pack is live with all its playable gates (gates are only ever added; paused stays closed). */
function withLaunch(s:State):State{for(const c of s.clubs){const g=(LAUNCH as Record<string,number[]>)[c.id];if(!g||c.status==='paused')continue;c.status='live';c.gates=[...new Set([...c.gates,...g])].sort((a,b)=>a-b)}return s}
/** Owner, 14.11.2026: a held club is closed to the public until the owner opens it himself (ownerOpenedAt, stamped by the control room). Runs last. */
const HELD=new Set<string>(HOLD.clubs)
export function withHold(s:State):State{for(const c of s.clubs){if(!HELD.has(c.id)||(c.ownerOpenedAt&&c.ownerOpenedAt>=HOLD.since))continue;if(c.status==='live')c.status='review';c.gates=[]}return s}
function withRegistry(s:State):State{const have=new Set(s.clubs.map(c=>c.id));const add=seedState().clubs.filter(c=>!have.has(c.id));return withLaunch(add.length?{...s,clubs:[...s.clubs,...add]}:s)}
export const findingId=(f:Pick<Finding,'field'|'value'|'sources'>)=>'f-'+createHash('sha256').update(JSON.stringify([f.field,f.value,[...f.sources].sort()])).digest('hex').slice(0,16)
export const contentHash=(text:string)=>createHash('sha256').update(text).digest('hex').slice(0,24)
/** Older control files have findings without ids; give them their stable id on read. */
function withIds(s:State):State{for(const c of s.clubs)for(const f of c.findings){f.id??=findingId(f);if(f.approved&&!f.decision)f.decision='approved'}return s}
const CONTROL='control.json'
const parse=(text:string)=>withHold(withIds(withRegistry(JSON.parse(text))))
/** The control state and, when a durable store is connected, the ETag it was read at (for a conditional write). */
/** Public pages share one PARSED state for this long; a SAVE always re-reads the store (`mutate`) and drops the shared copy. */
const PAGE_READ_MS=10_000
async function readWithTag(maxAgeMs=0,shared=false):Promise<{state:State;etag:string|null}>{const d=durable();if(d){const r=await d.read(CONTROL,shared?{maxAgeMs,soft:false}:{fresh:true});return r?{state:parse(r.text),etag:r.etag}:{state:withHold(withIds(withRegistry(seedState()))),etag:null}}
 try{return{state:parse(await readFile(path.join(root(),CONTROL),'utf8')),etag:null}}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return{state:withHold(withIds(withRegistry(seedState()))),etag:null};throw e}}
/** The last error the durable store gave on a read, for the admin's storage line; null once a read succeeds. */
const health=globalThis as typeof globalThis & {fanStoreError?:string|null;fanLastGood?:string;fanLastGoodAt?:number;fanFailAt?:number}
/**
 * Pages read through here. If the connected store refuses (credentials, an outage, a plan's operation cap), the public site keeps
 * serving rather than a 500, and the admin says why; a WRITE never falls back (`mutate` reads with `readWithTag`, which throws),
 * so nothing is saved somewhere that will vanish. After a refusal the store is left alone for a minute — asking again on every
 * page view is what spends a capped plan's operations.
 */
export function readState():Promise<State>{
 const d=durable();if(!d)return readStateNow() // the local file: read as it is
 const kept=pageRead.kept
 if(kept&&kept.store===d&&Date.now()-kept.at<PAGE_READ_MS)return kept.value
 const mine={store:d,at:Date.now(),value:readStateNow().then(guard)}
 pageRead.kept=mine
 mine.value.catch(()=>{if(pageRead.kept===mine)pageRead.kept=null})
 return mine.value
}
/**
 * One parsed state for the whole server (25.12.2026). The control file had grown to 1.6 MB (the clubs' findings) and every `readState()`
 * parsed it again; the front page asks about thirty times a render (once per club for LIFE's door alone), which was most of its 2–5 s
 * on Cloud Run's CPU. globalThis: Next gives every route its own copy of this module. What it returns is shared, so a reader never
 * changes it: outside production it is frozen, and a test that tries fails.
 */
const pageRead=((globalThis as {fanPageRead?:{kept:{store:unknown;at:number;value:Promise<State>}|null}}).fanPageRead??={kept:null})
function guard(s:State):State{if(process.env.NODE_ENV!=='production')deepFreeze(s);return s}
function deepFreeze(v:unknown){if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.freeze(v);for(const x of Object.values(v))deepFreeze(x)}}
async function readStateNow():Promise<State>{
 if(durable()&&health.fanFailAt&&Date.now()-health.fanFailAt<RETRY_MS)return fallback()
 try{const r=(await readWithTag(PAGE_READ_MS,true)).state;health.fanStoreError=null;health.fanFailAt=0;remember(r);return r}
 catch(e){if(!durable())throw e;health.fanStoreError=String((e as Error)?.message||e).slice(0,300);health.fanFailAt=Date.now();console.error('[fan-life] durable store read failed:',health.fanStoreError)
  return fallback()}
}
const RETRY_MS=60_000
/**
 * A02 (audit 8.10.2026): the last state this instance read is trusted for a while — a paused club stays paused.
 * Cold start with no copy anywhere (owner, 12.10.2026: the Blob store hit its plan cap and the hub went EMPTY — "an immediate
 * solution, permanent"): the PUBLISHED lineup — the registry plus the owner's launch defaults (8.10.2026, "open everything that
 * can open"), in which a club the registry pauses stays paused — instead of every club closed. Pages normally never reach this:
 * the shared data cache keeps serving the last copy the store gave.
 */
function fallback():State{return health.fanLastGood&&Date.now()-(health.fanLastGoodAt||0)<LAST_GOOD_MS?JSON.parse(health.fanLastGood) as State:publishedSeed()}
/** A copy another instance may have changed since is trusted only briefly. */
const LAST_GOOD_MS=10*60_000
function remember(s:State){health.fanLastGood=JSON.stringify(s);health.fanLastGoodAt=Date.now()}
export function closedSeed():State{const s=seedState();for(const c of s.clubs){c.status='paused';c.gates=[]}return s}
export function publishedSeed():State{return withHold(withLaunch(seedState()))}
/** True when the last read failed and pages are running on a fallback (last good or closed). */
export const stateUnavailable=()=>!!health.fanStoreError
/** Where the control room keeps its state, for the health line in the admin. */
export function storageInfo():{kind:'vercel-blob'|'supabase'|'memory'|'disk'|'temporary';durable:boolean;note:string;error?:string;migration?:{pending:string|null;blobRetired:boolean}}{const d=durable();const mig=d?.kind==='supabase'?{pending:blobRetired()?null:migrationPending(),blobRetired:blobRetired()}:undefined;if(mig?.pending)return{kind:'supabase',durable:false,note:`Moving to Supabase: ${mig.pending} is still only in Vercel Blob, which is not answering. Pages run on the published lineup; saves that depend on it are refused (nothing is overwritten). It copies across by itself when Blob answers.`,error:'migration-pending',migration:mig};const soft=storeSoftFailure();if(d&&!health.fanStoreError&&soft&&Date.now()-soft.at<10*60_000)return{kind:d.kind,durable:false,note:'The store refused a read in the last ten minutes; pages carried on with the copy they had, and a save may fail until it answers.',error:`${soft.name}: ${soft.error} · ${JSON.stringify(blobAuthReport())}`};if(d)return health.fanStoreError?{kind:d.kind,durable:false,note:'A storage store is connected but refused the last read, so nothing can be saved until it answers.',error:`${health.fanStoreError} · ${JSON.stringify(blobAuthReport())}`}:{kind:d.kind,durable:true,note:'Saved to durable storage.',migration:mig};if(onServerless())return{kind:'temporary',durable:false,note:'No storage connected: changes last until this server instance restarts. Set SUPABASE_SERVICE_ROLE_KEY to keep them.'};return{kind:'disk',durable:true,note:`Saved on this machine (${root()}).`}}
/** F19: entries past AUDIT_KEEP are appended to their month's archive file BEFORE control.json drops them. */
async function rotateAudit(s:State){const {kept,archive}=splitAudit(s.audit);if(kept===s.audit)return;const d=durable()
 if(d){for(const [month,rows] of Object.entries(archive)){for(let i=0;i<10;i++){if(i)await pause(i);const cur=await d.read(`${AUDIT_ARCHIVE_DIR}/${month}.jsonl`);const add=newArchiveLines(cur?.text||'',rows);if(!add||await d.write(`${AUDIT_ARCHIVE_DIR}/${month}.jsonl`,(cur?.text||'')+add,cur?.etag??null))break;if(i===9)throw new Error('Audit archive is busy. Try again.')}}s.audit=kept;return}
 const dir=path.join(root(),AUDIT_ARCHIVE_DIR);await mkdir(dir,{recursive:true});for(const [month,rows] of Object.entries(archive)){const f=path.join(dir,`${month}.jsonl`);const add=newArchiveLines(await readFile(f,'utf8').catch(()=>''),rows);if(add)await appendFile(f,add,{mode:0o600})}s.audit=kept}
/** Pause between retries: grows with the attempt and is jittered, so two writers that collided do not collide again in step. */
const pause=(attempt:number)=>new Promise<void>(r=>setTimeout(r,Math.min(1200,60*1.6**attempt)*(0.5+Math.random())))
/** A change that loses the race re-reads and re-applies, up to this many times (owner, 9.10.2026: "the control room is busy" kept appearing at 5 immediate retries). */
const WRITE_ATTEMPTS=24
export function mutate<T>(fn:(s:State)=>T):Promise<T>{const op=(globals.fanWrites||Promise.resolve()).then(async()=>{const d=durable()
 if(d){// optimistic: read with its ETag, apply, write only if nobody wrote in between; otherwise wait a beat, re-read and re-apply
  for(let attempt=0;attempt<WRITE_ATTEMPTS;attempt++){if(attempt)await pause(attempt);const {state:s,etag}=await readWithTag();const result=fn(s);s.revision++;await rotateAudit(s);const won=await d.write(CONTROL,JSON.stringify(s),etag);pageRead.kept=null;if(won){remember(s);return result}}
  throw new Error(`The control room is busy: ${WRITE_ATTEMPTS} attempts lost the race to other saves. Wait a few seconds and try again.`)}
 const {state:s}=await readWithTag();const result=fn(s);s.revision++;await mkdir(root(),{recursive:true});await rotateAudit(s);const temp=path.join(root(),`${randomUUID()}.tmp`);await writeFile(temp,JSON.stringify(s),{mode:0o600});await rename(temp,path.join(root(),CONTROL));return result});globals.fanWrites=op.catch(()=>undefined);return op}
/** Archived months, newest first, for the control room or an export. */
export async function auditArchiveMonths():Promise<string[]>{const d=durable();if(d)return(await d.list(`${AUDIT_ARCHIVE_DIR}/`)).map(f=>f.split('/').pop()!).filter(f=>/^(\d{4}-\d{2}|undated)\.jsonl$/.test(f)).map(f=>f.slice(0,-6)).sort().reverse();try{return(await readdir(path.join(root(),AUDIT_ARCHIVE_DIR))).filter(f=>/^(\d{4}-\d{2}|undated)\.jsonl$/.test(f)).map(f=>f.slice(0,-6)).sort().reverse()}catch{return[]}}
export async function readAuditArchive(month:string):Promise<AuditEntry[]>{if(!/^(\d{4}-\d{2}|undated)$/.test(month))throw new Error('Unknown archive month.');const d=durable();if(d){const r=await d.read(`${AUDIT_ARCHIVE_DIR}/${month}.jsonl`);return(r?.text||'').split('\n').filter(Boolean).map(l=>JSON.parse(l) as AuditEntry)}try{return(await readFile(path.join(root(),AUDIT_ARCHIVE_DIR,`${month}.jsonl`),'utf8')).split('\n').filter(Boolean).map(l=>JSON.parse(l) as AuditEntry)}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return[];throw e}}
export {actorOf}
/** Every entry names who acted (F19). Owner actions pass `actorOf(session)`; anything unattributed is `system`, never an evaluator. */
export function audit(s:State,action:string,target:string,detail='',extra:Partial<Pick<AuditEntry,'actor'|'role'|'before'|'after'|'reason'>>={}){s.audit.push({at:new Date().toISOString(),action,target,detail,...extra,actor:extra.actor||SYSTEM_ACTOR.actor,role:extra.role||(extra.actor?undefined:SYSTEM_ACTOR.role)})}
