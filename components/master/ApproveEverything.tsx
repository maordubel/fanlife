'use client'
import {useAdminApi} from './adminApi'

type Preview={facts:number;pages:number;clubs:number}
type Result={total:{facts:number;pages:number;batches:number}}

/**
 * ONE CLICK FOR EVERYTHING WAITING (29.11.2026). Counts first (a dry run), then one confirm that says the numbers, then the
 * click. Without `club` it covers every club and every research-desk batch; with it, that club only. Superseded facts and
 * facts already answered keep their state (lib/master/approve-all.ts). Every club gets one line in the audit log.
 */
export function ApproveEverything({club,clubName,label}:{club?:string;clubName?:string;label?:string}){
 const api=useAdminApi()
 const run=async()=>{
  const p=await api.post<Preview>('approve/everything',{clubId:club??null,dry:true},'')
  if(!p)return
  const where=clubName?`for ${clubName}`:p.clubs?`across ${p.clubs} club${p.clubs===1?'':'s'}`:''
  const what=[p.facts?`${p.facts} fact${p.facts===1?'':'s'}`:'',p.pages?`${p.pages} page${p.pages===1?'':'s'} to mark as checked`:''].filter(Boolean).join(' and ')
  if(!window.confirm(`Approve everything waiting ${where}?\n\n${what||'No facts or pages wait.'}${club?'':'\nPlus every waiting batch on the research desk.'}\n\nNothing opens to fans by this click. Each club gets one line in the audit log.`))return
  const r=await api.post<Result>('approve/everything',{clubId:club??null},'')
  if(r){api.setNotice(`Approved ${r.total.facts} facts, checked ${r.total.pages} pages${r.total.batches?`, approved ${r.total.batches} research batches`:''}.`)}
 }
 return <div className="desk-approve-all" data-testid="approve-everything">
  <button type="button" className="desk-btn min-h-tap" disabled={api.busy} onClick={()=>void run()}>{label??'Approve everything waiting'}</button>
  {api.notice&&<p className="desk-state" data-state="ok" role="status">{api.notice}</p>}
  {api.error&&<p className="desk-state" data-state="error" role="alert">{api.error}</p>}
 </div>
}
