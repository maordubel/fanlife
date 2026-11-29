import type {State} from './types'
import {isPending} from './researchMerge'

/**
 * APPROVE EVERYTHING (owner, 29.11.2026: "approving one by one is impossible — give me one click for all"). Pure over the
 * control state, so the same rules run in the API, in a test and in a one-off repair.
 *
 * One click is the owner's review of every page a club's waiting facts cite AND a yes to every waiting fact:
 *   · a page not yet checked is marked checked; a page whose copy CHANGED takes the new copy (what "Yes, use the new copy" does);
 *   · every waiting fact becomes approved, with the time of the click;
 *   · a fact that was SUPERSEDED by a newer run stays out (a newer fact replaced it — approving it would bring back the old
 *     reading), and a fact already decided (yes, no or later) keeps its decision.
 * Each club gets one audit line with the counts, before and after. Nothing here opens a club or a gate.
 */
export type ApproveAllClub={club:string;facts:number;pages:number;newCopies:number;left:number}
export function approveAll(s:State,clubId:string|null,at=new Date().toISOString()):ApproveAllClub[]{
 const out:ApproveAllClub[]=[]
 for(const c of s.clubs){
  if(clubId&&c.id!==clubId)continue
  const waiting=c.findings.filter(isPending)
  const touched=c.sources.filter(x=>!x.reviewed||x.incoming)
  if(!waiting.length&&!touched.length)continue
  let newCopies=0
  for(const src of touched){
   if(src.incoming){src.excerpt=src.incoming.excerpt;src.retrievedAt=src.incoming.retrievedAt;src.contentHash=src.incoming.contentHash;delete src.incoming;newCopies++}
   src.reviewed=true
  }
  for(const f of waiting){f.decision='approved';f.approved=true;f.decidedAt=at;delete f.reason}
  c.version++
  out.push({club:c.id,facts:waiting.length,pages:touched.length,newCopies,left:c.findings.filter(isPending).length})
 }
 return out
}
/** what a click would do, counted without changing anything — the confirm dialog says these numbers before the click */
export function approveAllPreview(s:State,clubId:string|null):{facts:number;pages:number;clubs:number}{
 let facts=0,pages=0,clubs=0
 for(const c of s.clubs){if(clubId&&c.id!==clubId)continue;const f=c.findings.filter(isPending).length,p=c.sources.filter(x=>!x.reviewed||x.incoming).length;if(f||p){clubs++;facts+=f;pages+=p}}
 return {facts,pages,clubs}
}
