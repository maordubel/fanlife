'use server'
import {randomBytes} from 'node:crypto'
import {door} from '@/lib/features-server'
import {applyAction,parseAction} from '@/lib/legends/career'
import {acceptFriendly,closeFriendly,createFriendly,friendlyView,lockSide,MAX_OPEN,statusAt,tokenHash,type FriendlyView} from '@/lib/legends/friendly'
import {claimKeys,viewer} from '@/lib/legends/owner'
import {ctxFor,marketPage,startCareer} from '@/lib/legends/server'
import {claimDeviceCareers,deleteArchived,flushArchives,readSeasonArchive,storedSeasons,insertFriendly,mutateCareer,mutateFriendly,ownerIndex,readCareer,readFriendly,SaveUnavailable,setStatus} from '@/lib/legends/store'
import {careerView,type CardView,type CareerView} from '@/lib/legends/view'
import {withHighlights} from '@/lib/legends/kits'
import {coversFor,type CoverData} from '@/lib/legends/cover'
import {buildRecords,type Records,type SeasonSource} from '@/lib/legends/records'
import {albumAward} from '@/lib/album/award'

/**
 * LEGENDS MANAGER's server actions. The browser sends an intent with the revision it saw and a fresh key; the server reads who
 * is asking, loads the career, checks it is theirs, applies ONE action and saves it with compare-and-swap. Nothing the browser
 * says about money, results or clubs is believed (§2.11).
 */
type Fail={ok:false;error:string;code?:string;view?:CareerView}
const UNAVAILABLE='Saving is not available right now — nothing was changed.'
const open=async()=>(await door('fanLeague')).open
const fail=(e:unknown,what:string):Fail=>({ok:false,error:e instanceof SaveUnavailable?UNAVAILABLE:what,code:'unavailable'})

export async function createLegendsCareer(club:string,setup?:{size?:number;clubs?:string[]}):Promise<{ok:true;id:string}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 if(typeof club!=='string'||!/^[a-z0-9-]{2,60}$/.test(club))return {ok:false,error:'Choose a club.'}
 const owner=await viewer(true);if(!owner)return {ok:false,error:UNAVAILABLE}
 const ok=setup&&typeof setup==='object'?{...(Number.isInteger(setup.size)?{size:setup.size}:{}),...(Array.isArray(setup.clubs)&&setup.clubs.length<=40&&setup.clubs.every(c=>typeof c==='string'&&/^[a-z0-9-]{2,60}$/.test(c))?{clubs:setup.clubs}:{})}:{}
 try{return await startCareer(owner,club,ok)}catch(e){return fail(e,'The career could not be saved. Try again.')}
}

export async function legendsAction(id:string,raw:unknown):Promise<{ok:true;view:CareerView;replay?:boolean;note?:string}|Fail>{
 const [isOpen,owner]=await Promise.all([open(),viewer(false)]),action=parseAction(raw)
 if(!isOpen)return {ok:false,error:'LEGENDS MANAGER is not open.'}
 if(!owner)return {ok:false,error:'This career is not yours.',code:'forbidden'}
 if(!action)return {ok:false,error:'That move is not understood.',code:'invalid'}
 try{
  // a draft move never touches another club (draft.ts reads only the career's own catalog): no pre-read of the career and no
  // load of every club's catalog — the one fresh read inside the compare-and-swap below checks the owner again anyway
  const local=LOCAL_ACTIONS.has(action.kind)
  const cur=local?null:await readCareer(id);if(!local&&(!cur||cur.career.owner!==owner))return {ok:false,error:'This career is not yours.',code:'forbidden'}
  // 17.11.2026: only the moves that play a match or shut a window read the other clubs' catalogs (career.ts → ctx.catalogs);
  // a sale, a bid, a lineup or a talk no longer loads every club's archive first — on a cold instance that took minutes
  const ctx=cur&&NEEDS_CATALOGS.has(action.kind)?await ctxFor(cur.career):{now:new Date().toISOString(),catalogs:new Map()}
  let note:string|undefined
  const out=await mutateCareer(id,c=>{
   if(c.owner!==owner)return {error:{ok:false,error:'This career is not yours.',code:'forbidden'} satisfies Fail}
   const r=applyAction(c,action,ctx)
   if(!r.ok)return {error:{ok:false,error:r.error,code:r.code,view:careerView(c)} satisfies Fail}
   note=r.note;return {career:r.career,replay:!!r.replay}
  })
  if(!out)return {ok:false,error:'Career not found.',code:'missing'}
  if('error' in out)return out.error as Fail
  if(out.career.pendingArchive?.length)await flushArchives(id).catch(()=>0)
  // THE ALBUM (01.12.2026): a title won here pays an ace of the club — decided on this server, keyed by career and season
  if(cur)for(const h of out.career.history.slice(cur.career.history.length))if(h.champion)await albumAward('manager_title',`${id}:${h.ordinal}`,out.career.clubId)
  return {ok:true,view:await withHighlights(slim(careerView(out.career)),out.career),replay:out.replay,...(note?{note}:{})}
 }catch(e){return fail(e,'The move could not be saved. Try again.')}
}
/** actions that read only the career itself — the draft, its confirm and the board's news (career.ts: no `ctx.catalogs`) */
const LOCAL_ACTIONS=new Set(['draft','draft-confirm','ack'])
/** the moves whose rules read `ctx.catalogs` (career.ts: close-window → aiWindow; a match → prepareSide for the AI sides) */
const NEEDS_CATALOGS=new Set(['close-window','match-start','match-decide','match-finish','play-round'])
/** during the draft nobody can open another club's squad, so the answer to each spin does not carry the league's sixteen squads */
const slim=(v:CareerView):CareerView=>v.phase==='draft'?{...v,clubs:[]}:v

export async function legendsMarket(id:string,f:{pos?:string|null;decade?:number|null;price?:number|null;q?:string|null}):Promise<{ok:true;cards:CardView[];total:number}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const owner=await viewer(false),cur=await readCareer(id)
 if(!cur||!owner||cur.career.owner!==owner)return {ok:false,error:'This career is not yours.'}
 const pos=f.pos&&['GK','DF','MF','FW'].includes(f.pos)?f.pos:null,decade=Number.isSafeInteger(f.decade)?f.decade:null,price=Number.isInteger(f.price)&&f.price!>=1&&f.price!<=5?f.price:null
 return {ok:true,...marketPage(cur.career,{pos,decade,price,q:typeof f.q==='string'?f.q.slice(0,60):null})}
}

/** F04: one finished season in full (results, table, leaders, squad) — or `summary-only` for a season that pre-dates the archive */
export async function legendsSeason(id:string,ordinal:number):Promise<{ok:true;season:import('@/lib/legends/history').SeasonArchive|'summary-only'}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const owner=await viewer(false);if(!owner)return {ok:false,error:'This career is not yours.',code:'forbidden'}
 try{const s=await readSeasonArchive(owner,id,ordinal);return s?{ok:true,season:s}:{ok:false,error:'That season was not found.',code:'missing'}}catch(e){return fail(e,'The season could not be loaded. Try again.')}
}
/** U04: the career's records — every season held in full plus the one in progress; never another owner's */
export async function legendsRecords(id:string):Promise<{ok:true;records:Records}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const owner=await viewer(false),cur=owner?await readCareer(id):null
 if(!cur||cur.career.owner!==owner)return {ok:false,error:'This career is not yours.',code:'forbidden'}
 const c=cur.career
 try{
  const ords=await storedSeasons(id,c.history.map(h=>h.ordinal));for(const a of c.pendingArchive??[])ords.add(a.ordinal)
  const sources:SeasonSource[]=[]
  for(const a of await Promise.all([...ords].map(o=>readSeasonArchive(owner!,id,o))))if(a&&a!=='summary-only')sources.push({ordinal:a.ordinal,fixtures:[...a.fixtures,...(a.playoff?[a.playoff]:[])],names:a.names,champion:a.champion})
  const names:Record<string,string>={};for(const k of c.catalog.cards)names[`${c.clubId}:${k.id}`]=k.name
  sources.push({ordinal:c.season.ordinal,fixtures:[...c.season.fixtures,...(c.season.playoff?[c.season.playoff]:[])],names,champion:null})
  return {ok:true,records:buildRecords(c.clubId,c.history,sources)}
 }catch(e){return fail(e,'The records could not be loaded. Try again.')}
}
/** U05: the covers a FINISHED season offers — built from the saved result only, with the public fields and nothing else */
export async function legendsCovers(id:string,ordinal:number):Promise<{ok:true;covers:CoverData[]}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const owner=await viewer(false),cur=owner?await readCareer(id):null
 if(!cur||cur.career.owner!==owner)return {ok:false,error:'This career is not yours.',code:'forbidden'}
 const c=cur.career,record=c.history.find(h=>h.ordinal===ordinal)
 if(!record)return {ok:false,error:'That season is not finished.',code:'missing'}
 try{
  const pending=c.pendingArchive?.find(a=>a.ordinal===ordinal),read=pending??await readSeasonArchive(owner!,id,ordinal)
  return {ok:true,covers:coversFor({club:c.clubId,clubName:c.clubName,record,archive:read&&read!=='summary-only'?read:null})}
 }catch(e){return fail(e,'The cover could not be prepared. Try again.')}
}
/** which past seasons can be opened in full — a small read, only when the history list is opened */
export async function legendsHistory(id:string):Promise<{ok:true;full:number[]}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const owner=await viewer(false),cur=owner?await readCareer(id):null
 if(!cur||cur.career.owner!==owner)return {ok:false,error:'This career is not yours.',code:'forbidden'}
 const stored=await storedSeasons(id,cur.career.history.map(h=>h.ordinal));for(const a of cur.career.pendingArchive??[])stored.add(a.ordinal)
 return {ok:true,full:[...stored].sort((a,b)=>a-b)}
}

export async function setCareerStatus(id:string,status:'active'|'archived'):Promise<{ok:true}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 if(status!=='active'&&status!=='archived')return {ok:false,error:'Unknown status.'}
 const owner=await viewer(false);if(!owner)return {ok:false,error:'This career is not yours.'}
 try{return await setStatus(owner,id,status)}catch(e){return fail(e,'Could not save. Try again.')}
}

/** F05: after a verified sign-in, the fan asks to bring the saves played on this device under the account. No owner id is accepted from the browser. */
export async function claimGuestCareers():Promise<{ok:true;moved:number;archived:number}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const k=await claimKeys();if(!k)return {ok:false,error:'Sign in first.',code:'forbidden'}
 try{const r=await claimDeviceCareers(k.device,k.account);return r.ok?r:{ok:false,error:r.error}}catch(e){return fail(e,'Could not move your saves. Try again.')}
}

export async function deleteCareer(id:string):Promise<{ok:true}|Fail>{
 if(!await open())return {ok:false,error:'LEGENDS MANAGER is not open.'}
 const owner=await viewer(false);if(!owner)return {ok:false,error:'This career is not yours.'}
 try{return await deleteArchived(owner,id)}catch(e){return fail(e,'Could not delete. Try again.')}
}

/* ───────── friendlies (§1.7.38–40): two careers meet once; neither is written ───────── */
const friendlyOpen=async()=>{const [a,b]=await Promise.all([door('fanLeague'),door('friendlies')]);return a.open&&b.open}
export async function inviteFriendly(careerId:string):Promise<{ok:true;id:string;link:string}|Fail>{
 if(!await friendlyOpen())return {ok:false,error:'Friendlies are not open.'}
 const owner=await viewer(false),cur=await readCareer(careerId,true)
 if(!owner||!cur||cur.career.owner!==owner)return {ok:false,error:'This career is not yours.'}
 const idx=await ownerIndex(owner),now=Date.now()
 const mine=(await Promise.all((idx.friendlies??[]).filter(x=>x.role==='inviter').slice(0,20).map(x=>readFriendly(x.id)))).filter(x=>x&&statusAt(x.friendly,now)==='sent').length
 if(mine>=MAX_OPEN)return {ok:false,error:`You have ${MAX_OPEN} invitations waiting. Cancel one or wait for an answer.`}
 const side=lockSide(cur.career,new Date(now).toISOString());if('error' in side)return {ok:false,error:side.error}
 const id=randomBytes(8).toString('hex'),token=randomBytes(18).toString('base64url')
 try{await insertFriendly(createFriendly(id,token,side,new Date(now)))}catch(e){return fail(e,'The invitation could not be saved. Try again.')}
 return {ok:true,id,link:`/all-football/legends/friendlies/${id}?t=${encodeURIComponent(token)}`}
}
export async function answerFriendly(id:string,token:string,careerId:string|null):Promise<{ok:true;view:FriendlyView}|Fail>{
 if(!await friendlyOpen())return {ok:false,error:'Friendlies are not open.'}
 if(typeof token!=='string'||token.length>64)return {ok:false,error:'This invitation link is not valid.'}
 const owner=await viewer(false),now=new Date()
 try{
  let out
  if(careerId===null)out=await mutateFriendly(id,f=>f.tokenHash===tokenHash(token)?closeFriendly(f,'decline',now):{ok:false,error:'This invitation link is not valid.'})
  else{
   const cur=await readCareer(careerId,true);if(!owner||!cur||cur.career.owner!==owner)return {ok:false,error:'Choose one of your own careers.'}
   const side=lockSide(cur.career,now.toISOString());if('error' in side)return {ok:false,error:side.error}
   out=await mutateFriendly(id,f=>acceptFriendly(f,token,side,now))
  }
  if(!out)return {ok:false,error:'Invitation not found.'}
  if(!out.ok)return {ok:false,error:out.error}
  return {ok:true,view:friendlyView(out.friendly,owner,now.getTime())}
 }catch(e){return fail(e,'The answer could not be saved. Try again.')}
}
export async function cancelFriendly(id:string):Promise<{ok:true}|Fail>{
 if(!await friendlyOpen())return {ok:false,error:'Friendlies are not open.'}
 const owner=await viewer(false);if(!owner)return {ok:false,error:'This invitation is not yours.'}
 try{const out=await mutateFriendly(id,f=>f.inviter.owner===owner?closeFriendly(f,'cancel',new Date()):{ok:false,error:'This invitation is not yours.'});if(!out)return {ok:false,error:'Invitation not found.'};return out.ok?{ok:true}:{ok:false,error:out.error}}
 catch(e){return fail(e,'Could not cancel. Try again.')}
}
export async function myFriendlies(careerId:string):Promise<{ok:true;list:FriendlyView[]}|Fail>{
 if(!await friendlyOpen())return {ok:false,error:'Friendlies are not open.'}
 const owner=await viewer(false);if(!owner)return {ok:true,list:[]}
 const idx=await ownerIndex(owner),now=Date.now()
 const all=(await Promise.all((idx.friendlies??[]).slice(0,30).map(x=>readFriendly(x.id)))).filter((x):x is NonNullable<typeof x>=>!!x).map(x=>x.friendly)
 return {ok:true,list:all.filter(f=>f.inviter.careerId===careerId||f.invitee?.careerId===careerId).map(f=>friendlyView(f,owner,now))}
}
