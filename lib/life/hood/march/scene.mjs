import {count,createRun,tick,goal,clamp,ignite,retry,follower} from './route.mjs'
import {markup} from './layout.mjs'

// A single, locally scoped surface. No document-level input or shared ticker.
export function mountMarch(host,options){
const {clubs,still=false,embedded=true,cue=()=>{},line,said,dir}=options
const say=(key,vars)=>line('hood.crew.'+key,vars)
const images={},sources=options.sources||Object.fromEntries(['cast','walk','props','neutral','gate'].map(key=>[key,'/life/march/'+key+'.webp']))
const events=new AbortController()
const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal})
let ready=false,disposed=false,raf=0,awarded=false
const root=host.shadowRoot||host.attachShadow({mode:'open'})
root.innerHTML=markup(say,dir)
const $=id=>root.getElementById(id),cv=$('world'),g=cv.getContext('2d',{alpha:false})
let s=createRun(),skin,art={},W=1280,H=720,scale=1,oy=0,cam=0,clock=0
function resize(){
 const innerWidth=host.clientWidth,innerHeight=host.clientHeight
 if(!innerWidth||!innerHeight)return
 const d=Math.min(1.7,devicePixelRatio,1600/Math.max(innerWidth,innerHeight))
 cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d)
 scale=Math.min(cv.width/640,cv.height/720)
 W=cv.width/scale;H=cv.height/scale
 oy=(H-720)*.53
}
const observer=new ResizeObserver(resize);observer.observe(host);resize()
function tinted(img,hex,cast){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0)
 const y=cast?480:0,data=ctx.getImageData(0,y,c.width,c.height-y),a=data.data
 const rgb=hex.match(/../g).map(x=>parseInt(x,16)),max=Math.max(...rgb,1)
 for(let i=0;i<a.length;i+=4){
  const r=a[i],b=a[i+2],h=a[i+1]
  if(!a[i+3]||r-h<14||r-b<12||h-b>(r-h)*.24)continue
  const mix=clamp((r-h-14)/27,0,1),base=Math.min(h,b)
  for(let j=0;j<3;j++)a[i+j]+=mix*(base+(r-base)*rgb[j]/Math.max(145,max)-a[i+j])
 }
 ctx.putImageData(data,0,y);return c
}
function change(i){
 if(embedded&&skin)return
 skin=clubs[i];const t=skin.primary
 host.style.setProperty('--team',t)
 host.style.setProperty('--ink',skin.secondary)
 art.walk=tinted(images.walk,t.slice(1),false);art.cast=tinted(images.cast,t.slice(1),true)
}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function glow(x,y,r,col,sy=1){
 g.save();g.translate(x,y);g.scale(1,sy)
 const gradient=g.createRadialGradient(0,0,0,0,0,r)
 gradient.addColorStop(0,col);gradient.addColorStop(1,'transparent')
 g.fillStyle=gradient;g.fillRect(-r,-r,r*2,r*2);g.restore()
}
function oval(x,y,w,h,c){
 g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=c;g.fill()
}
function text(str,x,y,size,color='#ffefcf',max=440){
 g.font='900 '+size+'px Arial';g.fillStyle=color;g.textAlign='center';g.fillText(str,x,y,max)
}
function flag(x,y,w,h,str){
 rect(x-w/2-2,y-2,w+4,h+4,'#16141ccc')
 rect(x-w/2,y,w,h,skin.primary)
 for(const line of [4,h-7])rect(x-w/2,y+line,w,3,skin.secondary)
 text(str,x,y+h*.66,h*.46,skin.secondary,w-16)
 for(let i=0;i<w;i+=3)rect(x-w/2+i,y,3,h,'rgba(8,10,20,'+(.10+.09*Math.sin(i/9))+')')
}
function scenery(){
 for(let n=-2;n<=6;n++){
  const x=n*1280;if(x>cam+W||x+1280<cam)continue
  g.save();g.translate(x,0)
  const flip=n%2&&n<4
  if(flip){g.translate(1280,0);g.scale(-1,1)}
  g.drawImage(n>=4?images.gate:images.neutral,0,0,1281,720)
  if(flip){g.translate(1280,0);g.scale(-1,1)}
  if(n<4){
   const f=flip?1074:206
   if(n>=0)flag(f,254,283,45,[skin.name.toUpperCase(),say('march.flag.1'),say('march.flag.2',{short:skin.short}),say('march.flag.3')][Math.max(0,n)]||skin.short)
   if(n>=0)flag(flip?377:903,67,186,79,skin.short)
   if(n===2||n===3)rect(0,0,1280,720,n===2?'#152b4c42':'#49210d24')
  }else flag(640,216,392,67,skin.gate)
  g.restore()
 }
 for(let x=0;x<=5120;x+=1280){
  if(x<cam-60||x>cam+W+60)continue
  rect(x-10,0,20,488,'#141821');rect(x-9,0,3,488,'#555455');rect(x-14,413,28,76,'#202027')
  glow(x,202,105,'#ffb34e8c');rect(x-18,197,36,9,'#ffdda0')
 }
}
function sprite(img,sx,sy,sw,sh,x,y,h,dir=1,alpha=1){
 const w=h*sw/sh
 g.save();g.translate(x,y);g.scale(dir,1);g.globalAlpha=alpha
 oval(0,-2,w*.46,7,'#04071360')
 g.drawImage(img,sx,sy,sw,sh,-w/2,-h,w,h)
 g.restore()
}
function renderProp(o){
 const t=o.type,box=[[16,132,738,317],[772,45,755,411],[15,582,753,398],[864,527,608,470]][t]
 sprite(images.props,...box,o.x,o.y,o.w*box[3]/box[2],1,Math.abs(s.x-o.x)<o.w*.51&&s.y<o.y?.48:1)
 if(t===1){const a=!still&&Math.sin(clock*7)>.1;glow(o.x+25,o.y-193,65,a?'#299affed':'#638fff5d');glow(o.x+26,o.y+5,95,a?'#229aff99':'#468af62c',.4)}
}
function marker(x,y,str,col){
 g.save();g.shadowBlur=6;g.shadowColor='#080a14';rect(x-48,y-20,96,26,'#09111de8');text(str,x,y,15,col,89);text('▼',x,y+21,15,col);g.restore()
}
function player(){
 const h=159+(s.y-475)*.19,ix=s.moving?Math.floor(s.step*8)%8:3
 oval(s.x,s.y,43,9,'#ffda91af');oval(s.x,s.y,39,7,'#171219')
 if(s.lit){
   const j=s.moving?Math.floor(s.step*4)%2:1
   sprite(art.cast,384*j,478,384,540,s.x,s.y,h*1.23,s.dir)
   const x=s.x+s.dir*(j?0:19),y=s.y-h*1.21
   g.save();g.globalCompositeOperation='lighter'
   glow(s.x,s.y,175,skin.primary+'bb',.32)
   for(let i=0;i<(still?0:18);i++){
    const u=(clock*1.2+i/32)%1
    g.globalAlpha=(1-u)*.3
    glow(x-u*97+Math.sin(i*54)*u*24,y-u*156,15+u*50,skin.primary)
   }
   g.globalAlpha=1;glow(x,y,115+(still?0:Math.sin(clock*14)*6),skin.primary);glow(x,y,33,'#ffad49');oval(x,y,6,9,'#fff6bd')
   for(let i=0;i<(still?0:18);i++){const u=(clock*1.65+i/23)%1;rect(x+Math.sin(i*56)*u*42,y-u*89+u*u*62,2,2,'#ffdda5')}
   g.restore()
 }else sprite(art.walk,384*(ix%4),ix<4?0:512,384,480,s.x,s.y,h,s.dir)
 if(s.grace>0)oval(s.x,s.y,39,7,'#6bd4b0a8')
 if(!s.lit)text('▼',s.x,s.y-h-12,16,'#ffeabc')
}
function police(o){
 const i=Math.floor(o.step*4)%4
 sprite(art.cast,i*384,0,384,470,o.x,o.y,171,o.dir)
 if(o.sees)marker(o.x,o.y-195,say('march.spotted'),'#ff937e')
}
function cone(o){
 const r=s.lit?460:318,w=16+r*.21
 g.save();g.translate(o.x,o.y);g.scale(o.dir,1)
 const l=g.createLinearGradient(0,0,r,0)
 l.addColorStop(0,o.sees?'#ff3e37a0':'#64caff70');l.addColorStop(1,o.sees?'#ff453d40':'#b0eaff16')
 g.fillStyle=l;g.beginPath();g.moveTo(0,-16);g.lineTo(r,-w);g.lineTo(r,w);g.lineTo(0,16);g.closePath();g.fill()
 g.strokeStyle=o.sees?'#ff8065':'#abe5ff88';g.lineWidth=1.5;g.stroke();g.restore()
}
function render(){
 g.setTransform(scale,0,0,scale,0,0)
 rect(0,0,W,H,'#0c121c')
 cam=clamp(s.x-W*(s.mode==='ready'?.58:.34),-1280,goal-W*.54)
 g.translate(-cam,oy);scenery()
 if(oy>0){
   const vign=g.createLinearGradient(0,0,0,142);vign.addColorStop(0,'#0c121c');vign.addColorStop(1,'transparent')
   g.fillStyle=vign;g.fillRect(cam,0,W,142)
 }
 const queue=[]
 for(const o of s.cops)if(Math.abs(o.x-cam-W/2)<W/2+500){
  cone(o);queue.push([o.y,()=>police(o)])
 }
 for(const o of s.objects)if(Math.abs(o.x-cam-W/2)<W/2+240)queue.push([o.y,()=>renderProp(o)])
 for(const c of s.crew){
  if(!c.joined&&c.x>=cam-100&&c.x<cam+W+100)queue.push([c.y,()=>{
   sprite(art.cast,c.i===0?768:1152,510,384,510,c.x,c.y,171)
   marker(c.x,c.y-198,say('march.join'),'#ffdc88')
  }])
 }
 for(let i=0;i<count(s);i++){
  const point=follower(s,i),x=point.x,y=point.y-10-(i%2)*9
  const j=s.moving?(Math.floor(s.step*8)+i+2)%8:2
  queue.push([y,()=>sprite(art.walk,j%4*384,j<4?0:512,384,480,x,y,142+i*6,point.d,.89)])
 }
 if(cam+W>goal-620)for(let i=0;i<14;i++){
   const x=goal+(i%2?1:-1)*(176+(i%7)*51)
   queue.push([480,()=>sprite(art.cast,i%4?1152:768,510,384,510,x,474-(still?0:Math.abs(Math.sin(clock*3+i))*8),126+(i*17)%24,i%2?-1:1)])
 }
 queue.push([s.y,player]);queue.sort((a,b)=>a[0]-b[0]);for(const [,draw] of queue)draw()
 if(s.heat>0){g.globalAlpha=s.heat;glow(cam,s.y,360,'#ff352385');glow(cam+W,s.y,360,'#ff352385');g.globalAlpha=1}
 if(s.mode==='ready'){const grad=g.createLinearGradient(cam,0,cam+W*.74,0);grad.addColorStop(0,'#060915ec');grad.addColorStop(1,'transparent');g.fillStyle=grad;g.fillRect(cam,0,W,720)}
 if(s.mode==='won')glow(goal,410,295,skin.primary+'75');
 if(['caught','pause','won'].includes(s.mode))rect(cam,0,W,720,'#070d1d84')
}
let keys={},joy=[0,0],touchRun=false,ac,lastStep=0
function tone(f,d=.12,vol=.09,type='sine',end=f){
 if(!ac)return
 const osc=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime
 osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+d)
 v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.connect(v).connect(ac.destination);osc.start();osc.stop(t+d)
}
function hiss(){
 if(!ac)return
 const b=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),samples=b.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const a=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain()
 a.buffer=b;f.type='bandpass';f.frequency.value=1850;v.gain.value=.18;v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+4)
 a.connect(f).connect(v).connect(ac.destination);a.start()
}
function sound(){
 if(embedded)return
 if(!ac&&window.AudioContext)ac=new AudioContext()
 if(ac)ac.resume()
}
function resetInput(){keys={};joy=[0,0];touchRun=false;$('move').firstElementChild.style.transform='';$('sprint').classList.remove('down')}
function menu(){
 $('back').hidden=!embedded||s.mode!=='won'
 const mode=s.mode,play=mode==='play'
 $('start').hidden=play;$('controls').hidden=!play;$('pause').hidden=!play;$('mission').hidden=!play
 $('again').hidden=mode==='ready'||mode==='won'
 if(play)return
 resetInput();$('warning').textContent=''
 if(mode==='ready')return
 const [title,copy,button]=mode==='caught'?[say('march.caught'),say('march.caught.copy'),say('march.caught.go')]:mode==='won'?[say('march.won'),say('march.won.copy',{mates:count(s),flares:s.signals,stops:s.fails,secs:Math.ceil(s.t)}),say('march.won.go')]:[say('march.paused'),say('march.paused.copy'),say('resume')]
 $('title').textContent=title;$('copy').textContent=copy;$('go').textContent=button;$('act').textContent=skin.name
}
function start(restart=false){
 if(!ready)return
 sound();if(restart||s.mode==='won')s=createRun(s.seed+1)
 if(s.mode==='caught')retry(s)
 s.mode='play';menu();host.focus({preventScroll:true});cue('open');tone(170,.35,.15,'sine',53);$('clubs').blur()
}
function pause(){if(s.mode==='pause')start();else if(s.mode==='play'){s.mode='pause';menu()}}
function light(){if(s.mode==='play'&&!s.cool){ignite(s);cue('swell');hiss();tone(96,.3,.2,'sine',40)}}
$('go').onclick=()=>start();$('again').onclick=()=>start(true);$('pause').onclick=pause;$('flare').onclick=light
$('leave').hidden=!embedded
$('leave').onclick=$('back').onclick=()=>options.close()
$('clubs').hidden=embedded
$('go').textContent=say('march.loading');$('clubs').disabled=true
const touch=matchMedia('(pointer:coarse)').matches
if(touch){$('hold').textContent=say('march.hold');$('fireKey').textContent=say('march.tap')}
for(const [i,c] of clubs.entries())$('clubs').add(new Option(c.name,i))
$('clubs').onchange=e=>{if(!ready)return;change(+e.target.value);e.target.blur();host.focus({preventScroll:true});if(s.mode!=='play')menu()}
listen(host,'keydown',e=>{
 if(root.activeElement===$('clubs'))return
 const k=e.key.toLowerCase();if(k.startsWith('arrow')||k===' ')e.preventDefault()
 if(!e.repeat&&['p','escape'].includes(k)){e.preventDefault();pause()}
 if(!e.repeat&&k==='f')light()
 if(!e.repeat&&k==='enter'&&s.mode!=='play'&&root.activeElement?.tagName!=='BUTTON')start()
 keys[k]=true
})
listen(host,'keyup',e=>keys[e.key.toLowerCase()]=false)
listen(window,'blur',()=>{if(s.mode==='play')pause()})
listen(document,'visibilitychange',()=>{if(document.hidden&&s.mode==='play')pause()})
const stick=$('move')
function move(e){
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const factor=Math.max(r.width*.29,Math.hypot(x,y))
 joy=Math.hypot(x,y)<4?[0,0]:[x/factor,y/factor]
 stick.firstElementChild.style.transform='translate('+joy[0]*r.width*.27+'px,'+joy[1]*r.width*.27+'px)'
}
stick.onpointerdown=e=>{host.focus({preventScroll:true});stick.setPointerCapture(e.pointerId);move(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)}
stick.onlostpointercapture=()=>{joy=[0,0];stick.firstElementChild.style.transform=''}
$('sprint').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);touchRun=true;e.currentTarget.classList.add('down')}
$('sprint').onlostpointercapture=()=>{touchRun=false;$('sprint').classList.remove('down')}
let prev=0,lastHUD=0,lastDraw=0
function frame(now){
 if(disposed)return
 const dt=Math.min(.09,(now-prev)/1000);prev=now;clock+=dt
 if(s.mode==='play'){
 const k=(...l)=>Number(l.some(x=>keys[x])),before=count(s)
 const dx=joy[0]+k('d','arrowright')-k('a','arrowleft'),dy=joy[1]+k('s','arrowdown')-k('w','arrowup')
 const n=Math.ceil(dt/.015),wasRescued=s.rescueUsed,prevHeat=s.heat
 for(let i=0;i<n;i++)tick(s,dt/n,dx,dy,touchRun||keys.shift)
 if(!wasRescued&&s.rescueUsed)cue('swell')
 if(prevHeat===0&&s.heat>0)cue('tick')
 if(s.moving&&clock-lastStep>(s.running?.21:.42)){lastStep=clock;tone(115,.105,.06,'triangle',43)}
 if(before<count(s)){cue('clap');tone(330,.22);tone(494,.38)}
 if(s.mode!=='play'){
   if(s.mode==='won'&&!awarded){awarded=true;options.win()}
   cue(s.mode==='won'?'roar':'miss')
   tone(s.mode==='won'?390:250,.75,.13,'triangle',s.mode==='won'?780:55);menu()}
 if(now-lastHUD>48){
 lastHUD=now
 const mates=count(s),nearest=s.crew.filter(c=>!c.joined).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0]
 const target=mates<2?nearest.x:goal
 const atGate=Math.abs(goal-s.x)<140
 const enter=touch?say('march.enter.tap'):say('march.enter.key')
 const closeMate=nearest&&Math.abs(nearest.x-s.x)<490
 $('meter').textContent=say('march.meter',{n:mates,m:Math.round(Math.abs(target-s.x)/72),way:target<s.x?'←':'→'})
 $('objective').textContent=mates<2?(closeMate?say('march.closer'):say('march.find')):atGate?(s.y>=526?say('march.up'):s.cool>0?say('march.recharge'):enter):say('march.reach',{gate:skin.gate})
 $('progress').style.width=100*clamp(s.x/goal,0,1)+'%'
 $('energy').firstElementChild.style.width=s.stamina*100+'%'
 $('flare').lastElementChild.textContent=s.lit?say('march.flare.lit',{n:Math.ceil(s.lit)}):s.cool?say('march.flare.wait',{n:Math.ceil(s.cool)}):say('march.flare')
 $('risk').hidden=!s.heat;$('risk').firstElementChild.style.width=(100*s.heat)+'%'
 $('warning').textContent=s.mode!=='play'?'':s.heat>.01?say('march.exposure',{n:Math.round(s.heat*100)}):s.hidden?say('march.cover'):s.t<s.until?said(s.toast):s.exhausted?say('march.breath'):s.t<5?(touch?say('march.start.tap'):say('march.start.key')):s.t<9?say('march.beams'):mates===2&&nearest&&closeMate?say('march.optional'):mates===3&&!s.rescueUsed?say('march.full'):''
 }
 }
 if(now-lastDraw>=(s.mode==='play'?16:90)){render();lastDraw=now}
 raf=requestAnimationFrame(frame)
}
Promise.all(Object.entries(sources).map(async([name,url])=>{
 const image=new Image();image.src=url;await image.decode();images[name]=image
})).then(()=>{
 if(disposed)return
 change(0);menu();ready=true;$('clubs').disabled=false
 $('go').disabled=false;$('go').textContent=say('march.go')
 if(embedded){delete images.walk;delete images.cast}
 raf=requestAnimationFrame(frame)
}).catch(()=>{
 if(disposed)return
 $('copy').textContent=say('march.failed')
 $('go').hidden=true
})
return ()=>{
 disposed=true;cancelAnimationFrame(raf);observer.disconnect()
 events.abort();if(ac)void ac.close()
 root.replaceChildren()
}
}
