'use client'
import {useMemo,useRef,useState} from 'react'
import {AlbumApp,type AlbumActions,type Drawn} from '@/components/album/AlbumApp'
import type {LifeShelf} from '@/lib/album/life'
import type {AceRow,CatalogRow,CopyRow,Hall,Me,Pressed,Standing,Variant,WingInfo} from '@/lib/album/view'

/** an in-memory album that answers like the database: 2 distinct stickers a day, pity on the 5th, picks, 5-for-1 */
export function AlbumHarness({view,wings,catalog,eras,kits,pressed,aces,factsOf,lives,today='2026-11-18'}:{factsOf:AlbumActions['facts'];lives:LifeShelf[];today?:string;view:string;wings:WingInfo[];catalog:CatalogRow[];eras:Record<string,string>;kits:Record<string,string>;pressed:Record<string,Pressed>;aces:AceRow[]}){
 const wing=wings.find(w=>w.id==='panathinaikos')?.id??wings[0]!.id
 const st=useRef({book:view==='new'||view==='out'?null as Me['book']:{wing,cover:{name:'Nikos'},picks:1,weekDays:3,claimedToday:view==='envelope'?false:false,envelopes:9,since:'2026-11-01T10:00:00Z'},
  copies:new Map<string,CopyRow>(),seq:0,bag:[] as string[],mine:[] as string[],recent:[] as {gave:string;got:string;at:string}[]})
 useMemo(()=>{st.current.bag=catalog.filter(r=>r[1]!==wing).slice(5,6).map(r=>r[0]);if(!st.current.book)return;const ids=catalog.filter(r=>r[1]===wing).map(r=>r[0]);ids.slice(0,14).forEach((id,i)=>st.current.copies.set(id,[id,i%4===0?3:1,i<10,i===2?'gold':i===5?'silver':'base']));ids.slice(20,23).forEach(id=>st.current.copies.set(id,[id,2,false,'base']))},[catalog,wing])
 const me=():Me=>({ok:true,today,book:st.current.book,copies:[...st.current.copies.values()],waiting:[]})
 const ok=<T,>(data:T)=>Promise.resolve({ok:true as const,data})
 const draw=():Drawn=>{const b=st.current.book!,pool=catalog.filter(r=>r[1]===b.wing).map(r=>r[0]),out:string[]=[]
  const miss=pool.filter(id=>!st.current.copies.has(id))
  while(out.length<2){const id=(out.length===0&&miss.length?miss:pool)[(st.current.seq++*7919+13)%(out.length===0&&miss.length?miss.length:pool.length)]!;if(!out.includes(id))out.push(id)}
  const fresh=out.map(id=>!st.current.copies.has(id)),variants:Variant[]=out.map((_,i)=>i===1?'silver':'base')
  out.forEach((id,i)=>{const c=st.current.copies.get(id);st.current.copies.set(id,c?[id,c[1]+1,c[2],c[3]]:[id,1,false,variants[i]!])})
  b.claimedToday=true;b.weekDays=Math.min(5,b.weekDays+1);return {envelope:'00000000-0000-4000-8000-00000000000'+(st.current.seq%10),stickers:out,variants,fresh}}
 const actions:AlbumActions={
  start:(w)=>{st.current.book={wing:w,cover:{},picks:0,weekDays:1,claimedToday:true,envelopes:3,since:'2026-11-18T10:00:00Z'};catalog.filter(r=>r[1]===w).slice(0,6).forEach(r=>st.current.copies.set(r[0],[r[0],1,false,'base']));return ok(me())},
  wing:(w)=>{st.current.book!.wing=w;return ok({wing:w})},daily:()=>ok(draw()),opened:()=>ok({}),
  stick:(id)=>{const c=st.current.copies.get(id);if(!c)return Promise.resolve({ok:false as const,error:'You do not hold it.'});st.current.copies.set(id,[id,c[1],true,c[3]]);return ok({})},
  pick:(id)=>{const b=st.current.book!;if(b.picks<1)return Promise.resolve({ok:false as const,error:'No pick.'});b.picks--;st.current.copies.set(id,[id,1,false,'base']);return ok({})},
  trade:(give,want)=>{for(const g of give){const c=st.current.copies.get(g)!;st.current.copies.set(g,[g,c[1]-1,c[2],c[3]])}st.current.copies.set(want,[want,1,false,'base']);return ok({})},
  refresh:()=>ok(me()),signIn:()=>{},
  facts:(id)=>factsOf(id),
  cross:(id,on)=>{const c=st.current.copies.get(id);if(!c||!c[2])return Promise.resolve({ok:false as const,error:'Stick him in first.'});st.current.copies.set(id,[c[0],c[1],c[2],c[3],on]);return ok({})},
  // the swap bag in memory: one sample spare waits from another collector; the first drop pulls it, the next one waits
  bag:()=>ok({inBag:st.current.bag.length,waiting:st.current.mine.map((x,k)=>({id:'00000000-0000-4000-8000-0000000000c'+k,sticker:x,at:'2026-11-18T10:00:00Z'})),recent:st.current.recent}),
  bagDrop:(give)=>{const c=st.current.copies.get(give);if(!c||c[1]<2)return Promise.resolve({ok:false as const,error:'Only a spare goes in the bag.'});st.current.copies.set(give,[c[0],c[1]-1,c[2],c[3],c[4]])
   const other=st.current.bag.shift();if(!other){st.current.mine.push(give);return ok({waiting:true})}
   const o=st.current.copies.get(other);st.current.copies.set(other,o?[o[0],o[1]+1,o[2],o[3],o[4]]:[other,1,false,'base']);st.current.recent.unshift({gave:give,got:other,at:'2026-11-18T10:05:00Z'});return ok({got:other,from:'Collector #'+'40675'})},
  bagTakeBack:()=>{const x=st.current.mine.pop();if(x){const c=st.current.copies.get(x)!;st.current.copies.set(x,[c[0],c[1]+1,c[2],c[3],c[4]])}return ok({})},
  redeem:(c)=>c==='WRONG'?Promise.resolve({ok:false as const,error:'That code is not valid (or not any more).'}):ok({packets:1})}
 const [initial]=useState(()=>{const initial=view==='out'?null:me()
 // ?view=ace — a reward envelope from a Legends Manager title, with an ace of the club as its last card (01.12.2026)
 if(view==='ace'&&initial?.book){const a=aces.find(x=>x.club===wing)!,two=catalog.filter(r=>r[1]===wing).slice(30,32).map(r=>r[0]);st.current.copies.set(a.id,[a.id,1,true,'gold'])
  initial.copies=[...st.current.copies.values()];initial.waiting=[{id:'00000000-0000-4000-8000-0000000000ac',kind:'reward',why:'manager_title',stickers:[...two,a.id],variants:['base','base','gold'],fresh:[true,true,true]}]}
 if(view==='envelope'&&initial?.book)initial.waiting=[{id:'00000000-0000-4000-8000-000000000001',kind:'daily',...(()=>{const d=draw();return {stickers:d.stickers,variants:d.variants,fresh:d.fresh}})()}]
 return initial})
 // a sample race and record, labelled as fixtures by this harness (no live database here)
 const standing:Standing={stuck:10,thisWeek:7,bestWeek:9,collectors:41,ahead:72,firsts:[{club:wing,page:1,place:3}],race:[{club:'celtic',stuck:118},{club:wing,stuck:96},{club:'hapoel-tel-aviv',stuck:88},{club:'olympiacos',stuck:51},{club:'aek-athens',stuck:12}],awards:[{reason:'manager_title',at:'2026-11-30T10:00:00Z'}]}
 const hall:Hall={aces:Object.fromEntries(aces.map((a,i)=>[a.id,i%5===0?0:(i*7)%31])),firsts:[]}
 return <AlbumApp wings={wings} catalog={catalog} eras={eras} kits={kits} pressed={pressed} aces={aces} standing={view==='out'||view==='new'?null:standing} hall={hall} me={initial} signedIn={view!=='out'} profiles actions={actions} lives={view==='book'?lives:[]} lifeHrefs={{'hapoel-tel-aviv':'/clubs/hapoel-tel-aviv/life?launch=1',panathinaikos:'/clubs/panathinaikos/life?launch=1'}} signed={view==='book'?catalog.filter(r=>r[1]===wing).slice(3,4).map(r=>r[0]):[]}/>
}
