import {describe,expect,it} from 'vitest'
import {boardsOf,deckReport,minRecognisable,normFace,orderPool,SEARCH_BUDGET,typeCap,type Cand,type MemSize} from '@/lib/clubs/memory-solver'
import {MEMORY_PAIR_TYPES} from '@/lib/game/memory-quality'

/** The walk as it was written first: every board reads the whole rest of the pool. Slow, and the measure of the fast one. */
function plain(ordered:readonly Cand[],size:number,cap:number,minRec:number){
 const used=new Map<string,number>(),seen=new Set<string>(),picked:Cand[]=[],n=ordered.length;let nodes=0,budgetHit=false
 const go=(at:number,recog:number):boolean=>{
  if(picked.length===size)return recog>=minRec
  if(budgetHit||n-at<size-picked.length)return false
  const ahead=ordered.slice(at),room=MEMORY_PAIR_TYPES.reduce((r,t)=>r+Math.min(cap-(used.get(t)??0),ahead.filter(c=>c.type===t).length),0)
  if(picked.length+room<size||recog+ahead.filter(c=>c.value>=2).length<minRec)return false
  for(let i=at;i<n;i+=1){
   nodes+=1;if(nodes>SEARCH_BUDGET){budgetHit=true;return false}
   const c=ordered[i]!,a=normFace(c.a),b=normFace(c.b)
   if(seen.has(a)||seen.has(b)||(used.get(c.type)??0)>=cap)continue
   seen.add(a);seen.add(b);used.set(c.type,(used.get(c.type)??0)+1);picked.push(c)
   if(go(i+1,recog+(c.value>=2?1:0)))return true
   picked.pop();used.set(c.type,used.get(c.type)!-1);seen.delete(a);seen.delete(b)
   if(budgetHit)return false
  }
  return false
 }
 return go(0,0)?[...picked]:null
}
function plainLap(pool:readonly Cand[],size:MemSize,seed:number){
 let rest=orderPool(pool,seed,size);const out:unknown[]=[]
 while(rest.length>=size){
  let deck=plain(rest,size,typeCap(size),minRecognisable(size)),narrow=false
  if(!deck){deck=plain(rest,size,size,minRecognisable(size));narrow=true}
  if(!deck)break
  const r=deckReport(deck,size);out.push([deck.map(c=>c.pair),narrow||r.narrow,r.label]);const taken=new Set(deck);rest=rest.filter(c=>!taken.has(c))
 }
 return out
}
let r=1;const rnd=(k:number)=>{r=(r*48271)%2147483647;return r%k}
const some=(n:number,faces:number,types:number)=>Array.from({length:n},(_,i)=>({pair:`p${i}`,a:`a${rnd(faces)}`,b:`b${rnd(faces)}`,type:MEMORY_PAIR_TYPES[rnd(types)]!,value:1+rnd(3),theme:'d1990',year:1990}) as unknown as Cand)

describe('the wall of a big club costs little (rule vercel-free-tier)',()=>{
 it('deals the very boards the plain walk dealt, in easy pools and in pools that hardly fit',()=>{
  for(let k=0;k<60;k+=1){
   const pool=some(4+rnd(50),6+rnd(30),1+rnd(MEMORY_PAIR_TYPES.length))
   for(const size of [6,4,2] as const)expect(boardsOf(pool,size,k).boards.map(b=>[b.pairs.map(c=>c.pair),b.narrow,b.label])).toEqual(plainLap(pool,size,k))
  }
 })
 it('does not read the whole pool again for every board: four times the pairs is far from sixteen times the work',()=>{
  const time=(n:number)=>{const pool=some(n,n*4,MEMORY_PAIR_TYPES.length);boardsOf(pool,6,2);const best=[1,2,3].map(s=>{const t=performance.now();boardsOf(pool,6,s);return performance.now()-t});return Math.min(...best)}
  expect(time(8000)).toBeLessThan(Math.max(400,time(2000)*12))
 })
})
