import * as T from 'three'
import {HALL, type HallPlan} from '../../hood/places/hall'
import {hallMood, type HallFrame, type HallShot} from '../../hood/places/hallStory'
import {banner, cloth, printFloor, type HallKit} from './hallPrint'

type V = [number, number, number]
type Resource = {dispose(): void}
type Shape = 'box' | 'head' | 'pipe' | 'bell' | 'rim'
const pi = Math.PI
const Y = new T.Vector3(0,1,0)

/** Local coordinates in metres, origin at the centre circle, facing the long bank. */
export function hallCamera(cam: T.PerspectiveCamera, plan: HallPlan, shot: HallShot, turn = 0, tilt = 0) {
  const portrait = cam.aspect < 0.88
  const shots: Record<HallShot, [V,V,number]> = {
    bank: [[-12.6,4.4,11.08],[2.5,2.4,-1.7],58],
    baseline: [[-14.68,1.52,5.75],[-4.8,2.3,-1.7],63],
    door: [[-1,1.33,12.47],[-1,1.88,-1],63],
    chairs: [[-5.7,1.48,5.64],[-10,1.42,8.52],62],
    desk: [[4.13,1.87,7.23],[5.24,.98,8.43],66],
    shirts: [[5.68,2.38,6.83],[5.15,1.04,8.4],64],
    memory: [[12.8,1.24,6.84],[-6.3,2.68,-3.45],61],
  }
  const [a,b,fov] = shots[shot]
  const at = (p: V) => new T.Vector3(plan.door.x+1+p[0],HALL.y+p[1],(plan.court.z0+plan.court.z1)/2+p[2])
  cam.position.copy(at(a)); cam.lookAt(at(b))
  cam.rotateY(turn - (portrait && shot==='bank'?.085:0)); cam.rotateX(tilt)
  cam.fov = portrait ? fov+21 : fov; cam.near = 0.05; cam.updateProjectionMatrix()
}

/** One draw per solid shape. Baked vertex lighting also works in rooms outside the street shadow map. */
export function buildHall(plan: HallPlan, kit: HallKit, frame: HallFrame, original: boolean, lite: boolean) {
  const group = new T.Group(), owned = new Set<Resource>()
  const keep = <A extends Resource>(r:A) => { owned.add(r); return r }
  const {era,packed,memory} = hallMood(frame,original)
  const {ink,paper} = kit, metal = '#292a31', bone = '#ebe5d7'
  const mix = (colour: string, f: number) => new T.Color(colour).multiplyScalar(f)
  const steel = mix(ink,.29), bright = mix(ink,.64)
  const cx = plan.door.x+1, cz = (plan.court.z0+plan.court.z1)/2
  group.position.set(cx,HALL.y,cz)
  let seed = 120780
  const rnd = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed / 4294967296 }
  type Pieces = Partial<Record<Shape, [T.Matrix4,T.Color][]>>
  const groups: Pieces[] = [{},{},{},{}]
  let parts = groups[0]!
  const vec = (v: V) => new T.Vector3(...v)
  const add = (shape: Shape, pos: V, size: V, col: T.ColorRepresentation, rot = new T.Quaternion()) => {
    const batch = parts[shape] ??= []
    batch.push([new T.Matrix4().compose(vec(pos),rot,vec(size)), new T.Color(col)])
  }
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,col:T.ColorRepresentation,rx=0,ry=0,rz=0) =>
    add('box',[x,y,z],[w,h,d],col,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)))
  const rod = (a: V, b: V, d: number, col: T.ColorRepresentation, flat=false) => {
    const delta=vec(b).sub(vec(a))
    add(flat?'box':'pipe',vec(a).lerp(vec(b),.5).toArray(),[d,delta.length(),d],col,new T.Quaternion().setFromUnitVectors(Y,delta.normalize()))
  }
  const texture = (canvas: HTMLCanvasElement) => {
    const map=keep(new T.CanvasTexture(canvas)); map.colorSpace=T.SRGBColorSpace; map.anisotropy=4; return map
  }
  const material = (args:T.MeshBasicMaterialParameters) => keep(new T.MeshBasicMaterial({...args,fog:false,toneMapped:false}))
  const plane=keep(new T.PlaneGeometry())
  function panel(mat:T.MeshBasicMaterial, pos:V, w:number,h:number,ry=0,rx=0) {
    const m=new T.Mesh(plane,mat); m.position.set(...pos); m.rotation.set(rx,ry,0,'YXZ'); m.scale.set(w,h,1); group.add(m);return m
  }
  // Old parquet, brushed advertising paint and the local identity, with a monogram until approved art loads.
  box(-1,-.09,0,35.6,.15,27.8,'#3a3532')
  const floor = printFloor(kit,era,lite,rnd), map=texture(floor)
  panel(material({map,color:packed ? '#ffffff':memory?'#b0a8a0':'#edddca'}),[0,.008,0],32,20,0,-pi/2)
  let alive=true
  if (kit.crest && ((kit.crest.startsWith('/') && !kit.crest.startsWith('//')) || kit.crest.startsWith('data:image/'))) {
    const crest=new Image()
    crest.onload=()=>{
      if (!alive) return
      const c=floor.getContext('2d')!
      c.globalCompositeOperation='source-over'
      c.fillStyle='#fffbef';c.beginPath();c.arc(0,0,1.57,0,2*pi);c.fill()
      const scale=2.42/Math.max(crest.width,crest.height)
      c.drawImage(crest,-crest.width*scale/2,-crest.height*scale/2,crest.width*scale,crest.height*scale); map.needsUpdate=true
    }
    crest.src=kit.crest
  }
  // Shadowed plaster lining, ribbed side walls, paired steel doors at the street end.
  const plaster='#564f49'
  box(-1,4.5,-13.84,35.5,9,.09,plaster)
  for(const s of [-1,1]) {
    const x=-1+s*17.64
    box(x,4.6,0,.1,9.3,27.8,plaster)
    box(x-s*.08,1.27,0,.1,2.55,27.8,steel)
    box(x-s*.1,2.64,0,.1,.11,27.8,bone)
    for (let z=-12;z<=12;z+=3) box(x-s*.14,5.48,z,.18,5.6,.18,'#494342')
    for (const z of [-5.7,5.7]) {
      box(x-s*.21,1.28,z,.12,2.55,2.6,metal)
      for (const j of [-1,1]) {
        box(x-s*.29,1.24,z+j*.625,.07,2.38,1.19,'#515453')
        box(x-s*.35,1.1,z+j*.625,.06,.065,1,'#b1aa94')
      }
      box(x-s*.29,2.87,z,.18,.22,.85,'#d7e5d5')
    }
    box(-1+s*9.67,4.55,13.84,16.05,9.15,.09,plaster)
    box(-1+s*1.63,1.63,13.85,.13,3.26,.28,metal)
    for(let i=0;i<18;i++) {
      const px=-17.8+i*1.98
      box(px,7.36,s*13.72,1.95,1.17,.08,'#242329')
      for(let j=0;j<4;j++) box(px+(j-1.5)*.47,7.36,s*13.61,.425,.99,.06,mix('#b1c8cc',memory?.14:.3+rnd()*.44))
    }
  }
  box(-1,5,13.85,3.2,3.55,.18,plaster)
  // Low white corrugated underside and dark lateral I-beams. The roof pitches away from the crown.
  const roofY=(z:number)=>10.9-Math.abs(z)*.123
  for(const s of [-1,1]) box(-1,roofY(7),s*7,35.68,.125,14.25,memory?'#625d57':'#bab5ae',s*.122)
  for(let i=-54;i<=54;i++) {
    const z=i*.256
    box(-1,roofY(z)-.083,z,35.45,.052,.044,'#8b8580')
    if(i%4===0) box(-1,roofY(z)-.16,z,35.5,.16,.098,steel)
  }
  const halo=texture(cloth(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fffadaec');g.addColorStop(.15,'#ffecbb5e');g.addColorStop(.5,'#ffdfaa14');g.addColorStop(1,'#fff5ce00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  }))
  const glow=keep(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,opacity:.8,depthWrite:false,fog:false}))
  for(let i=-3;i<=3;i++) {
    const x=-1+i*4.65
    for(const s of [-1,1]) {
      const z=6.9*s
      box(x,roofY(z)-.61,z,.14,.72,14.12,steel,s*.122)
      for (const drop of [.24,.97]) box(x,roofY(z)-drop,z,.36,.075,14.15,bright,s*.122)
      if(i!==0 || s<0) box(x,4.52,s*13.49,.28,9,.32,steel)
      rod([x,6.37,13.46*s],[x,8.77,10.48*s],.19,steel,true)
      for(let k=0;k<12;k++) box(x,roofY(k)-.6,s*k,.245,.69,.068,bright,s*.122)
    }
    for(const z of [-9,-3,3,9]) {
      const y=roofY(z)-1.88
      rod([x,y,z],[x,y+1,z],.05,metal)
      add('bell',[x,y,z],[.76,.36,.76],'#d2cabb')
      add('pipe',[x,y-.19,z],[.72,.05,.72],'#ffffee')
      if (!lite && (!memory || i%2===0)) { const flare=new T.Sprite(glow);flare.position.set(x,y-.24,z);flare.scale.setScalar(3.35);group.add(flare) }
    }
  }
  for(const x of [-12,10]) for(const s of [-1,1]) {
    box(x,7.49,9.8*s,.69,1.14,.67,'#191a20',-.19*s)
    rod([x,8,9.8*s],[x,9.5,9.8*s],.055,metal)
  }
  // Three banks, the near one split in two. One aisle and a walking row per section.
  const word = (title:string,inv=false)=>material({map:texture(banner(kit,title,inv,rnd)),side:T.DoubleSide})
  const name=word(kit.name.toUpperCase()), mono=word(kit.initials.split('').join('   '),true)
  const place=original && era>=1980 && era<=2006 ? word('USSISHKIN',true) : mono
  // Ribbed concrete darkens behind the upper rows. An unplayed clock (no invented match result).
  const board = material({map:texture(cloth(768,304,c=>{
    c.fillStyle='#141617';c.fillRect(0,0,768,304)
    c.strokeStyle='#766e63';c.lineWidth=5;c.strokeRect(6,6,756,292)
    c.textAlign='center'; c.fillStyle='#f9ebce'; c.font='bold 30px Arial'
    const names=[kit.initials,'TIME','GUESTS']
    for(let i=0;i<3;i++) {
      const px=128+256*i
      c.fillText(names[i]!,px,55,218)
      c.fillStyle='#080809'; c.fillRect(px-108,78,216,123); c.fillStyle='#f9ebce'
      c.font='bold 23px Arial';c.fillText(i===1?'01':'FOULS',px,246)
      c.font='bold 30px Arial'
    }
    c.fillStyle=packed?'#fd723c':'#352927'; c.shadowColor=packed?'#ff601b':'#241d1c';c.shadowBlur=10
    c.font='bold 119px monospace';c.fillText('00',128,180);c.fillText('00',640,180)
    c.font='bold 63px monospace';c.fillText(era<2000?'20:00':'10:00',384,166)
    for (const x of [128,640]) for(let i=-2;i<=2;i++){c.beginPath();c.arc(x+i*29,271,6,0,pi*2);c.fill()}
  }))})
  const drape=material({map:texture(cloth(160,512,c=>{
    c.fillStyle=ink;c.fillRect(0,0,160,512);c.fillStyle=paper
    for(const x of [6,146]) c.fillRect(x,0,8,512)
    c.textAlign='center';c.font='900 94px Arial'
    const letters=kit.initials.slice(0,5)
    for(let i=0;i<letters.length;i++)c.fillText(letters[i]!,80,281+(i-(letters.length-1)/2)*91)
    const fold=c.createLinearGradient(0,0,160,0)
    for(let j=0;j<=10;j++)fold.addColorStop(j*.1,j%2?'#ffebc419':'#27192059')
    c.fillStyle=fold;c.fillRect(0,0,160,512)
  }))})
  box(16.12,6.42,0,.49,2.52,6.12,metal)
  panel(board,[15.855,6.42,0],6.03,2.4,-pi/2)
  for(const z of [-7.46,-4.5,4.5,7.46]){
    panel(drape,[16.04,5.75,z],1.68,5.45,-pi/2)
    box(16.04,8.48,z,.12,.08,1.97,bone)
  }
  const shade=['#201b1a','#57382e','#341d18','#171719']
  const skin=['#db936b','#ac6747','#f2b88e','#8f5942','#683f34']
  for (const bank of plan.stands) {
    const end=bank.face==='x0', dir=bank.face==='near'?-1:1
    const half=(end?bank.z1-bank.z0:bank.x1-bank.x0)/2
    const center=end?(bank.z0+bank.z1)/2-cz:(bank.x0+bank.x1)/2-cx
    const lip=end?bank.x1-cx:dir>0?bank.z1-cz:bank.z0-cz
    const pos=(u:number,y:number,d:number):V=>end?[lip-d,y,center-u]:[center+u*dir,y,lip-dir*d]
    const axis=end?pi/2:dir<0?pi:0
    const plank=(u:number,y:number,d:number,w:number,h:number,l:number,c:T.ColorRepresentation)=>
      box(...pos(u,y,d),w,h,l,c,0,axis)
    for (let r=0;r<bank.rows;r++) {
      const d=(r+.5)*HALL.row, y=(r+1)*HALL.rise
      plank(0,y/2,d,half*2,y-.006,HALL.row,'#514c49')
      plank(0,y-.045,d,half*2+.016,.09,HALL.row+.025,'#a39888')
      for (const side of [-1,1]) {
        plank(side*(half+.82)/2,y+.012,d,half-.83,.024,.52,'#302b2c')
        plank(side*.68,y+.015,d,.08,.04,.64,'#ddd4bd')
        if (r===bank.rows-1) continue
        for(let slot=1;slot<half-.28;slot+=.51) {
          const u=side*slot
          if (era>=1998) {
            const seat=mix(r===2?paper:ink,.48+rnd()*.42)
            plank(u,y+.19,d,.438,.08,.4,seat)
            box(...pos(u,y+.36,d+.2),.44,.38,.068,seat,dir*-.12,axis)
            if(!lite && !packed) plank(u,y+.49,d+.157,.146,.039,.025,steel)
            if(!lite) plank(u,y+.09,d,.29,.17,.29,'#282124')
          } else plank(u,y+.05,d,.5,.085,.38,'#766253')
          if(!packed || rnd() < (lite?.27:.077)) continue
          parts=groups[1+(Math.floor((u+20)/2)+r)%3]!
          const tall=.84+rnd()*.23, y0=y+(r===0?-.09:0)
          const light=.61+rnd()*.47
          const face=mix(skin[Math.floor(rnd()*skin.length)]!,light)
          const shirt=mix(rnd()<.64?ink:rnd()<.58?paper:'#30292c',light)
          const lean=(rnd()-.5)*.11
          plank(u,y0+.47,d-.12,.31,.81,.24,mix('#272533',light))
          const shoulder=y0+1.29*tall
          add('bell',pos(u,shoulder-.24,d+lean-.12),[.45,.67,.35],shirt)
          if (!lite) add('head',pos(u,shoulder-.044,d+lean-.12),[.452,.23,.327],shirt)
          add('head',pos(u,shoulder+.23,d+lean-.16),[.251,.32,.27],face)
          add('head',pos(u,shoulder+.32,d+lean-.144),[.264,.205,.28],shade[Math.floor(rnd()*shade.length)]!)
          const card = era>1993 && rnd() < (end?.33:.43) && r>0
          const up = card || rnd()>.58
          const high = shoulder+.6+rnd()*.12
          for(const j of [-1,1]) {
            const hand=pos(u+j*(up?.22:.16),up?high:shoulder-.36,d-.3)
            const elbow=pos(u+.216*j,up?shoulder+.31:shoulder-.24,d-.17)
            rod(pos(u+.155*j,shoulder,d-.12),elbow,.121,shirt,true)
            rod(elbow,hand,.087,face,true)
            if (!lite) add('head',hand,[.115,.13,.119],face)
          }
          if(card) box(...pos(u,high+.075,d-.34),.49,.355,.023,mix(r===3||r===4?paper:ink,light),.07,axis,(rnd()-.5)*.26)
          parts=groups[0]!
        }
      }
    }
    const depth=bank.rows*HALL.row
    for(const s of [-1,1]) {
      const du=(half+.83)/2
      plank(s*du,.55,-.075,half-.86,.91,.08,steel)
      plank(s*du,1.04,-.085,half-.84,.07,.111,'#9b938a')
      for(let u=.86;u<half;u+=2.2) plank(s*u,.55,-.13,.061,1,.054,metal)
      const n=Math.ceil((half-.9)/5)
      const w=(half-.92)/n
      for(let j=0;j<n;j++) panel(j%2===0?name:mono,pos((.92+w*(j+.5))*s,.56,-.164),w-.04,.67,axis)
    }
    const n=end?2:half>12?3:2
    for(let i=0;i<n;i++) panel(i%2===0?name:place,pos((i+.5-n/2)*(2*half-.8)/n,bank.rows*.42+2.72,depth-.67),(2*half-.8)/n-.24,1.17,axis)
  }

  // Bunting tied up with cord above the fans. Dip each string between its tie points.
  if(packed) for (const side of [-1,1]) {
    const cord=(i:number):V=>[-17.9+i*.48,6.99-.57*Math.sin(pi*(i%17)/17),side*(8.1+.36*Math.sin(i*.27))]
    for(let j=0;j<68;j++) {
      const a=cord(j), b=cord(j+1)
      rod(a,b,.017,metal,true)
      box(a[0]+.24,a[1]-.23,a[2],.372,.47,.02,j%2?ink:paper,(rnd()-.5)*.55,.14,(b[1]-a[1])*1.9)
    }
  }

  const glass=material({color:'#c7e4ea',transparent:true,opacity:.175,depthWrite:false,side:T.DoubleSide})
  const clock=material({map:texture(cloth(256,192,c=>{
    c.fillStyle='#100e0e'; c.fillRect(0,0,256,192)
    c.font='bold 165px monospace';c.textAlign='center';c.shadowColor='#ea572c';c.shadowBlur=14
    c.fillStyle='#ff613b'; c.fillText(packed && !memory?(era<2000?'30':'24'):'– –',128,154)
  }))})
  for (const s of [-1,1]) {
    const x=12.8*s, rim=12.425*s
    const pole=s<0?-14.85:15.48
    for(const z of [-.54,.54]) {
      rod([pole,s<0?6.6:1.3,z],[x,3.54,z],.103,metal,true)
      rod([pole,3.82,z],[x,3.82,z],.087,bone,true)
      rod([pole,s<0?9.66:0,z],[pole,3.85,z],.136,metal,true)
    }
    if(s>0) box(pole,1.05,0,.68,2.1,1.55,bright)
    if(s>0) box(pole,2.16,0,.67,.08,1.55,bone)
    panel(glass,[x,3.475,0],1.8,1.05,-s*pi/2)
    for(const [w,h,bottom] of [[1.8,1.05,2.95],[.59,.45,3.04]] as const) {
      for (const d of [-1,1]) {
        box(x,bottom+h/2,d*w/2,.055,h,.049,bone)
        box(x,bottom+h*(d+1)/2,0,.055,.049,w,bone)
      }
    }
    box(x,2.925,0,.113,.1,1.86,ink)
    box(x-.104*s,3.05,0,.23,.055,.16,'#c64421')
    if(era>=1984) {
      box(x,4.41,0,.18,.66,.84,metal)
      panel(clock,[x-.1*s,4.41,0],.77,.57,-s*pi/2)
    }
    add('rim',[rim,3.05,0],[1,1,1],'#ff5622')
    const net=(j:number,k:number):V=>[rim+Math.cos(j*pi/6)*(.226-.023*k),3.05-.091*k,Math.sin(j*pi/6)*(.226-.023*k)]
    for(let k=0;k<5;k++) for(let j=0;j<12;j++) for(const d of [-.5,.5])
      rod(net(j+k/2,k),net(j+k/2+d,k+1),.01,bone,true)
  }
  // The distinctive shelter directly over the team benches.
  for(const s of [-1,1]) {
    const x=-1+5.25*s
    box(x,.41,-8.58,5.75,.12,.43,steel)
    for(let j=-5;j<=5;j++) {
      box(x+j*.5,.71,-8.81,.47,.51,.072,ink,-.125)
      box(x+j*.5,.49,-8.53,.47,.083,.46,bright)
      if(j%2===0) box(x+j*.5,.21,-8.58,.075,.42,.26,metal)
    }
    for (const j of [-3,-1,1,3]) {
      rod([x+j,0,-8.955],[x+j,2.22,-8.955],.049,bone)
      rod([x+j,2.22,-8.955],[x+j,2.01,-7.76],.049,bone)
    }
    panel(glass,[x,2.116,-8.347],6,1.22,0,-1.397)
    box(x,2.01,-7.76,6.1,.062,.047,bone)
  }
  if (frame.shot==='chairs'||frame.shot==='shirts'||frame.shot==='desk') {
    for(let i=0;i<6;i++) for(let j=0;j<(i%3===0?1:5);j++) {
      const x=-7.65-i*.65,h=.46+j*.126,z=8.24-j*.045
      box(x,h,z,.48,.088,.44,ink); box(x,h+.31,z+.19,.48,.48,.087,ink,.097)
      for (const side of [-.19,.19]) for (const d of [-1,1])
        rod([x+side,h-.447,z+d*.234],[x+side,h,z+d*.145],.03,'#a8a8aa')
    }
    box(5.1,.84,8.35,3.8,.112,1.08,'#9b7955')
    for (const x of [3.45,6.75]) for(const z of [8,8.7]) box(x,.42,z,.072,.84,.072,metal)
    if(frame.shot==='shirts') {
      // Four numbered stacks of four, with the collar, piping and cloth folds on the top jersey.
      for(let j=0;j<16;j++) {
        const x=3.72+Math.floor(j/4)*.917+.04*(rnd()-.5),y=.933+j%4*.063
        box(x,y,8.35,.61,.06,.64,j%2?bright:ink,0,(rnd()-.5)*.064)
        if (j%4!==3) continue
        const jersey = texture(cloth(384,384,c=>{
          c.fillStyle=ink;c.fillRect(0,0,384,384)
          for(let k=0;k<950;k++){
            c.fillStyle=k%2?'#fff5ea10':'#26081316'
            c.fillRect(rnd()*384,rnd()*384,1.5,rnd()*133)
          }
          for(const k of [14,23,361,370]){c.fillStyle=paper;c.fillRect(k,0,4,384)}
          c.fillStyle='#221d19';c.beginPath();c.arc(192,-12,88,0,pi);c.fill()
          c.strokeStyle=paper;c.lineWidth=13;c.stroke()
          c.textAlign='center';c.font='900 43px Arial';c.fillStyle=paper;c.fillText(kit.initials,192,132,260)
          c.font='900 222px Arial';c.fillText(String(j+1),192,337)
          for(let k=40;k<380;k+=98){
            const g=c.createLinearGradient(k,0,k+65,20)
            g.addColorStop(0,'#00000000');g.addColorStop(.4,'#29101963');g.addColorStop(.7,'#ffefe740');g.addColorStop(1,'#ffffff00')
            c.fillStyle=g;c.fillRect(k-137,0,208,384)
          }
        }))
        panel(material({map:jersey}),[x,y+.032,8.35],.61,.64,pi,-pi/2)
      }
    } else {
      for (let j=0;j<3;j++) {
        box(5+j*.41,.904,8.34,.32,.012,.42,bone)
        for(let i=0;i<7;i++) box(5+j*.41,.912,8.45-.023*i,.241,.004,.005,metal)
      }
      box(4.41,1.03,8.51,.27,.25,.26,steel)
      add('pipe',[4.41,1.17,8.51],[.19,.06,.19],ink)
      const key=new T.Mesh(keep(new T.TorusGeometry(.051,.007,6,24)),material({color:'#ded8bf'}))
      key.rotation.x=pi/2;key.position.set(6,.914,8.4);group.add(key)
      box(6.104,.913,8.4,.15,.014,.026,bone)
      for(const x of [6.129,6.155]) box(x,.913,8.42,.013,.014,.043,bone)
      rod([4.61,.91,8.39],[4.77,.91,8.25],.022,metal)
    }
  }
  const geo = {
    box:()=>new T.BoxGeometry(), head:()=>new T.IcosahedronGeometry(.5,0),
    pipe:()=>new T.CylinderGeometry(.5,.5,1,10), bell:()=>new T.CylinderGeometry(.315,.5,1,9),
    rim:()=>new T.TorusGeometry(.23,.015,6,36).rotateX(pi/2),
  }
  const mat=material({vertexColors:true,color:memory?'#b8b2ab':packed?'#ffffff':'#cdc4b9'})
  const sway = groups.map(() => new T.Group())
  group.add(...sway)
  const shapes: Partial<Record<Shape,T.BufferGeometry>> = {}
  for (const [index,pieces] of groups.entries()) for (const kind of Object.keys(pieces) as Shape[]) {
    const g=shapes[kind] ??= keep(geo[kind]()), arr=pieces[kind]!, normal=g.attributes.normal!
    const tint=[]
    for(let i=0;i<normal.count;i++) {
      const k=.66+.24*normal.getY(i)+.094*normal.getZ(i)-.096*normal.getX(i)
      tint.push(k*1.03,k,k*.987)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    const batch=keep(new T.InstancedMesh(g,mat,arr.length))
    arr.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c)})
    batch.computeBoundingSphere();sway[index]!.add(batch)
  }
  // Batch repeated pitch-side signs and glass, leaving the ball and its contact patch independent.
  const surfaces=new Map<T.Material,T.Mesh[]>()
  for (const m of group.children) if(m instanceof T.Mesh && m.geometry===plane && !m.material.transparent) {
    const list=surfaces.get(m.material) ?? [];list.push(m);surfaces.set(m.material,list)
  }
  for(const [paint,list] of surfaces) if(list.length>1) {
    const panels=keep(new T.InstancedMesh(plane,paint,list.length))
    list.forEach((m,index)=>{ m.updateMatrix();panels.setMatrixAt(index,m.matrix);m.removeFromParent() })
    panels.computeBoundingSphere(); group.add(panels)
  }
  const contact=material({map:halo,color:'#130909',transparent:true,opacity:.83,depthWrite:false})
  for(const x of [-6.25,4.25]) panel(contact,[x,.034,-8.51],9,2,0,-pi/2)
  panel(contact,[15.48,.034,0],3.24,4.28,0,-pi/2)
  if (frame.shot==='chairs'||frame.shot==='shirts'||frame.shot==='desk') {
    for(let i=0;i<6;i++)panel(contact,[-7.65-i*.65,.024,8.24],1.55,1.62,0,-pi/2)
    panel(contact,[5.1,.024,8.35],6,2.4,0,-pi/2)
  }
  const ball=new T.Group()
  const ballPaint=material({color:'#d66528'}), seam=material({color:'#361b14'})
  ball.add(new T.Mesh(keep(new T.SphereGeometry(.122,20,16)),ballPaint))
  const line=keep(new T.TorusGeometry(.122,.0036,4,36))
  for (let j=0;j<3;j++) {const m=new T.Mesh(line,seam);m.rotation.set(j===0?pi/2:0,j===2?pi/2:0,0);ball.add(m)}
  const shadow=panel(material({map:halo,color:'#0e0807',transparent:true,opacity:.8,depthWrite:false}),[0,.021,0],.78,.5,0,-pi/2)
  group.add(ball)
  const bounce=frame.shot==='door'||frame.shot==='baseline'
  const animate=(t:number)=>{
    if(packed) for(let j=1;j<4;j++) {
      const beat = (t*1.65+j*.14)%1
      sway[j]!.position.y=.115*Math.sin(pi*beat)**2
    }
    const u=t%1,h=bounce?4.905*u*(1-u):0
    ball.position.set(frame.shot==='door'?-.75:-11.65,.14+h,frame.shot==='door'?8.98:3.72)
    ball.rotation.z=t*1.5
    shadow.position.set(ball.position.x,.021,ball.position.z)
    shadow.material.opacity=.95-h*.48
  }
  animate(0)
  return {group,animate,dispose(){alive=false;group.removeFromParent();for(const obj of owned)obj.dispose();owned.clear()}}
}
