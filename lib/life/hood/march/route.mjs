// No presentation settings or club identifiers belong in the simulation.
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const goal=5760
function createRun(seed=0){
 const alt=seed%2
 const crew=[660,2150,3740].map((x,i)=>({x,y:(i+alt)%2?610:490,joined:false,i}))
 const objects=[[0,1020,551],[2,1630,603],[3,1930,490],[1,2580,558],[2,3060,525],[0,3410,615],[3,4100,608],[1,4560,555],[2,4980,639]]
 .map(([type,x,y])=>({type,x,y,w:[345,380,206,142][type],d:[50,55,27,42][type]}))
 const cops=[[1340,572,165],[2340,598,135],[2900,548,111],[3910,515,120],[4620,601,170],[5270,535,140]].map(([x,y,r],i)=>({x,y,base:x,r,dir:-1,step:0,phase:(i%2?0:Math.PI)+seed*.85,speed:.61+.07*(i%3)}))
 return {rescueUsed:false,grace:0,path:[],x:196,y:582,dir:1,t:0,step:0,moving:false,running:false,stamina:1,exhausted:false,heat:0,lit:0,cool:0,signals:0,crew,cops,objects,mode:'ready',seed,checkpoint:0,fails:0,hidden:false,toast:'',until:0}
}
function tell(s,text){s.toast=text;s.until=s.t+2}
function ignite(s){
 if(s.mode!=='play'||s.cool>0)return
 s.lit=4;s.cool=9;s.signals++;tell(s,'Flare up · You’re easier to spot')
}
const count=s=>s.crew.filter(c=>c.joined).length
const blocking=(o,x,y)=>Math.abs(x-o.x)<o.w*.46+12&&y>o.y-o.d-6&&y<o.y+7
function sight(s,o){
 const x=(s.x-o.x)*o.dir, y=Math.abs(s.y-o.y)
 if(s.hidden)return false
 return (Math.abs(x)<40&&y<27)||(x>0&&x<(s.lit?460:318)&&y<16+x*.21)
}
function retry(s){
 const x=[196,1870,3610,5060][s.checkpoint]
 Object.assign(s,{path:[],grace:1.75,x,y:558,heat:0,lit:0,cool:0,stamina:1,mode:'play',dir:1,moving:false,exhausted:false})
 tell(s,'Back on the route')
}
function tick(s,dt,dx,dy,fast){
 if(s.mode!=='play')return
 s.t+=dt;s.grace=Math.max(0,s.grace-dt);s.cool=Math.max(0,s.cool-dt);s.lit=Math.max(0,s.lit-dt)
 if(s.stamina>.33)s.exhausted=false
 const len=Math.max(1,Math.hypot(dx,dy)),x=s.x,y=s.y
 s.running=fast&&!s.exhausted&&!!(dx||dy)
 const v=dt*(s.running?324:162)
 const nx=clamp(x+v*dx/len,52,6100),ny=clamp(y+v*.65*dy/len,475,651)
 if(!s.objects.some(o=>blocking(o,nx,y)))s.x=nx
 if(!s.objects.some(o=>blocking(o,s.x,ny)))s.y=ny
 const dist=Math.hypot(s.x-x,s.y-y)
 if(!s.path.length||Math.hypot(s.x-s.path[0].x,s.y-s.path[0].y)>6){
  s.path.unshift({x:s.x,y:s.y,d:s.dir})
  if(s.path.length>42)s.path.pop()
 }
 s.step+=dist/148;s.moving=dist>.01
 if(Math.abs(dx)>.12)s.dir=Math.sign(dx)
 s.stamina=clamp(s.stamina+(s.running&&s.moving?-.32:.18)*dt,0,1)
 if(!s.stamina)s.exhausted=true
 s.hidden=!s.lit&&!s.running&&s.objects.some(o=>o.type!==2&&Math.abs(o.x-s.x)<o.w*.42&&s.y<=o.y-o.d-5)
 let danger=false
 for(const o of s.cops){
  const before=o.x
  o.x=o.base+o.r*Math.sin(s.t*o.speed+o.phase)
  o.dir=Math.cos(s.t*o.speed+o.phase)>0?1:-1
  o.step+=Math.abs(o.x-before)/132
  o.sees=!s.grace&&sight(s,o)
  if(o.sees)danger=true
 }
 s.heat=clamp(s.heat+dt*(danger?(s.lit?1.12:s.running?.94:.67):-.62),0,1)
 if(s.heat>=1&&count(s)===3&&!s.rescueUsed){
  s.rescueUsed=true;s.heat=0;s.grace=3;s.lit=0
  tell(s,'The crew covered you · Move now!')
 }
 if(s.heat>=1){s.fails++;s.mode='caught';return}
 for(const c of s.crew){
  const gap=Math.hypot(c.x-s.x,(c.y-s.y)*1.25)
  if(!c.joined&&(gap<82||s.lit&&gap<490)){
   c.joined=true;c.at=s.t;tell(s,count(s)===3?'Full crew · One rescue ready':['The drummer','The flag bearer','The back row'][c.i]+' joined you')
  }
 }
 const checkpoint=s.checkpoint
 if(count(s)>=1&&s.x>1870)s.checkpoint=Math.max(1,s.checkpoint)
 if(count(s)>=2&&s.x>3610)s.checkpoint=Math.max(2,s.checkpoint)
 if(count(s)>=2&&s.x>5060)s.checkpoint=3
 if(s.checkpoint!==checkpoint&&s.t>=s.until)tell(s,'Checkpoint reached')
 if(Math.abs(s.x-goal)<140&&s.y<526&&count(s)>=2&&s.lit>0)s.mode='won'
}
function follower(s,index){
 let remaining=91+index*68,from=s
 for(const to of s.path){
  const gap=Math.hypot(to.x-from.x,to.y-from.y)
  if(gap>0&&gap>=remaining){
    const t=remaining/gap
    return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,d:to.d}
  }
  remaining-=gap;from=to
 }
 return {x:from.x-remaining,y:from.y,d:from.d||s.dir}
}
export {createRun,ignite,retry,tick,count,clamp,goal,follower}
