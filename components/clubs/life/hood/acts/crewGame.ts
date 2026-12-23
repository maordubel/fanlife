import routes from './crewMissions.json'
/** Extra beats belong to a way, never to the generic room that happens to host it. */
export function extraBeat(mission: string, way: string, act: string) {
  if (act==='tile-flick'||mission===routes.sticker&&way==='play-for-it')return 'flick'
  if (way === 'confetti') return 'cut'
  if (mission === routes.raid || act === 'raid-slip') return 'raid'
  if (mission === routes.sticker && way === 'swap' || act === 'sticker-triangle') return 'swap'
  if (act === 'tifo-mosaic' || act === 'banner-crew' || routes.design.includes(mission)) return 'design'
  if (act === 'fanzine-deadline' || act === 'touchline-mic' || way === 'the-fanzine') return 'press'
  if (act === 'terrace-echo' || act === 'drum-tempo' || act === 'encore-beat') return 'beat'
  if (act === 'street-football' || act === 'first-touch' || act === 'penalty-wall') return 'pass'
  if (act === 'keepsake-give' || act === 'drawer-pull') return 'memory'
  return null
}
export type Beat = 'archive' | NonNullable<ReturnType<typeof extraBeat>>
export const motif = 0x6ff6
export const valid = (mask: unknown): mask is number => typeof mask === 'number' && Number.isInteger(mask) && mask > 0 && mask < 65535
export const lit = (mask: number, i: number) => Boolean(mask & (1 << i))
/** Preserve difficulty, including which squares were wrong. Never touch the demo. */
export function fitPlan(state: {plan:boolean[]; now:boolean[]}, mask:number) {
  if (!valid(mask)) return
  state.plan.forEach((v,i) => {
    if (v !== lit(mask,i)) { state.plan[i] = !v; state.now[i] = !state.now[i] }
  })
}
export const album = [7,11,4,7,9,5,10,2,4,3,10,8,6,1,9,12]
export const proof = ['WITNESS','RUMOUR','QUOTE','GUESS','WITNESS','QUOTE']
export const keeps = ['♫','✉','★','⚽','✉','⚽','♫','★']
export const doubles = (mask:number) => album.every((v,i)=>lit(mask,i)===(album.indexOf(v)!==i))
export type Point={x:number;y:number}
export const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n))
export const cells=40*20
export function fabric(mask:number,code?:unknown){
  if(typeof code==='string' && /^[a-f0-9]{200}$/.test(code))
    return Array.from({length:cells},(_,i)=>lit(parseInt(code[i>>2]!,16),i%4))
  return Array.from({length:cells},(_,i)=>lit(mask,Math.floor(i/200)*4+Math.floor(i%40/10)))
}
export function pack(bits:boolean[]){
  let code=''
  for(let i=0;i<cells;i+=4)code+=bits.slice(i,i+4).reduce((m,v,j)=>v?m|1<<j:m,0).toString(16)
  return code
}
/** Project the painting onto the existing puzzle. Keep fine lines even on mostly blank cloth. */
export function blocks(bits:boolean[]){
  const sums=Array<number>(16).fill(0)
  bits.forEach((v,i)=>{if(v){const j=Math.floor(i/200)*4+Math.floor(i%40/10);sums[j]=sums[j]!+1}})
  const mid=(Math.max(...sums)+Math.min(...sums))/2
  return sums.reduce((m,n,i)=>n>mid?m|1<<i:m,0)
}
export function stroke(from:Point,to:Point,hit:(x:number,y:number)=>void){
  const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/4))
  for(let i=0;i<=n;i++)hit(from.x+(to.x-from.x)*i/n,from.y+(to.y-from.y)*i/n)
}
export const pull=(left:number,right:number,side:number,distance:number)=>{
  const d=clamp(distance/270,0,.42)
  return [clamp(left+(side?0:d),0,right+.35),clamp(right+(side?d:0),0,left+.35)].map(x=>clamp(x)) as [number,number]
}

/** A sliding card loses speed to friction. Overshooting the wall voids the throw. */
export function slide(power:number,aim:number){
  const reach=1.27*clamp(power)**2*Math.cos(aim)
  return {reach,cm:reach>=1?null:Math.round((1-reach)*220)}
}
export function rally(rows:number[],i:number,accuracy:number){
  return rows.map((n,j)=>clamp(n+(i===j?(accuracy>.45?14+Math.round(accuracy*14):-10):-2),0,100))
}
/** the piece he sprayed at the corner (`spray.ts decalOf`: 8 rows of 12), kept as the stencil of the next banner */
export function stencilOf(decal:string):Record<string,number|string>{
  const rows=decal.split('/')
  const bits=Array.from({length:cells},(_,i)=>(rows[Math.floor(Math.floor(i/40)*8/20)]?.[Math.floor(i%40*12/40)]??'0')!=='0')
  const mask=blocks(bits)
  return valid(mask)?{'crew:wall':mask,'crew:design':mask,'crew:print':pack(bits)}:{}
}
