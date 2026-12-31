/**
 * The café's table (LIFE): a hub game opened inside the game, in a frame. There it is one of LIFE's own sounds: LIFE's one mute
 * silences it, at any moment, and it is never louder than the game around it (owner, 31.12.2026: "silence everything, no noise
 * at all", "no volume too strong, nothing that startles"). On the hub's own pages nothing changes.
 */
const SEATED='life-cafe-',/** the hub's levels, heard from inside LIFE */LEVEL=.4,/** the short, sharp ones: a whistle, a ball, a post (measured: the same share leaves them over LIFE's ceiling for a cue) */SHARP=.18
export const seated=()=>typeof window!=='undefined'&&window.parent!==window&&window.name.startsWith(SEATED)
/** LIFE says it on its own page, so it holds however far he walks inside the frame */
export const seatHushed=()=>{try{return seated()&&window.parent.document.documentElement.dataset.lifeSound==='off'}catch{return false}}
let ctx:AudioContext|null=null
/** the hand on one recording's volume. An iPhone ignores `volume` on a recording, so at the table it goes through a gain */
export function hand(a:HTMLAudioElement):(v:number)=>void{
 if(!seated())return v=>{a.volume=v}
 const level=/whistle|ball-kick|clang/.test(a.src)?SHARP:LEVEL
 try{ctx??=new AudioContext();if(ctx.state!=='running')void ctx.resume().catch(()=>undefined)
  const g=ctx.createGain();g.gain.value=0;ctx.createMediaElementSource(a).connect(g).connect(ctx.destination)
  return v=>{g.gain.value=v*level}
 }catch{return v=>{a.volume=v*level}}
}
