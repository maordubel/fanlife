import {carry,carryHome,carryTo,companionStart,companionStep,COMPANION,type Carrier,type Companion} from '../companion'
import type {HoodRun} from '../run'
import type {Step} from '../../rush/level'
import {streetObject} from './direction'

// Only approaches where the scene already sends both children to the same activity.
// No inferred friendship, new choice or mission completion.
const together=new Set(['open-wall/pass','open-wall/shoot','f05-after/exact','f05-after/topic','f08-table/sit','f08-table/game',
  // his friend walks to school beside him, and is not a walk back for the last word (29.12.2026)
  'monday-colours/open','monday-colours/under','monday-colours/badges','missing-square/swap','missing-square/play-for-it',
  // he is asked to the yard, and the two of them run there together (30.12.2026: his friend had stayed on the corner)
  'm02-left-foot/thread','m02-left-foot/shoot','m02-left-foot/wall','kickabout/play','kickabout/bring-all','the-wall/kick-first','five-a-side/play','five-a-side/bring-the-yard',
  'm08-dust-pitch/shoot','m08-dust-pitch/fence','m08-dust-pitch/invited','bio-yard/trials','bio-yard/left-foot','train-two-names/the-trial','train-two-names/dads-fence','midweek-game/play','midweek-game/ref-it'])
type Binding={step:Step;x:number;z:number}
export type Company={run:HoodRun;plan:string;actor:Carrier;trail:Companion;bindings:Binding[]}
export function leaveCompany(c:Company|null){
  if(!c) return
  carryHome(c.actor)
  for(const {step,x,z} of c.bindings){step.x=x;step.z=z}
}
export function walkTogether(c:Company|null,run:HoodRun,plan:string|null,dt:number):Company|null{
  const {level,sim}=run,hood=level.hood!
  if(c && (c.run!==run || c.plan!==plan || run.job!=='active')){
    leaveCompany(c); c=null
  }
  if(!plan||run.job!=='active'||!together.has(plan)) return null
  if(!c){
    const j=hood.jobs[0],actor=carry('mate',hood.people,level.standers)
    if(!j||!actor||j.id!==plan.split('/')[0])return null
    const bindings=level.steps.slice(j.from,j.from+j.steps).filter(s=>s.kind==='talk'&&s.key==='story.o.talk.mate')
      .map(step=>({step,x:step.x,z:step.z}))
    if(!bindings.length) return null
    c={run,plan,actor,trail:companionStart(actor.home),bindings}
  }
  const gap=Math.hypot(c.trail.x-sim.x,c.trail.z-sim.z)
  if(gap>24){
    // On resume or arrival after transport, approach from behind, off the player's feet.
    const point=streetObject(level,sim.x-2*Math.sin(sim.heading),sim.z-2*Math.cos(sim.heading))
    if(point&&Math.hypot(point.x-sim.x,point.z-sim.z)>1) c.trail=companionStart(point)
  }
  // Existing trail solver. A friend keeps up even while the player is sprinting.
  c.trail.vWalk=Math.max(c.trail.vWalk,Math.min(11,sim.speed*1.14),4)
  c.trail=companionStep(c.trail,dt,sim,'dad')
  const {x,z}=c.trail
  carryTo(c.actor,x,z)
  for(const {step} of c.bindings){step.x=x;step.z=z}
  return c
}

/** a step off his shoulder, across the way he faces (along the barrier, or along the step he stands on) */
export const besideOf=(sim:{x:number;z:number;heading:number},/** 1 or -1: which shoulder. In the stand it is -1, where the match's own films have them, so a film and the game are one picture */side:1|-1=1)=>({x:sim.x+Math.cos(sim.heading)*COMPANION.side*side,z:sim.z-Math.sin(sim.heading)*COMPANION.side*side})

/**
 * The one beside him on a held night (story/title-night.ts → besideNow): the hood's own person is taken to his shoulder
 * where they meet him, follows him there on the existing trail solver, and goes home when nobody is beside him any more
 * (the whistle, a fresh run, a load). No second figure is made, and the talk's lens finds them a step away, not down the street.
 */
export type Beside={run:HoodRun;who:string;actor:Carrier;trail:Companion}
const markBeside=(run:HoodRun,who:string,on:boolean)=>{ const p=run.level.hood?.people.find(q=>q.id===who); if(p) p.beside=on||undefined }
export function stayBeside(c:Beside|null,run:HoodRun,who:string|null,dt:number,side:1|-1=1):Beside|null{
  if(c && (c.run!==run || c.who!==who)){ leaveBeside(c); c=null }
  if(!who) return null
  const {level,sim}=run
  if(!c){
    const actor=carry(who,level.hood?.people??[],level.standers)
    if(!actor) return null
    const at=besideOf(sim,side)
    c={run,who,actor,trail:{...companionStart(at),heading:sim.heading}}
    // at his shoulder they are company, not a conversation: the press stays his (the cards, the chant, the camera)
    markBeside(run,who,true)
  }
  c.trail.vWalk=Math.max(c.trail.vWalk,Math.min(11,sim.speed*1.14),4)
  if(dt>0) c.trail=companionStep(c.trail,dt,sim,'dad')
  carryTo(c.actor,c.trail.x,c.trail.z)
  return c
}
/** nobody beside him any more (a fresh run, a load, a quit): the person goes home */
export function leaveBeside(c:Beside|null){ if(c){ carryHome(c.actor); markBeside(c.run,c.who,false) } }

/** nobody is spoken to from inside his apron: nearer than this to whoever speaks, he takes the half step back (the street's
 *  open ground only, straight back first and then to one side). Null when he stands well, or has nowhere to go (30.12.2026) */
export const ARM = 0.95
export function halfStepBack(him: {x: number; z: number}, who: {x: number; z: number} | null | undefined, ok: (x: number, z: number) => boolean, most: number): {x: number; z: number} | null {
  if (!who) return null
  const dx = him.x - who.x, dz = him.z - who.z, d = Math.hypot(dx, dz); if (d >= ARM - 0.01) return null
  const a0 = d > 0.02 ? Math.atan2(dx, dz) : 0
  for (const a of [0, 0.6, -0.6, 1.2, -1.2]) {
    const to = {x: who.x + Math.sin(a0 + a) * ARM, z: who.z + Math.cos(a0 + a) * ARM}; if (!ok(to.x, to.z)) continue
    const go = Math.hypot(to.x - him.x, to.z - him.z), k = Math.min(1, most / go)
    return {x: him.x + (to.x - him.x) * k, z: him.z + (to.z - him.z) * k}
  }
  return null
}
