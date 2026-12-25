import {NextResponse} from 'next/server'
import {adminOrCron} from '@/lib/master/admin'
import {sameOrigin} from '@/lib/master/request'
import {LIBRARY,thumb} from '@/lib/shop/library'
import {FULL_SET} from '@/lib/shop/printful/plan'
import {finishMockups,healPhotos,importFromStore,inspireFrom,makeFrom,makeSet,remock,retryFailed,upgradeArt} from '@/lib/shop/printful/make'
import {PF_FILE} from '@/lib/shop/printful/types'
import {SUBJECT_IDS} from '@/lib/shop/subjects'
import {pfClient,pfToken,readPf,savePfToken,updatePf} from '@/lib/shop/printful/store'
import {forgetPublicShop,readShop} from '@/lib/shop/store'
export const dynamic='force-dynamic'
export const maxDuration=300
const json=(d:unknown,s=200)=>NextResponse.json(d,{status:s,headers:{'Cache-Control':'no-store'}})
async function state(){
 const [doc,t,shop]=await Promise.all([readPf(),pfToken(),readShop()]),fav=new Set(shop.settings.promoters?.featured??[])
 const pics=LIBRARY.filter(p=>!p.review).map(p=>({id:p.id,name:p.name,subject:p.subject,thumb:thumb(p.id,300),fav:fav.has(`l-${p.id.slice(-10)}`)})).sort((a,b)=>Number(b.fav)-Number(a.fav))
 return {doc,connected:!!t,set:FULL_SET.map(({key,label})=>({key,label})),pics}
}
export async function GET(r:Request){const who=adminOrCron(r);if(!who||who.role==='cron')return json({error:'Sign in to the control room first.',login:'/master/login'},401);return json(await state())}
/** The Printful desk's actions, and the hourly finish of mock-ups (Bearer CRON_SECRET). */
export async function POST(r:Request){
 const who=adminOrCron(r);if(!who)return json({error:'Sign in to the control room first.',login:'/master/login'},401)
 const cron=who.role==='cron';if(!cron){try{sameOrigin(r)}catch{return json({error:'Cross-site request refused.'},403)}}
 const b=await r.json().catch(()=>({})) as Record<string,unknown>,action=cron?'finish':String(b.action??'')
 try{
  switch(action){
   case 'finish':{const first=await finishMockups().catch(()=>0),healed=await healPhotos(8).catch(()=>0),up=await upgradeArt(cron?1:2).catch(e=>({done:0,failed:[String((e as Error)?.message||e).slice(0,200)],stuck:[] as string[]})),got=await importFromStore().catch(()=>[]),again=await retryFailed(cron?4:2).catch(()=>({tried:0,made:0})),asked=await remock(cron?8:4).catch(()=>0),n=first+await finishMockups().catch(()=>0);if(n||got.length||again.made)forgetPublicShop();return json({finished:n,imported:got.length,retried:again,asked,healed,upgraded:up,...(cron?{}:await state())})}
   // collect the mock-ups Printful has finished, nothing else (a short call: the desk's refresh and a stuck queue)
   case 'collect':{const n=await finishMockups();forgetPublicShop();return json({finished:n,...await state()})}
   case 'upgrade':{const up=await upgradeArt(2,true);await finishMockups().catch(()=>0);forgetPublicShop();return json({upgraded:up,...await state()})}
   case 'retry':{const ids=(Array.isArray(b.ids)?b.ids:[]).filter((k):k is string=>typeof k==='string').slice(0,8);const out=await retryFailed(8,ids.length?ids:undefined);await finishMockups().catch(()=>0);forgetPublicShop();return json({...out,...await state()})}
   case 'inspire':{const keys=(Array.isArray(b.keys)?b.keys:[]).filter((k):k is string=>typeof k==='string').slice(0,12);if(!keys.length)return json({error:'Tick at least one product.'},400)
    const made=await inspireFrom(String(b.id??''),keys);await finishMockups().catch(()=>0);forgetPublicShop();return json({made:made.length,failed:made.filter(p=>p.status==='error').map(p=>`${p.title}: ${p.error}`),...await state()})}
   case 'token':{const t=String(b.token??'').trim();if(!/^[A-Za-z0-9]{20,100}$/.test(t))return json({error:'That does not look like a Printful token.'},400)
    await savePfToken(t);await updatePf(d=>{d.settings.storeId=null});await pfClient();return json(await state())}
   case 'settings':{await updatePf(d=>{const s=d.settings;if(typeof b.on==='boolean')s.on=b.on;if(typeof b.autoConfirm==='boolean')s.autoConfirm=b.autoConfirm
     const m=Number(b.markup);if(Number.isFinite(m)&&m>=20&&m<=150)s.markup=Math.round(m)});forgetPublicShop();return json(await state())}
   case 'make':{const pic=String(b.pic??''),keys=(Array.isArray(b.keys)?b.keys:[]).filter((k):k is string=>typeof k==='string').slice(0,12)
    if(!pic||!keys.length)return json({error:'Choose a picture and at least one product.'},400)
    const made=await makeSet(pic,keys);await finishMockups().catch(()=>0);forgetPublicShop();return json({made:made.length,failed:made.filter(p=>p.status==='error').map(p=>`${p.title}: ${p.error}`),...await state()})}
   case 'design':{// a design made elsewhere (a picture address): kept in Printful's file library, then a set made from it, under its club
    // or a picture uploaded from the desk (the design studio, 8.12.2026): kept first at Printify's public image store, as the design drop does
    const data=String(b.data??'').replace(/^data:image\/(png|jpe?g|webp);base64,/,''),name=String(b.name??'').trim().slice(0,60),subject=SUBJECT_IDS.includes(String(b.subject))?String(b.subject):'fanlife'
    if(data&&(!/^[A-Za-z0-9+/=]{1000,}$/.test(data.slice(0,4000))||data.length>30e6))return json({error:'That file is not a picture.'},400)
    // every design is kept at Printify's public image store first (an address the print-file route reads, that never expires —
    // a Scenario or Flow address does): uploaded from the desk, or fetched there from the address given
    const file=`${name.replace(/[^A-Za-z0-9-]+/g,'-')||'design'}.jpg`,given=String(b.url??''),printifyApi=await (await import('@/lib/shop/build')).client()
    if(!data&&!/^https:\/\//.test(given))return json({error:'A picture address, a name and at least one product.'},400)
    const url=data?(await printifyApi.upload(file,data)).preview_url:PF_FILE.test(given)?given:(await printifyApi.uploadUrl(file,given)).preview_url
    const keys=(Array.isArray(b.keys)?b.keys:[]).filter((k):k is string=>typeof k==='string').slice(0,12)
    if(!/^https:\/\//.test(url)||!name||!keys.length)return json({error:'A picture address, a name and at least one product.'},400)
    const api=await pfClient();let f=await api.addFile(url,`${name.replace(/[^A-Za-z0-9-]+/g,'-')}.png`)
    for(let i=0;i<20&&f.status!=='ok';i++){await new Promise(r=>setTimeout(r,3000));f=await api.file(f.id)}
    if(f.status!=='ok'||!f.url)return json({error:`Printful could not keep the picture (${f.status}).`},502)
    const made=await makeFrom({file:{url,name}},name,keys,subject);await finishMockups().catch(()=>0);forgetPublicShop()
    return json({made:made.length,failed:made.filter(p=>p.status==='error').map(p=>`${p.title}: ${p.error}`),file:f.url,...await state()})}
   case 'dropKey':{// a two-hour key for the design drop (app/api/shop/drop): Flow's page hands pictures to the shop with it
    const {randomBytes}=await import('node:crypto'),{fileArea}=await import('@/lib/master/files'),key=randomBytes(24).toString('hex')
    await fileArea('shop-secret').update<{key?:string;until?:string}>('drop.json',{},()=>({key,until:new Date(Date.now()+2*36e5).toISOString()}));return json({key})}
   case 'visible':{await updatePf(d=>{const p=d.products.find(x=>x.id===b.id);if(p)p.visible=!!b.on});forgetPublicShop();return json(await state())}
   case 'remove':{const d0=await readPf(),p=d0.products.find(x=>x.id===b.id);if(!p)return json({error:'No such product.'},404)
    if(p.syncId){const api=await pfClient();await api.removeProduct(p.syncId).catch(()=>null)}
    await updatePf(d=>{d.products=d.products.filter(x=>x.id!==b.id)});forgetPublicShop();return json(await state())}
   default:return json({error:'Unknown action.'},400)
  }
 }catch(e){return json({error:String((e as Error)?.message||e).slice(0,400)},500)}
}
