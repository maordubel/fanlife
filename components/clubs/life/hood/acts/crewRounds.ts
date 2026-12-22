import missions from './matchdayMissions.json'
import {clamp,fabric,blocks,pack,type Point} from './crewGame'

export const reels={
 march:['The March','The back row can’t hear us.','The back row is singing first.'],
 convoy:['Motorcycle Parade','The lead bike has lost the pack.','One last horn. The gates are in sight.'],
 wall:['Street Tags','A bare wall. What will they remember?','The stencil goes to the banner crew.'],
 paint:['Paint the End','One empty sheet before the gates open.','Take this cloth to the rail.'],
 cup:['Supporters’ Cup','Two ties. One club. Who takes the last kick?','A cup to share with the whole end.'],
 trade:['The Last Double','Six doubles. Three holes in the album.','The badge finally has a home.'],
 print:['Off the Press','Doors open soon. Three hundred copies short.','The first bundle goes to the corner.'],
 kiosk:['Kiosk Rush','The bus is here. Who brought the drinks?','Two cold drinks for the road.'],
 alley:['Through the Alleys','Keep those scarves dry and together.','Every scarf made it through.'],
 stall:['The Folding Table','Six supporters. One last rush.','Packed before the whistle.'],
 bus:['Last Bus','The doors are closing.','Someone saved you a seat.'],
 drum:['Lead the Stand','They’re slipping out of time.','Listen. Even the far end is answering.'],
 ties:['Raise the Banner','One loose corner and they’ll never read it.','Look up. That’s your work.'],
 ball:['Back in Play','The winger wants it back. Now.','Straight into waiting hands.'],
 quiz:['Row Four','A wager in the stand. Who remembers?','The archive settles it.'],
 bags:['Paper Snow','The lower rows have nothing to throw.','A bag for every row.'],
 care:['Shelter Shift','Max still flinches when the crowd sings.','A wag at the gate. He remembers you.']
} as const
export type Id=keyof typeof reels
export function fixtures(plan:string,act:string,adult:boolean,quiz:boolean){
 const [id='',way]=plan.split('/')
 const list:Id[]=[]
 if([missions.theSameStep,missions.md01Turnstile,missions.theRoad].includes(id)||id===missions.firstAway&&way===missions.theCrew||id===missions.htaFourDays&&way==='crowd'){
   list.push('march')
   if(adult)list.push('convoy')
 }
 if(id===missions.theWall&&way==='listen')list.push('wall')
 if(act==='banner-crew'||act==='tifo-mosaic'||id===missions.theBanner)list.push('paint','ties')
 if(id!==missions.missingSquare&&(act==='street-football'||act==='penalty-wall'||id===missions.kickabout))list.push('cup')
 if(act==='sticker-triangle'||id===missions.missingSquare)list.push('trade')
 if(act==='print-room'||act==='leaflet-ledger'||act==='fanzine-deadline')list.push('print')
 if(id===missions.firstAway&&way==='pack-the-bag')list.push('kiosk')
 if([missions.theirBanner,missions.nightThing,missions.md01Turnstile].includes(id))list.push('alley')
 if(id===missions.htaCupStall&&way!=='tv-with-dad'||id===missions.theBucket)list.push('stall')
 if(id===missions.firstAway&&way===missions.theCrew||id===missions.md18WayOut&&way==='friends'||id===missions.bioAway&&way==='manifest')list.push('bus')
 if(['terrace-echo','encore-beat','drum-tempo'].includes(act)&&id!==missions.firstNoise)list.push('drum')
 if([missions.md06Run,missions.md03Warmup,missions.md14ThreeRows].includes(id))list.push('ball')
 if(quiz&&id!==missions.firstNoise)list.push('quiz')
 if(way==='confetti'||act==='tifo-mosaic')list.push('bags')
 if(id===missions.theBucket||way==='two-volunteers')list.push('care')
 return list
}
export type Question={prompt:string;options:readonly string[];right:number;explain:string}
export const art=(id:Id)=>id==='wall'||id==='paint'
export const timed=(id:Id)=>['march','convoy','drum','print','alley','ties','ball','bags','care'].includes(id)
export function round(id:Id,seed:number,level:number,mask:number,print?:string,q?:Question,boost=false){
 const duration=(id==='quiz'?25:art(id)?60:id==='cup'?90:32)*[1.6,1,.75][level]!
 return {id,seed,level,stencil:fabric(mask,print),bits:Array<boolean>(800).fill(false),q,duration,time:0,n:0,combo:0,
 score:0,against:0,stage:0,lane:1,energy:6-level+(boost?1:0),cash:id==='trade'?6:50,stock:[3,3,3],offer:1,
 heat:0,balls:0,ink:true,last:-1,until:0,feedback:'',done:'',lock:0,shot:-1,dive:-1,flight:-2,save:false,defending:false,cursor:-1,
 period:[1.65,1.25,1][level]!,revision:0,hit:0,spill:0}
}
export type Round=ReturnType<typeof round>
export const wave=(s:Round)=>.5-.5*Math.cos(s.time*Math.PI*2/s.period)
export const order=(s:Round)=>(s.seed+[0,2,1,1,0,2][s.n%6]!)%3
export const target=(s:Round)=>s.id==='ball'?[.28,.72,.48][s.n%3]!:s.id==='alley'?.23:s.id==='ties'?.64:s.id==='print'?.5:.84
export const margin=(s:Round)=>[.215,.15,.105][s.level]!
export const onBeat=(s:Round)=>Math.abs(wave(s)-target(s))<=margin(s)
export const coverage=(s:Round)=>Math.round(100*Math.max(0,s.hit-s.spill*.5)/Math.max(1,s.stencil.filter(Boolean).length))
export function dab(s:Round,p:Point){
 if(!art(s.id)||s.done)return
 const r=s.stencil.filter(Boolean).length<40?0:s.id==='paint'?2:1
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   const a=Math.floor(p.x*40)+x,b=Math.floor(p.y*20)+y
   if(a<0||b<0||a>=40||b>=20||x*x+y*y>r*r)continue
   const i=b*40+a
   if(s.bits[i]===s.ink)continue
   s.bits[i]=s.ink
   if(s.stencil[i])s.hit+=s.ink?1:-1
   else s.spill+=s.ink?1:-1
   s.revision++
 }
}
export const drawing=(s:Round)=>({mask:blocks(s.bits),print:pack(s.bits)})
const lanes=['Left','Centre','Right'],goods=['Scarf','Shirt','Stickers'],needs=['Seeds','Soda','Soda','Programme']
const calls=[0,0,1,2,0,1,0,2],drums=['Centre','Rim','Lift']
export const drumCall=(s:Round)=>calls[s.n%8]!
export function view(s:Round):[string,readonly string[]]{
 const i=order(s),side=lanes[i]!
 switch(s.id){
 case 'march':return ['Answer '+side+' on the beat · '+s.n+'/6',lanes]
 case 'convoy':return [lanes[s.lane]+' → '+side+' • honk on beat · '+s.n+'/5',['Left','Honk','Right']]
 case 'drum':return [drums[calls[s.n%8]!]+' on the pulse · '+s.n+'/8',drums]
 case 'cup':return [(s.stage?'Final vs Old Guard':'Semi vs Juniors')+' · '+s.score+'–'+s.against+' · '+(s.balls%2?'Dive':'Shoot')+' away from '+side,lanes]
 case 'wall':case 'paint':return [(s.id==='wall'?'Trace the tag':'Roll over the stencil')+' · '+coverage(s)+'% / 65%', [s.ink?'Eraser':'Paint','Clear','Finish']]
 case 'trade':return [['Badge','Keeper','Foil'][i]+' costs '+[2,1,3][i]+' · offer '+s.offer+' of '+s.cash,['Add','Counter','Deal']]
 case 'kiosk':return ['Buy '+needs[s.n]+' · '+s.cash+' coins left',['Seeds 10','Soda 8','Programme 12']]
 case 'stall':return [s.n===6?'Inspector at the corner! Fold now.':goods[i]+' please · '+s.score+' coins',s.n===6?['Fold table']:goods.map((g,j)=>g+' ×'+s.stock[j])]
 case 'print':return ['Cut in zone · '+s.n*50+'/300 · heat '+s.heat+'%',[s.heat>=90?'Clear jam':'Cut 50','Cool down']]
 case 'alley':return ['Dash in zone · scarves '+s.energy+' · '+s.n+'/4',['Dash']]
 case 'bus':return ['Barrier '+side+' · dodge or jump · '+s.n+'/6',['Left','Jump','Right']]
 case 'ties':return [['Top left','Top right','Centre','Bottom left','Bottom right'][s.n]+' · tie in zone · '+s.n+'/5',['Fasten']]
 case 'ball':return ['Throw '+side+' in zone · '+s.n+'/3',lanes]
 case 'quiz':return [s.q?.prompt??'',s.q?.options??[]]
 case 'bags':return [['Slice across the dotted line','Sweep the pieces into the bag','Swipe across the gold seal'][s.stage]+' · '+s.n+'/5',['Cut','Fill','Tie']]
 case 'care':return [(s.n===0?'Bring Max the water bowl':s.n===1?'Slide the food to Max':'Stroke his forehead slowly')+' · '+s.n+'/4',['Water','Feed','Brush']]
 }
}
export function tick(s:Round,dt:number){
 if(s.done)return
 s.time+=dt
 if(s.id!=='care'&&s.time>=s.duration)s.done='Time up'
}
export function play(s:Round,b:number){
 if(s.done||s.time<s.lock||b<0||!Number.isInteger(b)||b>=view(s)[1].length)return
 const i=order(s),ok=onBeat(s)
 function note(msg:string,good:boolean){
   s.feedback=msg;s.until=s.time+1;s.combo=good?s.combo+1:0
   return good
 }
 function advance(limit:number,msg:string){
   s.n++
   if(s.n>=limit)s.done='Won'
   return note(msg,true)
 }
 function miss(msg:string){
   if(--s.energy<=0)s.done='Try again'
   return note(msg,false)
 }
 switch(s.id){
 case 'march':case 'convoy':case 'drum':{
   if(s.id==='convoy'&&b!==1){s.lane=clamp(s.lane+b-1,0,2);return}
   const beat=Math.floor(s.time/s.period)
   if(s.last===beat)return
   s.last=beat
   const right=s.id==='drum'?b===calls[s.n]:s.id==='convoy'?s.lane===i:b===i
   return right&&ok?advance(s.id==='drum'?8:s.id==='march'?6:5,'Together!'):note(right?'Wait for the next beat':'Watch the cue',false)
 }
 case 'cup':{
   const defending=s.balls%2===1
   s.defending=defending
   s.shot=defending?(i+1+(s.seed+s.balls)%2)%3:b
   s.dive=defending?b:i
   s.flight=s.time;s.lock=s.time+1.05
   s.save=s.shot===s.dive
   if(!s.save){if(defending)s.against++;else s.score++}
   s.balls++;s.seed=(s.seed*17+13)%997
   if(s.balls>=6&&s.balls%2===0&&s.score!==s.against){
     if(s.score<s.against)s.done='Knocked out'
     else if(s.stage)s.done='Won'
     else {s.stage++;s.balls=s.score=s.against=0;return note('Through to the final!',true)}
   }
   return note(s.save?'Saved!':'Goal!',defending===s.save)
 }
 case 'wall':case 'paint':
   if(b===0){s.ink=!s.ink;return}
   if(b===1){s.bits.fill(false);s.hit=s.spill=0;s.revision++;s.ink=true;return}
   if(coverage(s)<65||!blocks(s.bits))return note('Fill the guide and erase spills',false)
   return advance(1,'Ready for the stand')
 case 'trade':
   if(b!==2){s.offer=clamp(s.offer+(b===0?1:-1),1,4);return}
   if(s.offer<[2,1,3][i]!)return note('One more?',false)
   s.cash-=s.offer;s.offer=1
   if(s.cash<0||s.cash===0&&s.n<2){s.done='Out of doubles';return false}
   return advance(3,'Deal!')
 case 'kiosk':
   s.cash-=[10,8,12][b]!
   if(s.cash<0){s.done='Over budget';return false}
   return ['Seeds','Soda','Programme'][b]===needs[s.n]?advance(4,'In the bag'):note('Check the list',false)
 case 'stall':
   if(s.n===6)return advance(7,'Packed')
   if(b!==i)return miss('Wrong item')
   s.stock[b]=s.stock[b]!-1;s.score+=[30,45,5][b]!
   return advance(7,'Sold')
 case 'print':
   if(b===1||s.heat>=90){s.heat=0;s.lock=s.time+.65;return note('Ready',true)}
   s.heat+=30;s.lock=s.time+.45
   return ok?advance(6,'Clean cut'):note('Crooked sheet',false)
 case 'alley':s.lock=s.time+.8;return ok?advance(4,'Clear!'):miss('Crowd crossing')
 case 'bus':
   s.lock=s.time+.38
   return (i===1?b===1:b===2-i)?advance(6,'Keep going'):miss('Jump centre barriers, dodge the others')
 case 'ties':s.lock=s.time+.5;return ok?advance(5,'Secure'):miss(wave(s)<target(s)?'Too loose':'Too tight')
 case 'ball':
   s.flight=s.time;s.lock=s.time+.9;s.shot=b;s.dive=i;s.save=ok&&i===b
   return s.save?advance(3,'Caught!'):note('Aim for the runner in the zone',false)
 case 'quiz':s.done=b===s.q?.right?'Won':'Try again';return note(s.q?.explain??'',s.done==='Won')
 case 'bags':
   if(b!==s.stage)return note('Watch the cutting line',false)
   s.stage=(s.stage+1)%3
   return s.stage?note(b?'Full':'Cut',true):advance(5,'Packed')
 case 'care':
   s.lock=s.time+.6
   return b===Math.min(s.n,2)?advance(4,'Good boy!'):note('Give him a moment',false)
 }
}
