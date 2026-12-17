import * as T from 'three'
import {bowlToWorld, HALL, hallCentre, hallRise, treadDepth, type HallPlan} from '../../hood/places/hall'
import {hallMood, type HallFrame, type HallShot} from '../../hood/places/hallStory'
import {banner, cloth, printFloor, type HallKit} from './hallPrint'
import {renderWall} from './hallStreet'
import {placeProp} from './props'

type V = [number, number, number]
type Resource = {dispose(): void}
type Shape = 'box' | 'head' | 'pipe' | 'bell' | 'reflector' | 'lens' | 'rim' | 'seat'
const pi = Math.PI
const Y = new T.Vector3(0,1,0)

/** Analytic reflections from the glazing and round pendant lights. No second camera, scene render or framebuffer. */
function varnish(m:T.MeshBasicMaterial,dim:boolean) {
  m.onBeforeCompile=shader=>{
    shader.uniforms.hallDay={value:dim ? 0 : 1}
    shader.vertexShader='varying vec3 vCourt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCourt=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 vCourt; uniform float hallDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p = vec2((vMapUv.x-.5)*32.+1.,(.5-vMapUv.y)*20.);
      vec3 ray = normalize(vCourt-cameraPosition);
      vec2 d = ray.xz;
      float grain = texture2D(map,fract(vMapUv*vec2(2.4,3.8))).g;
      float scratch = fract(52.982 * fract(dot(floor(p*vec2(38.,64.)),vec2(.06711,.005837))));
      float wobble = (grain-.16)*.85+(scratch-.5)*.24;
      vec2 wall = (vec2(17.64,13.7)-sign(d)*p)/max(abs(d),vec2(.001));
      float dist = min(wall.x,wall.y);
      vec2 hit = p+dist*d;
      float h = -ray.y*dist + wobble*2.;
      float along = wall.x<wall.y ? hit.y : hit.x;
      float bars = .52+.48*smoothstep(.02,.14,abs(fract(along*.82)-.5));
      float gleam = exp(-1.6*pow(abs(h-7.45),2.))*bars;
      vec2 lamps = p+d*(8.1/max(.02,-ray.y));
      vec2 gap = mod(lamps+vec2(2.325,0.),vec2(4.65,6.))-vec2(2.325,3.);
      gap += vec2(wobble,wobble*2.);
      float spark = exp(-dot(gap,gap)*1.5)*step(abs(lamps.x),15.)*step(abs(lamps.y),10.);
      float fresnel = pow(1.-abs(ray.y),2.);
      outgoingLight *= .94+.12*grain+.045*scratch;
      outgoingLight += vec3(.87,.9,.98)*(.55+wobble)*(.56*gleam*hallDay*(.27+fresnel)+.38*spark+.068*fresnel);
      #include <opaque_fragment>
    `)
  }
  return m
}

function shellSeat() {
  const shape=new T.Shape()
  shape.moveTo(-.5,-.5);shape.lineTo(-.46,.25);shape.quadraticCurveTo(-.46,.5,-.23,.5)
  shape.lineTo(.23,.5);shape.quadraticCurveTo(.46,.5,.46,.25);shape.lineTo(.5,-.5);shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth:.67,steps:1,curveSegments:2,bevelEnabled:true,bevelThickness:.14,bevelSize:.034,bevelSegments:1}).translate(0,0,-.335)
}
/** Local coordinates in metres, origin at the centre circle, facing the long bank. */
export function hallCamera(cam: T.PerspectiveCamera, plan: HallPlan, shot: HallShot, turn = 0, tilt = 0) {
  const portrait = cam.aspect < 0.88
  const shots: Record<HallShot, [V,V,number]> = {
    // Sixth tread of S2. Camera height relative to the seat's own step, not the court.
    bank: [[1.5,6*hallRise('near')+1.2,9.14+5.5*HALL.row],[-7.49,1.15,-.2],48.1],
    baseline: [[-14.68,1.52,5.75],[-4.8,2.3,-1.7],63],
    // from the top of E2's aisle, out of the corridor under it (owner, 17.12.2026: the way in is under the basket's stand)
    door: [[-16.3,1.62,0],[-4,1.3,0],63],
    chairs: [[-5.7,1.48,5.64],[-10,1.42,8.52],62],
    desk: [[4.13,1.87,7.23],[5.24,.98,8.43],66],
    shirts: [[5.68,2.38,6.83],[5.15,1.04,8.4],64],
    memory: [[12.8,1.24,6.84],[-6.3,2.68,-3.45],61],
  }
  const [a,b,fov] = shots[shot]
  const at = (p: V) => { const w = bowlToWorld(plan, p[0], p[2]); return new T.Vector3(w.x,HALL.y+p[1],w.z) }
  cam.position.copy(at(a)); cam.lookAt(at(b))
  cam.rotateY(turn - (portrait && shot==='bank'?-.12:0)); cam.rotateX(tilt)
  cam.fov = portrait ? fov+21 : fov; cam.near = 0.05; cam.updateProjectionMatrix()
}

/** One draw per solid shape. Baked vertex lighting also works in rooms outside the street shadow map. */
export function buildHall(plan: HallPlan, kit: HallKit, frame: HallFrame, original: boolean, lite: boolean) {
  const group = new T.Group(), owned = new Set<Resource>()
  const keep = <A extends Resource>(r:A) => { owned.add(r); return r }
  const {era,packed,memory} = hallMood(frame,original)
  const dim=memory || (frame.night && !packed) || frame.shot==='chairs'
  const {ink,paper} = kit, metal = '#292a31', bone = '#ebe5d7'
  const mix = (colour: string, f: number) => new T.Color(colour).multiplyScalar(f)
  const historic = original && era >= 1998 && era <= 2006
  const steel = historic ? new T.Color(dim ? "#62232b" : "#ac252f") : mix(ink,.3).lerp(new T.Color('#403c3a'),.31), bright = mix(ink,.56)
  // the bowl is built in its own frame (u along the court, v across, the centre circle at 0,0) and turned to the street
  const C = hallCentre(plan), cx = 0, cz = 0
  group.position.set(C.x,HALL.y,C.z); group.rotation.y = plan.bowl.turn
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
  const floor = printFloor(kit,era,lite,rnd,packed), map=texture(floor)
  panel(varnish(material({map,color:dim ? '#606680':packed?'#f8e6d9':'#efdfd6'}),!!dim),[0,.008,0],32,20,0,-pi/2)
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
  // Worn concrete under the strip of clerestory glass, with the original asymmetric service doors.
  const lining=material({map:texture(renderWall(122)),color:dim?'#484f61':'#eee7e2'})
  const tin=material({map:texture(cloth(512,256,c=>{
    for(let i=0;i<512;i+=5){
      const v=Math.floor(55+rnd()*14)
      c.fillStyle='rgb('+v+','+(v+(historic?32:9))+','+(v+(historic?19:4))+')';c.fillRect(i,0,5,256)
      c.fillStyle='#ffffff25';c.fillRect(i,0,1,256);c.fillStyle='#00000060';c.fillRect(i+4,0,1,256)
    }
    const sh=c.createLinearGradient(0,0,0,256)
    sh.addColorStop(0,'#00000094');sh.addColorStop(.31,'#eef5ff1c');sh.addColorStop(1,'#18131156')
    c.fillStyle=sh;c.fillRect(0,0,512,256)
  })),color:dim?'#576074':'#ffffff'})
  const glazing=material({map:texture(cloth(768,96,c=>{
    const g=c.createLinearGradient(0,0,0,96)
    g.addColorStop(0,'#73706d');g.addColorStop(.54,'#e1ded9');g.addColorStop(1,'#fffdfa')
    c.fillStyle=g;c.fillRect(0,0,768,96)
    for(let j=0;j<12;j++) {
      c.fillStyle='rgba(15,13,16,'+rnd()*.32+')';c.fillRect(j*64,0,64,96)
      if(historic){
        c.fillStyle='#effaff65';c.fillRect(j*64+3,4,60,55)
        c.fillStyle='#333836';c.fillRect(j*64,59,64,4)
        c.fillStyle='#ffffffaa';c.fillRect(j*64+4,63,2,31)
      }
      c.fillStyle='#2e3031';c.fillRect(j*64,0,3,96)
    }
  })),color:dim?'#1e2131':packed?'#bbb7ac':'#ffffff'})
  for(const s of [-1,1]){
    for(const end of [true,false]){
      const angle=end?-s*pi/2:s<0?0:pi
      const surface=(y:number,offset:number,u:number):V=>end?[-1+s*(17.59-offset),y,u]:[u-1,y,s*(13.76-offset)]
      const length=end?27.7:35.54
      for(const sign of [-1,1]) {
        const open=end && s<0 ? HALL.door-.1:0
        panel(lining,surface(2.12,0,sign*(length/4+open/2)),length/2-open,4.24,angle)
      }
      if(end && s<0)panel(lining,surface(3.32,0,0),HALL.door-.1,1.84,angle)
      for(let j=-1;j<=1;j++){
        panel(tin,surface(end?7.70:6.78,0,j*length/3),length/3+.004,end?6.92:5.08,angle)
        panel(glazing,surface(7.46,.052,j*length/3),length/3,.89,angle)
      }
      for(const y of [4.23,6.99,7.92])box(...surface(y,.062,0),length,.088,.094,'#494744',0,angle)
    }
    for (const z of [-12,-7.2,-2.4,2.4,7.2,12])box(-1+s*17.39,4.58,z,.245,9.12,.25,steel)
    for (const z of [-4.3,4.46]) {
      const x=-1+s*17.46
      box(x,1.35,z,.12,2.71,2.24,metal)
      for (const j of [-1,1]) {
        box(x-s*.075,1.33,z+j*.54,.07,2.62,1.06,'#ddd6ca')
        box(x-s*.122,1.14,z+j*.146,.065,.052,.21,metal)
      }
    }
    const wall=-1+s*17.42
    if(s>0){ box(wall,1.37,0,.1,2.74,4.45,bright); box(wall-s*.02,.35,0,.17,.7,4.45,metal) }
    box(wall-s*.1,2.81,0,.12,.13,15.2,'#b2a497')
    for(const j of [-1,1])box(wall-s*.18,1.12,6.04+j*.216,.051,2.24,.043,steel)
    for(let j=1;j<=7;j++)box(wall-s*.18,.29*j,6.04,.042,.037,.43,steel)
  }
  // the street door's steel frame in E2's gable wall
  for(const s of [-1,1])box(-18.5,1.2,s*(HALL.door/2+.04),.29,2.4,.12,steel)
  box(-18.5,2.44,0,.29,.1,HALL.door+.2,steel)
  // Low white corrugated underside and dark lateral I-beams. The roof pitches away from the crown.
  const roofY=(z:number)=>10.9-Math.abs(z)*.123
  // the roof's underside reads pale in every interior shot (A 00:45, 03:27-03:57): light panels, darker purlins
  for(const s of [-1,1]) box(-1,roofY(7),s*7,35.68,.125,14.25,dim?'#55565b':historic?'#d8d3ca':'#b2a69b',s*.122)
  for(let i=-54;i<=54;i++) {
    const z=i*.256
    box(-1,roofY(z)-.083,z,35.45,.052,.044,historic?'#a29c94':'#8b8580')
    if(i%5===0) box(-1,roofY(z)-.16,z,35.5,.16,.098,steel)
  }
  const halo=texture(cloth(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fffadaec');g.addColorStop(.15,'#ffecbb5e');g.addColorStop(.5,'#ffdfaa14');g.addColorStop(1,'#fff5ce00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  }))
  const glow=keep(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,opacity:dim?.42:.66,depthWrite:false,fog:false}))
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
      const y=roofY(z)-1.9
      const lit=!dim || (i%2===0 && Math.abs(z)>3)
      rod([x,y+.32,z],[x,y+1,z],.035,metal)
      add('pipe',[x,y+.32,z],[.18,.23,.18],metal)
      add('reflector',[x,y+.09,z],[.76,.31,.76],'#928d82')
      add('lens',[x,y-.08,z],[.79,.055,.79],'#514f4a')
      add('lens',[x,y-.124,z],[.695,.055,.695],lit?'#fffef3':'#777774')
      if(lit && !lite){
        const flare=new T.Sprite(glow)
        flare.position.set(x,y-.17,z);flare.scale.set(1.86,1.86,1);group.add(flare)
      }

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
  box(16.05,5.75,-4.58,.31,1.72,3.98,metal)
  panel(board,[15.88,5.75,-4.58],3.87,1.57,-pi/2)
  // Suspended four-sided clock above the floor, read from either bank.
  // the square clock hangs over the centre circle (owner, 17.12.2026), read from every bank
  for(const s of [-1,1]){
    rod([s*1.52,7.0,0],[s*1.52,10.31,0],.044,metal)
    panel(board,[0,6.25,1.998*s],3.87,1.57,s>0?0:pi)
    panel(board,[1.998*s,6.25,0],3.87,1.57,s*pi/2)
  }
  box(0,6.25,0,3.98,1.69,3.98,metal)
  // End-wall paint, the shallow bank's repeating boards and the overhead hanging cloth.
  panel(place,[16.21,1.58,0],4.22,1.62,-pi/2)
  for(const s of [-1,1]){
    panel(mono,[16.22,3.57,s*3.46],3.03,1.07,-pi/2)
    if(historic){
      for(const x of [-10.3,8.3]) {
        rod([x-2,6.65,s*13.23],[x+2,6.65,s*13.23],.038,metal)
        panel(name,[x,6.04,s*13.22],3.84,1.14,s<0?0:pi)
      }
      for(const j of [0,1,2]){
        const z=s*(7.95+j*.46)
        box(16.19,5.29,z,.036,2.38,.47,j===1?paper:ink)
        box(16.16,5.29,z+.18,.026,2.38,.036,j===1?'#c6c2b9':steel)
      }
      rod([16.18,6.51,s*7.61],[16.18,6.51,s*9.23],.048,metal)
    }
    if(packed && !historic)panel(name,[s*5.82,5.91,-13.43],5.05,.93)
  }
  // E1 (A 03:37-03:41): the big red panel beside the basket and the blue panels beyond it, the white lower wall's
  // joints, and the two national flags hung high on the green wall; E2 (A 03:55): blue boards along the shallow rows'
  // front. Panels in the footage carried sponsors; here they are the same planes and colours with no brand on them.
  if(historic){
    box(16.19,1.42,3.75,.04,1.86,3.5,'#c0222c'); box(16.17,1.42,3.75,.03,.86,2.3,'#f3efe6')
    box(16.16,1.42,3.75,.03,.6,1.9,'#c0222c')
    for(const z of [6.1,7.35]) box(16.19,1.42,z,.04,1.86,1.15,'#2f6db0')
    for(let y=.6;y<2.7;y+=.6) box(16.205,y,-2,.02,.025,9,'#cfc8bc')
    for(const z of [-9.5,10.5]){ rod([16.1,7.9,z-.7],[16.1,7.9,z+.7],.03,metal)
      box(16.12,7.25,z,.02,1.25,1.3,'#f6f6f4'); for(const dy of [-.45,.45]) box(16.11,7.25+dy,z,.02,.13,1.3,'#1d4fa0') }
    for(let k=-5;k<=5;k++){ const z=k*2.3; box(-15.3,.55,z,.05,.62,2.18,k%2?'#2f6db0':'#f3efe6'); box(-15.29,.55,z,.04,.16,2.18,k%2?'#f3efe6':'#2f6db0') }
  }
  // the corridor under E2 (owner, 17.12.2026): its wall to the stand, open at the aisle; the burger-and-beer kiosk by
  // S1's way in, the toilets by S2's; tube lights along the gable. Pictures for words: a burger and a glass, two figures.
  { const k = plan.bowl.kiosk, wc = plan.bowl.toilets, co = plan.bowl.corridor, m = 0, gap = HALL.aisle
    const back = plan.bowl.stands.find(b => b.face === 'x0')!, wv0 = back.v0, wv1 = back.v1
    for (const [a, b] of [[wv0, m - gap], [m + gap, wv1]] as const) box(co.u1 + .075, 1.25, (a + b) / 2, .15, 2.5, b - a, '#d9d2c4')
    for (const v of [-9, -3, 3, 9]) box(-18.6, 2.75, v, .06, .05, 1.2, dim ? '#77736a' : '#f4f8f6')
    const ku = (k.u0 + k.u1) / 2, kv = (k.v0 + k.v1) / 2, kw = k.v1 - k.v0
    box(ku, .55, kv, k.u1 - k.u0, 1.1, kw, '#7a2a2a'); box(ku + .05, 1.12, kv, k.u1 - k.u0 + .18, .05, kw + .1, '#c9c2b4')
    box(k.u0 + .05, 1.7, kv, .08, 1.2, kw, '#3a3a3e'); box(k.u0 + .1, 1.7, kv - kw * .2, .02, .5, .5, '#e6eef0')
    const menu = material({map: texture(cloth(256, 128, c => { c.fillStyle = '#20232b'; c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#d7a35c'; c.beginPath(); c.ellipse(64, 50, 36, 16, 0, Math.PI, 0); c.fill(); c.fillStyle = '#7a3b1e'; c.fillRect(28, 56, 72, 10); c.fillStyle = '#4f8a3c'; c.fillRect(30, 52, 68, 4); c.fillStyle = '#d7a35c'; c.fillRect(30, 68, 68, 12)
      c.fillStyle = '#b8682a'; c.fillRect(160, 30, 42, 60); c.fillStyle = '#f6f2e6'; c.fillRect(160, 24, 42, 12); c.strokeStyle = '#f6f2e6'; c.lineWidth = 4; c.strokeRect(160, 24, 42, 66) }))})
    panel(menu, [k.u0 + .14, 2.45, kv], kw * .9, kw * .45, pi / 2)
    // two steel stools at the hatch, the drink crates stacked behind it, the chalked board out in the corridor (CC0 pieces, props.ts)
    for (const dv of [-.45, .45]) placeProp(group, 'stool', {x: k.u1 + .45, y: 0, z: kv + dv, turn: dv * 2, h: .62})
    for (const [dy, dv] of [[0, -.3], [.26, -.28], [0, .32]] as const) placeProp(group, 'crate', {x: k.u0 + .35, y: dy, z: kv + dv, face: 'x+', h: .25, tint: '#8a2f2f', tintK: .55})
    placeProp(group, 'a-board', {x: k.u1 + 1.3, y: 0, z: kv + kw * .55, face: 'x+', turn: .5, h: 1.1})
    const wu = (wc.u0 + wc.u1) / 2, wv = (wc.v0 + wc.v1) / 2
    box(wu, 1.3, wv, wc.u1 - wc.u0, 2.6, wc.v1 - wc.v0, '#cfd6d4'); box(wc.u1 + .01, 1.05, wv, .03, 2.1, .9, '#4a6a7a')
    const sign = material({map: texture(cloth(128, 64, c => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#2b3a4a'
      for (const x of [36, 92]) { c.beginPath(); c.arc(x, 14, 7, 0, 7); c.fill(); x === 36 ? c.fillRect(x - 7, 23, 14, 30) : (c.beginPath(), c.moveTo(x, 22), c.lineTo(x - 12, 54), c.lineTo(x + 12, 54), c.fill()) } }))})
    panel(sign, [wc.u1 + .03, 2.3, wv], .5, .25, pi / 2) }
  const shade=['#201b1a','#57382e','#341d18','#171719']
  const skin=['#db936b','#ac6747','#f2b88e','#8f5942','#683f34']
  for (const st of plan.bowl.stands) {
    const bank = {x0: st.u0, x1: st.u1, z0: st.v0, z1: st.v1, rows: st.rows, face: st.face}
    const rise=hallRise(bank.face), tread=treadDepth(bank.face)
    const end=bank.face==='x0', dir=bank.face==='near'?-1:1
    const half=(end?bank.z1-bank.z0:bank.x1-bank.x0)/2
    const center=end?(bank.z0+bank.z1)/2-cz:(bank.x0+bank.x1)/2-cx
    const lip=end?bank.x1-cx:dir>0?bank.z1-cz:bank.z0-cz
    const pos=(u:number,y:number,d:number):V=>end?[lip-d,y,center-u]:[center+u*dir,y,lip-dir*d]
    const axis=end?pi/2:dir<0?pi:0
    const plank=(u:number,y:number,d:number,w:number,h:number,l:number,c:T.ColorRepresentation)=>
      box(...pos(u,y,d),w,h,l,c,0,axis)
    for (let r=0;r<bank.rows;r++) {
      const d=(r+.5)*tread, y=(r+1)*rise
      plank(0,y/2,d,half*2,y-.006,tread,'#4b423d')
      plank(0,y-.045,d,half*2+.016,.09,tread+.025,'#a39888')
      for (const side of [-1,1]) {
        plank(side*(half+.82)/2,y+.012,d,half-.83,.024,.52,'#302b2c')
        if(historic && !lite){
          plank(side*(half-.04),y+.034,d,.08,.07,tread,steel)
          plank(side*(half-.04),y-rise/2,d-tread/2,.08,rise,.055,steel)
        }
        if(!end && r>0){
          // A dark runner through the centre of each bank, with pale nosings.
          plank(side*.32,y+.013,d,.635,.024,tread-.008,'#332f30')
          plank(side*.32,y+.028,d-tread/2+.033,.635,.012,.05,'#b3a998')
        }
        plank(side*.68,y+.015,d,.08,.04,.64,'#ddd4bd')
        if (r===bank.rows-1) continue
        for(let slot=1;slot<half-(historic && !end ? .3+Math.max(0,r-2)*.24 : .28);slot+=.51) {
          const u=side*slot
          if (era>=1998) {
            // Pale reverse bank with dark rectangular blocks. The opposite baseline has low, mostly solid rows.
            // S1 (A 03:45-03:51): a red field with the blue running through it in diagonals, about one seat in three
            const colour=historic && !end && dir>0
              ? ((Math.round(slot/.51)*(side>0?1:-1)+r)%6+6)%6<2 ? '#244d91' : '#b92532'
              : end ? ink : dir<0 ? (r>=1 && r<=4 && slot>1.45 && slot<5.7 && (side<0 || r===1 || r===4)?'#2b2c31':'#e2dac7')
              : (Math.floor(slot/.51)+r*2)%5<2 ? '#242e3b' : ink
            const seat=mix(colour,.49+rnd()*.44)
            plank(u,y+.19,d,.438,.08,.4,seat)
            add(lite||packed?'box':'seat',pos(u,y+.365,d+.205),[.441,.367,.067],seat,new T.Quaternion().setFromEuler(new T.Euler(-.15,axis,0,'YXZ')))
            if(!lite && !packed) plank(u,y+.503,d+.18,.245,.016,.026,'#a19387')
            if(!lite) plank(u,y+.09,d,.29,.17,.29,'#282124')
          } else plank(u,y+.05,d,.5,.085,.38,'#766253')
          const seated=dir<0 || end
          if(!packed || rnd() < (end?.76:lite?.27:.077)) continue
          // Keep the seat and its sightline clear, including the view down to the near sideline.
          if(dir<0 && r>=4 && Math.abs(center-u-1.5)<1.7)continue
          parts=groups[1+(Math.floor((u+20)/2)+r)%3]!
          const tall=.84+rnd()*.23, y0=y+(seated?-.36:r===0?-.09:0)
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
          const card = !seated && era>1993 && rnd() < (end?.33:.43) && r>0
          const up = card || (!seated && rnd()>.58)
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
    const depth=bank.rows*tread
    for (const sign of [-1,1]) {
      const rail=sign*(half-.07)
      const top=rise*bank.rows
      for(const lift of [.09,.82])rod(pos(rail,.43+lift,0),pos(rail,top+lift,depth-.39),.057,steel,true)
      for(let j=0;j<bank.rows;j++){
        const d=(j+.28)*tread, y=(j+1)*rise
        plank(rail,y+.39,d,.058,1.04,.057,steel)
        if(!end)plank(sign*.77,y+.016,d,.09,.04,.47,bright)
      }
    }
    for(const s of [-1,1]) {
      const du=(half+.83)/2
      plank(s*du,.55,-.075,half-.86,.91,.08,steel)
      for(const lift of [1,1.26,1.49])plank(s*du,lift,-.085,half-.84,.047,.061,bright)
      for(let u=.86;u<half;u+=2.2) plank(s*u,.83,-.13,.056,1.36,.047,steel)
      const n=Math.ceil((half-.9)/5)
      const w=(half-.92)/n
      for(let j=0;j<n;j++){
        const mid=(.92+w*(j+.5))*s
        if((historic && end) || (packed && j%2===0))panel(s>0?name:mono,pos(mid,.56,-.164),w-.04,.67,axis)
        else plank(mid,.54,-.166,w-.075,.78,.045,j%3===0?bright:j%3===1?'#d8cfc0':metal)
      }
    }
    if(end && !historic)for(const s of [-1,1]){
      const w=(half-.86)/2
      for(let j=0;j<2;j++) panel(j?name:mono,pos(s*(.86+w*(j+.5)),1.0,-.224),w-.06,1.68,axis)
    }
    const n=end?2:half>12?3:2
    if(packed && !end && !historic)for(let i=0;i<n;i++) panel(i%2===0?name:place,pos((i+.5-n/2)*(2*half-.8)/n,bank.rows*rise+2.46,depth-.67),(2*half-.8)/n-.24,1.05,axis)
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
  // Low divided screens track the break in the near bank, leaving the central doorway unobstructed.
  for(const s of [-1,1]){
    panel(glass,[-1+s*9.5,1.19,8.925],15.54,.99,pi)
    for(let i=0;i<10;i++)box(-1+s*(1.73+i*1.725),1.19,8.92,.044,1.04,.05,steel)
    box(-1+s*9.5,1.71,8.92,15.58,.052,.054,steel)
  }
  const clock=material({map:texture(cloth(256,192,c=>{
    c.fillStyle='#100e0e'; c.fillRect(0,0,256,192)
    c.font='bold 165px monospace';c.textAlign='center';c.shadowColor='#ea572c';c.shadowBlur=14
    c.fillStyle='#ff613b'; c.fillText(packed && !memory?(era<2000?'30':'24'):'– –',128,154)
  }))})
  for (const s of [-1,1]) {
    const x=12.8*s, rim=12.425*s
    const pole=s<0?-14.85:16.05
    for(const z of [-.54,.54]) {
      rod([pole,s<0?6.6:4.54,z],[x,3.54,z],.086,steel,true)
      rod([pole,3.07,z],[x,3.07,z],.083,steel,true)
      rod([pole,s<0?9.66:3.06,z],[pole,4.54,z],.095,metal,true)
      if(s>0)rod([pole,3.06,z],[16.4,3.21,2.4],.092,steel,true)
    }
    panel(glass,[x,3.475,0],1.8,1.05,-s*pi/2)
    for(const [w,h,bottom] of [[1.8,1.05,2.95],[.59,.45,3.04]] as const) {
      for (const d of [-1,1]) {
        box(x,bottom+h/2,d*w/2,.055,h,.049,bright)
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
      box(x+j*.5,.71,-8.81,.47,.51,.072,bone,-.125)
      box(x+j*.5,.49,-8.53,.47,.083,.46,bone)
      if(j%2===0) box(x+j*.5,.21,-8.58,.075,.42,.26,metal)
    }
    for (const j of [-3,-1,1,3]) {
      rod([x+j,0,-8.955],[x+j,2.22,-8.955],.049,bright)
      rod([x+j,2.22,-8.955],[x+j,2.01,-7.76],.049,bright)
    }
    panel(glass,[x,2.116,-8.347],6,1.22,0,-1.397)
    box(x,2.01,-7.76,6.1,.062,.047,bright)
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
  // Stage a free throw only in the seated cut, never in the walkable lane.
  const practice=packed && frame.shot==='bank'
  const players=[[-8.2,0],[-10.9,3.35],[-11.2,-3.22],[-7.05,-4.21],[-4.67,3.72],
      [-9.72,3.26],[-10.01,-3.23],[-3.72,-2.16],[-1.27,1.79],[2.67,-3.4]] as const
  if(practice){
    players.forEach(([x,z],i)=>{
      const jersey=i<5?ink:paper, trim=i<5?paper:metal
      const tone=skin[(i*3+1)%skin.length]!, tall=.95+(i%4)*.03
      const at=(u:number,y:number,d:number):V=>[x+d,y*tall,z+u]
      add('bell',at(0,1.29,0),[.48,.65*tall,.33],jersey)
      add('head',at(0,1.53,0),[.5,.22,.33],jersey)
      add('head',at(0,1.79,0),[.26,.33,.27],tone)
      add('head',at(0,1.90,.013),[.27,.17,.265],shade[i%shade.length]!)
      for(const j of [-1,1]){
        const ankle=at(j*.19,.11,j*.15),knee=at(j*.15,.54,-.1+j*.08)
        rod(at(j*.1,1.06,0),knee,.17,tone)
        rod(knee,ankle,.136,tone)
        rod(at(j*.11,1.04,0),at(j*.143,.727,-.066+j*.046),.245,jersey,true)
        rod(at(j*.19,.23,j*.12),ankle,.147,bone)
        box(...at(j*.19,.076,j*.15-.051),.29,.125,.146,trim)
        const elbow=at(j*.292,i?1.26:1.75,i?j*.159:-.249)
        rod(at(j*.18,1.57,0),elbow,.133,tone)
        rod(elbow,i?at(j*.29,1.03,-.21+j*.14):at(j*.13,2.19,-.468),.104,tone)
      }
      box(x+.162,1.35*tall,z,.018,.193,.054,trim)
    })
  }
  const geo = {
    reflector:()=>new T.CylinderGeometry(.16,.5,1,24),
    lens:()=>new T.CylinderGeometry(.5,.485,1,24),
    seat:shellSeat,box:()=>new T.BoxGeometry(), head:()=>new T.IcosahedronGeometry(.5,0),
    pipe:()=>new T.CylinderGeometry(.5,.5,1,10), bell:()=>new T.CylinderGeometry(.315,.5,1,9),
    rim:()=>new T.TorusGeometry(.23,.015,6,36).rotateX(pi/2),
  }
  const mat=material({vertexColors:true,color:dim?'#626c80':packed?'#ffffff':'#cdc4b9'})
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
  if(practice){
    const shadows=keep(new T.InstancedMesh(plane,contact,players.length))
    players.forEach(([x,z],i)=>shadows.setMatrixAt(i,new T.Matrix4().makeRotationX(-pi/2).scale(new T.Vector3(1.37,1.02,1)).setPosition(x,.035,z)))
    group.add(shadows)
  }
  for(const x of [-6.25,4.25]) panel(contact,[x,.034,-8.51],9,2,0,-pi/2)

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
    if(practice){
      const clock=t%3.25, v=Math.min(1,clock/1.26)
      const x=-8.66-3.765*v
      if(clock<1.26)ball.position.set(x,2.14+.91*v+7.78*v*(1-v),0)
      else if(clock<1.73){
        const dt=clock-1.26
        ball.position.set(x,Math.max(.14,3.05-5.45*dt-4.905*dt*dt),0)
      } else {
        const f=(clock-1.73)/1.52
        ball.position.set(x+3.765*f,.14+2*f+1.4*Math.abs(Math.sin(2*pi*f))*(1-f),0)
      }
    }
    ball.rotation.z=t*1.5
    shadow.position.set(ball.position.x,.021,ball.position.z)
    shadow.material.opacity=practice?.53/(1+ball.position.y):.95-h*.48
  }
  animate(0)
  return {group,animate,dispose(){alive=false;group.removeFromParent();for(const obj of owned)obj.dispose();owned.clear()}}
}
