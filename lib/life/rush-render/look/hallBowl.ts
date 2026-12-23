import * as T from 'three'
import {bowlToWorld, fromLip, HALL, HALL_FIXTURES, HALL_SHELL, hallCentre, rowDepth, rowHeight, SEAT, SEAT_VIEW, seatBowl, standTop, stepAt, type BowlStand, type HallPlan} from '../../hood/places/hall'
import {hallMood, type HallFrame, type HallShot} from '../../hood/places/hallStory'
import {banner, cloth, printFloor, type HallKit} from './hallPrint'
import {renderWall} from './hallStreet'
import {placeProp} from './props'
import type {HallAsset} from './hallAsset'
import {STAND_TIERS, standPeople, type StandSpot} from './standPeople'

/**
 * LIFE · the hall, inside (Ussishkin as it was in 2003-2005; designer handoff 16.12.2026, docs/life/ussishkin/).
 * Two layers on one geometry: the BUILDING (walls, roof, red steel, terraces, baskets' frames, the courtside screen) and the
 * SKIN (the floor's art, seats and their colours, boards, banners, flags, pennants, the clocks' faces, the crowd).
 * The building comes from Blender (`hallAsset.ts`, the same file for every club); until it arrives, or if it never does,
 * the same building is drawn here in code from the same numbers (`HALL_SHELL`, `HALL_STANDS`, `HALL_FIXTURES`).
 * The skin is always drawn here, from the club's kit: only the skin differs between clubs, never the building.
 */
type V = [number, number, number]
type Resource = {dispose(): void}
type Shape = 'box' | 'head' | 'pipe' | 'bell' | 'reflector' | 'lens' | 'rim' | 'seat'
const pi = Math.PI
const Y = new T.Vector3(0,1,0)
const S = HALL_SHELL, F = HALL_FIXTURES
/** the roof's underside height across the hall (bowl frame) */
export const roofY = (v: number) => S.upper + (S.ridge - S.upper) * (1 - Math.min(1, Math.abs(v) / S.upperV))

/** Analytic reflections from the clerestory and the pendant lamps. No second camera, scene render or framebuffer. */
function varnish(m:T.MeshBasicMaterial,dim:boolean) {
  const wallU = ((S.endE1 - S.endE2) / 2).toFixed(2), wallV = S.upperV.toFixed(2), glow = ((S.clerestory[0] + S.clerestory[1]) / 2).toFixed(2)
  const lampY = (roofY(7) - F.lamps.drop).toFixed(2), du = (F.lamps.u[1]! - F.lamps.u[0]!).toFixed(2), dv = (F.lamps.v[1]! - F.lamps.v[0]!).toFixed(2)
  m.onBeforeCompile=shader=>{
    shader.uniforms.hallDay={value:dim ? 0 : 1}
    shader.vertexShader='varying vec3 vCourt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCourt=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 vCourt; uniform float hallDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p = vec2((vMapUv.x-.5)*32.,(.5-vMapUv.y)*20.);
      vec3 ray = normalize(vCourt-cameraPosition);
      vec2 d = ray.xz;
      float grain = texture2D(map,fract(vMapUv*vec2(2.4,3.8))).g;
      float scratch = fract(52.982 * fract(dot(floor(p*vec2(38.,64.)),vec2(.06711,.005837))));
      float wobble = (grain-.16)*.85+(scratch-.5)*.24;
      vec2 wall = (vec2(${wallU},${wallV})-sign(d)*p)/max(abs(d),vec2(.001));
      float dist = min(wall.x,wall.y);
      vec2 hit = p+dist*d;
      float h = -ray.y*dist + wobble*2.;
      float along = wall.x<wall.y ? hit.y : hit.x;
      float bars = .52+.48*smoothstep(.02,.14,abs(fract(along*.82)-.5));
      float gleam = exp(-1.6*pow(abs(h-${glow}),2.))*bars;
      vec2 lamps = p+d*(${lampY}/max(.02,-ray.y));
      vec2 gap = mod(lamps+vec2(${du}/2.,${dv}/2.),vec2(${du},${dv}))-vec2(${du}/2.,${dv}/2.);
      gap += vec2(wobble,wobble*2.);
      float spark = exp(-dot(gap,gap)*1.5)*step(abs(lamps.x),17.)*step(abs(lamps.y),11.);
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

/** B 00:00's view from the supporter's seat (fit_seat.py): the eye on the seat's tread, yaw/pitch/FOV fitted at 16:9.
 *  A portrait screen keeps the seat and the eye, turns a little toward the near basket and opens the lens; it never
 *  moves the seat or flattens the hall. Returned in the bowl's frame (u, y above the floor, v). */
export function seatView(aspect: number) {
  const sb = seatBowl(), portrait = aspect < 0.88
  const yaw = SEAT_VIEW.yaw + (portrait ? 0.16 : 0), pitch = SEAT_VIEW.pitch - (portrait ? 0.05 : 0)
  // keep B's horizontal field on a wide screen; on a tall one open the vertical field only as far as is undistorted
  const hfov = 2 * Math.atan(Math.tan(SEAT_VIEW.vfov * pi / 360) * SEAT_VIEW.aspect)
  const fit = 2 * Math.atan(Math.tan(hfov / 2) / aspect) * 180 / pi
  const fov = portrait ? Math.min(78, Math.max(SEAT_VIEW.vfov + 18, fit * 0.62)) : Math.min(SEAT_VIEW.vfov * 1.25, Math.max(SEAT_VIEW.vfov, fit))
  const eye: V = [sb.u, sb.y + SEAT.eye, sb.v]
  const dir: V = [-Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.sin(yaw) * Math.cos(pitch)]
  return {eye, dir, fov}
}

/** Local coordinates in metres, origin at the centre circle. */
export function hallCamera(cam: T.PerspectiveCamera, plan: HallPlan, shot: HallShot, turn = 0, tilt = 0) {
  const portrait = cam.aspect < 0.88
  const at = (p: V) => { const w = bowlToWorld(plan, p[0], p[2]); return new T.Vector3(w.x,HALL.y+p[1],w.z) }
  if (shot === 'bank') {
    const s = seatView(cam.aspect)
    cam.position.copy(at(s.eye)); cam.lookAt(at([s.eye[0] + s.dir[0], s.eye[1] + s.dir[1], s.eye[2] + s.dir[2]]))
    cam.rotateY(turn); cam.rotateX(tilt); cam.fov = s.fov; cam.near = 0.05; cam.updateProjectionMatrix(); return
  }
  const shots: Record<Exclude<HallShot, 'bank'>, [V,V,number]> = {
    baseline: [[-14.68,1.52,5.75],[-4.8,2.3,-1.7],63],
    // from the corridor's way in under E2 (owner, 17.12.2026: the way in is under the basket's stand)
    door: [[-16.6,1.62,0],[-4,1.3,0],63],
    chairs: [[-5.7,1.48,-5.64],[-10,1.42,-8.52],62],
    desk: [[4.13,1.87,-7.23],[5.24,.98,-8.43],66],
    shirts: [[5.68,2.38,-6.83],[5.15,1.04,-8.4],64],
    memory: [[12.8,1.24,-6.84],[-6.3,2.68,3.45],61],
  }
  const [a,b,fov] = shots[shot]
  cam.position.copy(at(a)); cam.lookAt(at(b))
  cam.rotateY(turn); cam.rotateX(tilt)
  cam.fov = portrait ? fov+21 : fov; cam.near = 0.05; cam.updateProjectionMatrix()
}

/** One draw per solid shape. Baked vertex lighting also works in rooms outside the street shadow map.
 *  `asset`: the Blender building; when given, the code-drawn building is skipped and only the skin is drawn. */
export function buildHall(plan: HallPlan, kit: HallKit, frame: HallFrame, original: boolean, lite: boolean, asset?: HallAsset | null) {
  const group = new T.Group(), owned = new Set<Resource>()
  group.name = asset ? 'hall-bowl-ussishkin' : 'hall-bowl-code'
  const keep = <A extends Resource>(r:A) => { owned.add(r); return r }
  const {era,packed,memory} = hallMood(frame,original)
  const dim=memory || (frame.night && !packed) || frame.shot==='chairs'
  const {ink,paper} = kit, metal = '#292a31', bone = '#ebe5d7'
  const mix = (colour: string, f: number) => new T.Color(colour).multiplyScalar(f)
  const historic = original && era >= 1998 && era <= 2006
  // the skin's paint for the steel: the hall's own red for Hapoel's years, the club's ink darkened for everyone else
  const steel = historic ? new T.Color(dim ? "#62232b" : "#ac252f") : mix(ink,.3).lerp(new T.Color('#403c3a'),.31), bright = mix(ink,.56)
  const C = hallCentre(plan)
  group.position.set(C.x,HALL.y,C.z); group.rotation.y = plan.bowl.turn
  let seed = 120780
  const rnd = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed / 4294967296 }
  type Pieces = Partial<Record<Shape, [T.Matrix4,T.Color][]>>
  // 0 still pieces; 1-3 the crowd's three beats; 4-6 the same beats for the near rows' cheap figures (they give way to real
  // bodies, standPeople.ts); 7 the players' cheap figures (the same)
  const groups: Pieces[] = [{},{},{},{},{},{},{},{}]
  let parts = groups[0]!
  const vec = (v: V) => new T.Vector3(...v)
  const add = (shape: Shape, pos: V, size: V, col: T.ColorRepresentation, rot = new T.Quaternion()) => {
    const batch = parts[shape] ??= []
    batch.push([new T.Matrix4().compose(vec(pos),rot,vec(size)), new T.Color(col)])
  }
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,col:T.ColorRepresentation,rx=0,ry=0,rz=0) =>
    add('box',[x,y,z],[w,h,d],col,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)))
  /** an axis box from its bounds (u0..u1, y0..y1, v0..v1) */
  const span = (u0:number,u1:number,y0:number,y1:number,v0:number,v1:number,col:T.ColorRepresentation) =>
    box((u0+u1)/2,(y0+y1)/2,(v0+v1)/2,Math.abs(u1-u0),Math.abs(y1-y0),Math.abs(v1-v0),col)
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
  const glass=material({color:'#c7e4ea',transparent:true,opacity:.175,depthWrite:false,side:T.DoubleSide})
  const halo=texture(cloth(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fffaf2ec');g.addColorStop(.15,'#ffe9d65e');g.addColorStop(.5,'#ffe2cc14');g.addColorStop(1,'#fff2e800')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  }))

  /* ================= THE BUILDING (code-drawn only when the Blender building is not here) ================= */
  if (asset) {
    // the shared building: paint the skin's steel, the hour on the clerestory, the dim of memory and empty nights
    for (const [name, m] of asset.materials) {
      if (name === 'steel') (m as T.MeshBasicMaterial).color.copy(steel)
      else if (name === 'window') (m as T.MeshBasicMaterial).color.set(frame.night ? (packed ? '#1d2027' : '#2a2e38') : dim ? '#8a90a0' : '#f4f6f2')
      else if (name === 'glass' || name === 'billboard' || name === 'exterior') continue
      else (m as T.MeshBasicMaterial).color.set(dim ? '#7a8296' : packed ? '#ffffff' : '#f1ece6')
    }
    group.add(asset.interior)
  } else {
    building()
  }

  function building() {
    const lining=material({map:texture(renderWall(122)),color:dim?'#484f61':'#eee7e2'})
    const tin=material({map:texture(cloth(512,256,c=>{
      for(let i=0;i<512;i+=5){
        const v=Math.floor(55+rnd()*14)
        c.fillStyle='rgb('+v+','+(v+(historic?32:9))+','+(v+(historic?19:4))+')';c.fillRect(i,0,5,256)
        c.fillStyle='#ffffff25';c.fillRect(i,0,1,256);c.fillStyle='#00000060';c.fillRect(i+4,0,1,256)
      }
    })),color:dim?'#576074':'#ffffff'})
    const glazing=material({color:frame.night?'#22252e':dim?'#7d8394':'#f4f6f2'})
    const E2=S.endE2, E1=S.endE1, VU=S.upperV, len=E1-E2, mid=(E1+E2)/2
    // the floor slab round the print
    span(E2,E1,-.16,-.02,-VU,VU,'#3a3532')
    // the long upper walls (green ribs) with the clerestory strip; the end walls white below, green above (A 03:27-03:41)
    for (const s of [-1,1]) {
      panel(tin,[mid,(S.clerestory[0])/2,s*(VU-.02)],len,S.clerestory[0],s<0?0:pi)
      panel(glazing,[mid,(S.clerestory[0]+S.clerestory[1])/2,s*(VU-.03)],len,S.clerestory[1]-S.clerestory[0],s<0?0:pi)
      panel(tin,[mid,(S.clerestory[1]+S.upper)/2,s*(VU-.02)],len,S.upper-S.clerestory[1],s<0?0:pi)
    }
    for (const [u,ry,y0] of [[E1-.02,-pi/2,0],[E2+.02,pi/2,S.corridorTop]] as const) {
      panel(lining,[u,(y0+S.white)/2,0],2*VU,S.white-y0,ry)
      panel(tin,[u,(S.white+S.clerestory[0])/2,0],2*VU,S.clerestory[0]-S.white,ry)
      panel(glazing,[u,(S.clerestory[0]+S.clerestory[1])/2,0],2*VU,S.clerestory[1]-S.clerestory[0],ry)
      panel(tin,[u,(S.clerestory[1]+S.upper)/2,0],2*VU,S.upper-S.clerestory[1],ry)
    }
    // the corridor's wall under E2, open at the way in
    const tun = plan.bowl.stands.find(b => b.face === 'x0')!.tunnel ?? HALL.aisle
    for (const [a,b] of [[-VU,-tun],[tun,VU]] as const) span(E2-.15,E2,0,S.corridorTop,a,b,'#d9d2c4')
    // the roof's underside, pale, on darker purlins, both slopes rising to the ridge
    const pitch = Math.atan2(S.ridge-S.upper,VU), slope = VU/Math.cos(pitch)
    for (const s of [-1,1]) {
      box(mid,(S.upper+S.ridge)/2+.06,s*VU/2,len,.1,slope,dim?'#55565b':'#d6d4cf',s*pitch)
      for (let k=1;k<12;k++) { const v=s*VU*k/12; span(E2,E1,roofY(v)-.2,roofY(v)-.02,v-.05,v+.05,'#77736f') }
    }
    // red steel portal frames, the end posts
    for (const u of S.frames) for (const s of [-1,1]) {
      const vc=s*(VU-.18)
      span(u-.14,u+.14,0,S.upper-.3,vc-.16,vc+.16,steel)
      rod([u,S.upper-.55,vc],[u,S.ridge-.55,0],.4,steel,true)
    }
    for (const v of [-VU+.2,-6,6,VU-.2]) { span(E1-.36,E1-.08,0,S.upper,v-.14,v+.14,steel); span(E2+.08,E2+.36,S.corridorTop,S.upper,v-.14,v+.14,steel) }
    // terraces: risers and treads with each bank's own pitch, the aisles darker, the S2 landing, the red diagonal ends
    for (const st of plan.bowl.stands) terrace(st)
    // courtside: S2's divided transparent screen (C 13:00, 14:00, 20:30), S1's and E2's boards' frames
    const sc = F.screenS2, n = Math.round((sc.u1-sc.u0)/sc.panel)
    panel(glass,[(sc.u0+sc.u1)/2,(sc.h+.12)/2,sc.v],sc.u1-sc.u0,sc.h-.12,0)
    for (let i=0;i<=n;i++) span(sc.u0+(sc.u1-sc.u0)*i/n-.03,sc.u0+(sc.u1-sc.u0)*i/n+.03,0,sc.h+.05,sc.v-.03,sc.v+.03,steel)
    span(sc.u0,sc.u1,sc.h,sc.h+.06,sc.v-.04,sc.v+.04,steel)
    // the baskets' frames: E1 off the wall on a post and arms, E2 hung from the roof steel (traced separately)
    const bd = F.board
    for (const rim of F.rims) {
      const s = rim.u>0?1:-1, x = rim.u+s*.375
      panel(glass,[x,bd.bottom+bd.h/2,0],bd.w,bd.h,-s*pi/2)
      if (rim.mount==='wall') {
        const post=E1-.55
        span(post-.14,post+.14,0,4.7,-.16,.16,steel)
        for (const v of [-.5,.5]) { rod([post,3.1,v],[x,3.1,v],.09,steel,true); rod([post,4.55,v],[x,3.75,v],.09,steel,true) }
      } else {
        const top=roofY(0)-.6
        for (const v of [-.55,.55]) { rod([x,bd.bottom+bd.h+.2,v],[x-1.9,top,v],.11,steel,true); rod([x,bd.bottom+.1,v],[x-1.9,top,v],.09,steel,true); rod([x,bd.bottom+.1,v],[F.boardsE2.u-.3,0,v*2.2],.09,steel,true) }
      }
      for (const [w,h,bottom] of [[bd.w,bd.h,bd.bottom],[.59,.45,bd.bottom+.09]] as const) for (const d of [-1,1]) {
        box(x,bottom+h/2,d*w/2,.055,h,.049,bright); box(x,bottom+h*(d+1)/2,0,.055,.049,w,bone)
      }
    }
    // the lamps' housings and the clocks' boxes
    for (const u of F.lamps.u) for (const v of F.lamps.v) {
      const y=roofY(v)-F.lamps.drop
      rod([u,y+.3,v],[u,roofY(v)-.15,v],.035,metal)
      add('reflector',[u,y+.17,v],[.76,.31,.76],'#928d82')
    }
    span(F.clock.u-F.clock.w/2,F.clock.u+F.clock.w/2,F.clock.y-F.clock.h/2,F.clock.y+F.clock.h/2,-F.clock.w/2,F.clock.w/2,metal)
    for (const s of [-1,1]) rod([s*1.52,F.clock.y+F.clock.h/2,0],[s*1.52,roofY(0)-.2,0],.044,metal)
    span(F.boardB.u-F.boardB.w/2,F.boardB.u+F.boardB.w/2,F.boardB.y-F.boardB.h/2,F.boardB.y+F.boardB.h/2,F.boardB.v-.35,F.boardB.v+.05,metal)
    for (const du of [-1,1]) rod([F.boardB.u+du*F.boardB.w*.35,F.boardB.y+F.boardB.h/2,F.boardB.v-.15],[F.boardB.u+du*F.boardB.w*.35,roofY(F.boardB.v)-.2,F.boardB.v-.15],.05,metal)
    span(F.boardE1.u-.2,E1,F.boardE1.y-F.boardE1.h/2,F.boardE1.y+F.boardE1.h/2,F.boardE1.v-F.boardE1.w/2,F.boardE1.v+F.boardE1.w/2,metal)
    // E1's white doors (A 03:37-03:41)
    for (const v of [-10.6,10.2]) span(E1-.06,E1,0,2.35,v-.9,v+.9,'#d9d6cf')
  }

  /** the bank's own frame: a along it, d from the lip toward the back; returns a bowl point */
  function bankAt(st: BowlStand) {
    const lipV = st.face==='z' ? st.v1 : st.v0, lipU = st.u1
    return (a:number,y:number,d:number):V => st.face==='x0' ? [lipU-d,y,a] : [a,y,st.face==='z' ? lipV-d : lipV+d]
  }
  function terrace(st: BowlStand) {
    const at = bankAt(st), axis = st.face==='x0' ? pi/2 : 0, end = st.face==='x0'
    const a0 = end ? st.v0 : st.u0, a1 = end ? st.v1 : st.u1
    const spans: [number,number][] = st.tunnel ? [[a0,st.aisles[0]!-st.tunnel],[st.aisles[0]!+st.tunnel,a1]] : [[a0,a1]]
    let prevD = 0, prevH = 0
    for (let r=0;r<st.rows;r++) {
      const h=rowHeight(st,r), d=rowDepth(st,r), d0=d-st.tread
      for (const [b0,b1] of spans) {
        const am=(b0+b1)/2, w=b1-b0
        if (st.landing && r===st.landing.after) box(...at(am,prevH/2,(prevD+d0)/2),end?d0-prevD:w,prevH,end?w:d0-prevD,'#8f8984',0,axis)
        box(...at(am,h/2,(d0+d)/2),end?st.tread:w,h,end?w:st.tread,r%2?'#6d6763':'#78716c',0,axis)
        box(...at(am,h+.003,d0+.03),end?.06:w,.012,end?w:.06,'#b2aca3',0,axis)
      }
      if (!st.tunnel) for (const m of st.aisles) box(...at(m,h+.006,(d0+d)/2),end?st.tread:HALL.aisle*2,.012,end?HALL.aisle*2:st.tread,'#3d3a3b',0,axis)
      prevD=d; prevH=h
    }
    // the broad red diagonal on each end (A 03:27, 03:41, 03:51)
    const top=standTop(st), depth=rowDepth(st,st.rows-1)
    for (const a of [a0,a1]) rod(at(a,.55,0),at(a,top+.55,depth),.36,steel,true)
    if (st.landing) { const ld=st.landing.after*st.tread+.05, lh=st.landing.after*st.rise
      for (const [b0,b1] of spans) rod(at(b0,lh+.95,ld),at(b1,lh+.95,ld),.05,steel,true) }
    if (st.id==='far') rod(at(a0,.45,-.06),at(a1,.45,-.06),.9,steel,true)  // S2's low red front wall (A 03:29)
  }

  /* ================= THE SKIN (always: the club's seats, floor, boards, flags; the crowd; the clocks' faces) ================= */
  // Old parquet, brushed advertising paint and the local identity, with a monogram until approved art loads.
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
  // lit lenses under the lamps (the housings are the building's)
  const glow=keep(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,opacity:dim?.42:.66,depthWrite:false,fog:false}))
  F.lamps.u.forEach((u,i) => F.lamps.v.forEach((v,j) => {
    const y=roofY(v)-F.lamps.drop, lit=!dim || ((i+j)%2===0)
    add('lens',[u,y,v],[.79,.055,.79],'#514f4a')
    add('lens',[u,y-.044,v],[.695,.055,.695],lit?'#fffef3':'#777774')
    if(lit && !lite){ const flare=new T.Sprite(glow); flare.position.set(u,y-.09,v); flare.scale.set(1.86,1.86,1); group.add(flare) }
  }))
  const word = (title:string,inv=false)=>material({map:texture(banner(kit,title,inv,rnd)),side:T.DoubleSide})
  const name=word(kit.name.toUpperCase()), mono=word(kit.initials.split('').join('   '),true)
  const place=original && era>=1980 && era<=2006 ? word('USSISHKIN',true) : mono
  // An unplayed clock (no invented match result).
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
  // the square clock over the centre circle (owner, 17.12.2026), read from every bank; B's red-digit board over S2; E1's wall board
  const cw = F.clock.w/2+.002
  for (const s of [-1,1]) { panel(board,[F.clock.u,F.clock.y,s*cw],F.clock.w-.1,F.clock.h-.12,s>0?0:pi); panel(board,[F.clock.u+s*cw,F.clock.y,0],F.clock.w-.1,F.clock.h-.12,s*pi/2) }
  panel(board,[F.boardB.u,F.boardB.y,F.boardB.v+.06],F.boardB.w-.12,F.boardB.h-.12,0)
  panel(board,[F.boardE1.u-.21,F.boardE1.y,F.boardE1.v],F.boardE1.w-.1,F.boardE1.h-.1,-pi/2)
  // E1 (A 03:37-03:41): the big panel beside the basket and the blue panels beyond it, the flags high on the green wall;
  // the hall's name or the club's monogram where the sponsors were. Same planes and colours, no brand on them.
  const E1 = S.endE1 - .03
  panel(place,[E1,1.58,-1.2],4.22,1.62,-pi/2)
  for (const s of [-1,1]) panel(mono,[E1,S.white+.75,s*4.2],3.03,1.07,-pi/2)
  if (historic) {
    box(E1,1.45,3.8,.04,1.9,3.6,'#c0222c'); box(E1-.01,1.45,3.8,.03,.86,2.3,'#f3efe6'); box(E1-.02,1.45,3.8,.03,.6,1.9,'#c0222c')
    for (const z of [6.2,7.45]) box(E1,1.45,z,.04,1.9,1.15,'#2f6db0')
    for (const z of [-9.5,10.5]) { box(E1-.01,S.white+1.3,z,.02,1.25,1.3,'#f6f6f4'); for (const dy of [-.45,.45]) box(E1-.02,S.white+1.3+dy,z,.02,.13,1.3,'#1d4fa0') }
  }
  // the courtside boards: S1's low boards (A 03:45-03:51: the club's own words), E2's alternating panels (A 03:55)
  { const b = F.boardsS1, n = Math.ceil((b.u1-b.u0)/4.6), w=(b.u1-b.u0)/n
    for (let j=0;j<n;j++) { const u=b.u0+w*(j+.5); if (historic || (packed && j%2===0)) panel(j%2?name:mono,[u,b.h/2,b.v-.07],w-.06,b.h-.1,pi); else box(u,b.h/2,b.v-.06,w-.06,b.h-.08,.04,j%3===0?bright:'#d8cfc0') } }
  { const b = F.boardsE2, n = 6, w = (b.v1-b.v0)/n
    for (let j=0;j<n;j++) { const v=b.v0+w*(j+.5); if (Math.abs(v)<1.1) continue
      if (historic) box(b.u+.09,b.h/2,v,.04,b.h-.06,w-.06,j%2?'#2f6db0':'#f3efe6'); else panel(j%2?name:mono,[b.u+.1,b.h/2,v],w-.06,b.h-.1,pi/2) } }
  // banners high on the long walls (A 00:45: red banners on the green ribs), above the banks' top rows
  for (const s of [-1,1]) for (const u of [-10.5,8.5]) {
    const y = S.clerestory[0]-.75
    rod([u-2,y+.6,s*(S.upperV-.1)],[u+2,y+.6,s*(S.upperV-.1)],.038,metal)
    panel(packed||historic?name:mono,[u,y,s*(S.upperV-.12)],3.84,1.14,s<0?0:pi)
  }
  // the corridor behind E2 (owner, 17.12.2026): the burger-and-beer kiosk by S2's way in, the toilets by S1's
  { const k = plan.bowl.kiosk, wc = plan.bowl.toilets
    for (const v of [-9, -3, 3, 9]) box(S.gable+.4, S.corridorTop-.1, v, .06, .05, 1.2, dim ? '#77736a' : '#f4f8f6')
    const ku = (k.u0 + k.u1) / 2, kv = (k.v0 + k.v1) / 2, kw = k.v1 - k.v0
    box(ku, .55, kv, k.u1 - k.u0, 1.1, kw, '#7a2a2a'); box(ku + .05, 1.12, kv, k.u1 - k.u0 + .18, .05, kw + .1, '#c9c2b4')
    box(k.u0 + .05, 1.7, kv, .08, 1.2, kw, '#3a3a3e'); box(k.u0 + .1, 1.7, kv - kw * .2, .02, .5, .5, '#e6eef0')
    const menu = material({map: texture(cloth(256, 128, c => { c.fillStyle = '#20232b'; c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#c98a5c'; c.beginPath(); c.ellipse(64, 50, 36, 16, 0, Math.PI, 0); c.fill(); c.fillStyle = '#7a3b1e'; c.fillRect(28, 56, 72, 10); c.fillStyle = '#4f8a3c'; c.fillRect(30, 52, 68, 4); c.fillStyle = '#c98a5c'; c.fillRect(30, 68, 68, 12)
      c.fillStyle = '#b8682a'; c.fillRect(160, 30, 42, 60); c.fillStyle = '#f6f2e6'; c.fillRect(160, 24, 42, 12); c.strokeStyle = '#f6f2e6'; c.lineWidth = 4; c.strokeRect(160, 24, 42, 66) }))})
    panel(menu, [k.u0 + .14, 2.1, kv], kw * .9, kw * .45, pi / 2)
    for (const dv of [-.45, .45]) placeProp(group, 'stool', {x: k.u1 + .45, y: 0, z: kv + dv, turn: dv * 2, h: .62})
    for (const [dy, dv] of [[0, -.3], [.26, -.28], [0, .32]] as const) placeProp(group, 'crate', {x: k.u0 + .35, y: dy, z: kv + dv, face: 'x+', h: .25, tint: '#8a2f2f', tintK: .55})
    placeProp(group, 'a-board', {x: k.u1 + 1.3, y: 0, z: kv + kw * .55, face: 'x+', turn: .5, h: 1.1})
    const wu = (wc.u0 + wc.u1) / 2, wv = (wc.v0 + wc.v1) / 2
    box(wu, 1.3, wv, wc.u1 - wc.u0, 2.6, wc.v1 - wc.v0, '#cfd6d4'); box(wc.u1 + .01, 1.05, wv, .03, 2.1, .9, '#4a6a7a')
    const sign = material({map: texture(cloth(128, 64, c => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#2b3a4a'
      for (const x of [36, 92]) { c.beginPath(); c.arc(x, 14, 7, 0, 7); c.fill(); x === 36 ? c.fillRect(x - 7, 23, 14, 30) : (c.beginPath(), c.moveTo(x, 22), c.lineTo(x - 12, 54), c.lineTo(x + 12, 54), c.fill()) } }))})
    panel(sign, [wc.u1 + .03, 2.3, wv], .5, .25, pi / 2) }

  // seats and people, bank by bank: each bank's own pitch, its aisles, S2's cross-aisle, E2's way in
  const shade=['#201b1a','#57382e','#341d18','#171719']
  const skin=['#db936b','#ac6747','#f2b88e','#8f5942','#683f34']
  const sb = seatBowl()
  // the supporters round the seat the lens is in (in front of it: toward −u and −v), nearest first, become real bodies
  const spots: StandSpot[] = [], nearCap = (lite ? STAND_TIERS.lite : STAND_TIERS.desk), nearN = nearCap.full + nearCap.lod
  const nearOf = (st: BowlStand, a: number, y: number, d: number) => st.id === SEAT.stand && a < sb.u + 1.2 && st.v0 + d < sb.v + 1.2 ? Math.hypot(a - sb.u, y - sb.y, st.v0 + d - sb.v) : Infinity
  const wanted = new Set<string>()
  if (packed) {
    const all: {k: string; d: number}[] = []
    for (const st of plan.bowl.stands) { if (st.id !== SEAT.stand) continue
      for (let r=0;r<st.rows-1;r++) { const y=rowHeight(st,r), d=rowDepth(st,r)-st.tread*.55
        for (let a=st.u0+.35;a<st.u1-.3;a+=.5) { const dd = nearOf(st,a,y,d); if (dd < 9) all.push({k: st.id+':'+r+':'+a.toFixed(2), d: dd}) } } }
    all.sort((x,y) => x.d - y.d).slice(0, Math.round(nearN * 1.25)).forEach(x => wanted.add(x.k))
  }
  for (const st of plan.bowl.stands) {
    const at = bankAt(st), end = st.face==='x0', axis = end ? pi/2 : st.face==='near' ? pi : 0
    const a0 = end ? st.v0 : st.u0, a1 = end ? st.v1 : st.u1
    const blocked = (a:number) => st.tunnel ? Math.abs(a-st.aisles[0]!)<st.tunnel+.25 : st.aisles.some(m => Math.abs(a-m)<HALL.aisle+.25)
    for (let r=0;r<st.rows-(end?0:1);r++) {
      const y=rowHeight(st,r), d=rowDepth(st,r)-st.tread*.55
      let k=0
      for (let a=a0+.35;a<a1-.3;a+=.5,k++) {
        if (blocked(a)) continue
        let colour: string
        if (era < 1998) colour = '#766253'
        else if (st.id==='near') colour = historic ? (((k+r)%6)<2 ? '#244d91' : (k+r)%2 ? '#b92532' : '#6f7178') : ((k+2*r)%5<2 ? '#242e3b' : ink)
        else if (st.id==='far') colour = (r>=7 && a>-12 && a<-2) ? '#2b2c31' : '#e2dac7'
        else colour = historic ? '#b92532' : ink
        const tone=mix(colour,packed||dim ? .49+rnd()*.44 : .74+rnd()*.32)
        add(lite||packed?'box':'seat',at(a,y+.365,d+.205),[.441,.367,.067],tone,new T.Quaternion().setFromEuler(new T.Euler(-.15,axis,0,'YXZ')))
        box(...at(a,y+.19,d),.438,.08,.4,tone,0,axis)
        if(!lite && !packed) box(...at(a,y+.503,d+.18),.245,.016,.026,'#a19387',0,axis)
        if(!packed || rnd() < (end?.76:lite?.27:.077)) continue
        // keep the supporter's seat and its sightline clear (B 00:00)
        if (st.id===SEAT.stand && Math.abs(a-sb.u)<1.6 && Math.abs(fromLip(st,a,st.face==='near'?st.v0+d:st.v1-d)-fromLip(st,sb.u,sb.v))<1.4) continue
        const beat=1+(Math.floor((a+20)/2)+r)%3
        const seated=st.id!=='near' || end
        const near = !seated && wanted.has(st.id+':'+r+':'+a.toFixed(2)) && spots.length < nearN
        parts=groups[near ? beat+3 : beat]!
        const tall=.84+rnd()*.23, y0=y+(seated?-.36:r===0?-.09:0)
        const light=.61+rnd()*.47
        const face=mix(skin[Math.floor(rnd()*skin.length)]!,light)
        const shirt=mix(rnd()<.64?ink:rnd()<.58?paper:'#30292c',light)
        const lean=(rnd()-.5)*.11
        box(...at(a,y0+.47,d-.12),.31,.81,.24,mix('#272533',light),0,axis)
        const shoulder=y0+1.29*tall
        add('bell',at(a,shoulder-.24,d+lean-.12),[.45,.67,.35],shirt)
        if (!lite) add('head',at(a,shoulder-.044,d+lean-.12),[.452,.23,.327],shirt)
        add('head',at(a,shoulder+.23,d+lean-.16),[.251,.32,.27],face)
        add('head',at(a,shoulder+.32,d+lean-.144),[.264,.205,.28],shade[Math.floor(rnd()*shade.length)]!)
        const card = !seated && era>1993 && rnd() < .43 && r>0
        const up = card || (!seated && rnd()>.58)
        const high = shoulder+.6+rnd()*.12
        for(const j of [-1,1]) {
          const hand=at(a+j*(up?.22:.16),up?high:shoulder-.36,d-.3)
          const elbow=at(a+.216*j,up?shoulder+.31:shoulder-.24,d-.17)
          rod(at(a+.155*j,shoulder,d-.12),elbow,.121,shirt,true)
          rod(elbow,hand,.087,face,true)
          if (!lite) add('head',hand,[.115,.13,.119],face)
        }
        if(card) box(...at(a,high+.075,d-.34),.49,.355,.023,mix(r===3||r===4?paper:ink,light),.07,axis,(rnd()-.5)*.26)
        if (near) { const f=at(a,y0+.02,d-.1), tone=new T.Color(shirt); spots.push({x:f[0],y:f[1],z:f[2],yaw:axis,up,shirt:tone,trim:tone.clone().multiplyScalar(.62),d:nearOf(st,a,y,d),beat,scale:tall*.93}) }
        parts=groups[0]!
      }
    }
  }

  // red/white pennants near the roof line along both banks (A 03:45-03:53; B 00:00), only on a full night
  if(packed) for (const side of [-1,1]) {
    const v = side*(S.upperV-3.2), u0 = S.endE2+.4
    const cord=(i:number):V=>[u0+i*.48,S.clerestory[0]-.2-.35*Math.sin(pi*(i%16)/16),v]
    for(let j=0;j<74;j++) {
      const a=cord(j), b=cord(j+1)
      rod(a,b,.017,metal,true)
      box(a[0]+.24,a[1]-.2,a[2],.32,.38,.02,j%2?ink:paper,(rnd()-.5)*.4,.14,(b[1]-a[1])*1.9)
    }
  }

  const clock=material({map:texture(cloth(256,192,c=>{
    c.fillStyle='#100e0e'; c.fillRect(0,0,256,192)
    c.font='bold 165px monospace';c.textAlign='center';c.shadowColor='#ea572c';c.shadowBlur=14
    c.fillStyle='#ff613b'; c.fillText(packed && !memory?(era<2000?'30':'24'):'– –',128,154)
  }))})
  for (const rim of F.rims) {
    const s = rim.u>0?1:-1, x = rim.u+s*.375
    box(x,2.925,0,.113,.1,1.86,ink)
    box(x-.104*s,3.05,0,.23,.055,.16,'#c64421')
    if(era>=1984) { box(x,4.41,0,.18,.66,.84,metal); panel(clock,[x-.1*s,4.41,0],.77,.57,-s*pi/2) }
    add('rim',[rim.u,F.rimY,0],[1,1,1],'#ff5622')
    const net=(j:number,k:number):V=>[rim.u+Math.cos(j*pi/6)*(.226-.023*k),F.rimY-.091*k,Math.sin(j*pi/6)*(.226-.023*k)]
    for(let k=0;k<5;k++) for(let j=0;j<12;j++) for(const d of [-.5,.5])
      rod(net(j+k/2,k),net(j+k/2+d,k+1),.01,bone,true)
  }
  // The red-framed angled shelter over the team benches in front of S2's screen (C 05:30), white plastic chairs.
  for(const s of [-1,1]) {
    const x=-.6+5.6*s, v0=-8.45
    box(x,.41,v0,5.75,.12,.43,steel)
    for(let j=-5;j<=5;j++) {
      box(x+j*.5,.71,v0-.23,.47,.51,.072,bone,-.125)
      box(x+j*.5,.49,v0+.05,.47,.083,.46,bone)
      if(j%2===0) box(x+j*.5,.21,v0,.075,.42,.26,metal)
    }
    for (const j of [-3,-1,1,3]) { rod([x+j,0,v0-.37],[x+j,2.22,v0-.37],.049,bright); rod([x+j,2.22,v0-.37],[x+j,2.01,v0+.82],.049,bright) }
    panel(glass,[x,2.116,v0+.23],6,1.22,0,-1.397)
    box(x,2.01,v0+.82,6.1,.062,.047,bright)
  }
  if (frame.shot==='chairs'||frame.shot==='shirts'||frame.shot==='desk') {
    for(let i=0;i<6;i++) for(let j=0;j<(i%3===0?1:5);j++) {
      const x=-7.65-i*.65,h=.46+j*.126,z=-8.24+j*.045
      box(x,h,z,.48,.088,.44,ink); box(x,h+.31,z-.19,.48,.48,.087,ink,-.097)
      for (const side of [-.19,.19]) for (const d of [-1,1])
        rod([x+side,h-.447,z+d*.234],[x+side,h,z+d*.145],.03,'#a8a8aa')
    }
    box(5.1,.84,-8.35,3.8,.112,1.08,'#9b7955')
    for (const x of [3.45,6.75]) for(const z of [-8,-8.7]) box(x,.42,z,.072,.84,.072,metal)
    if(frame.shot==='shirts') {
      // Four numbered stacks of four, with the collar, piping and cloth folds on the top jersey.
      for(let j=0;j<16;j++) {
        const x=3.72+Math.floor(j/4)*.917+.04*(rnd()-.5),y=.933+j%4*.063
        box(x,y,-8.35,.61,.06,.64,j%2?bright:ink,0,(rnd()-.5)*.064)
        if (j%4!==3) continue
        const jersey = texture(cloth(384,384,c=>{
          c.fillStyle=ink;c.fillRect(0,0,384,384)
          for(let k=0;k<950;k++){ c.fillStyle=k%2?'#fff5ea10':'#26081316'; c.fillRect(rnd()*384,rnd()*384,1.5,rnd()*133) }
          for(const k of [14,23,361,370]){c.fillStyle=paper;c.fillRect(k,0,4,384)}
          c.fillStyle='#221d19';c.beginPath();c.arc(192,-12,88,0,pi);c.fill()
          c.strokeStyle=paper;c.lineWidth=13;c.stroke()
          c.textAlign='center';c.font='900 43px Arial';c.fillStyle=paper;c.fillText(kit.initials,192,132,260)
          c.font='900 222px Arial';c.fillText(String(j+1),192,337)
        }))
        panel(material({map:jersey}),[x,y+.032,-8.35],.61,.64,0,-pi/2)
      }
    } else {
      for (let j=0;j<3;j++) {
        box(5+j*.41,.904,-8.34,.32,.012,.42,bone)
        for(let i=0;i<7;i++) box(5+j*.41,.912,-8.45+.023*i,.241,.004,.005,metal)
      }
      box(4.41,1.03,-8.51,.27,.25,.26,steel)
      add('pipe',[4.41,1.17,-8.51],[.19,.06,.19],ink)
      const key=new T.Mesh(keep(new T.TorusGeometry(.051,.007,6,24)),material({color:'#ded8bf'}))
      key.rotation.x=pi/2;key.position.set(6,.914,-8.4);group.add(key)
      box(6.104,.913,-8.4,.15,.014,.026,bone)
      rod([4.61,.91,-8.39],[4.77,.91,-8.25],.022,metal)
    }
  }
  // Stage a free throw only in the seated cut, never in the walkable lane.
  const practice=packed && frame.shot==='bank'
  const players=[[-8.2,0],[-10.9,3.35],[-11.2,-3.22],[-7.05,-4.21],[-4.67,3.72],
      [-9.72,3.26],[-10.01,-3.23],[-3.72,-2.16],[-1.27,1.79],[2.67,-3.4]] as const
  if(practice){
    parts=groups[7]!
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
    parts=groups[0]!
  }
  const geo = {
    reflector:()=>new T.CylinderGeometry(.16,.5,1,lite?12:24),
    lens:()=>new T.CylinderGeometry(.5,.485,1,lite?12:24),
    seat:shellSeat,box:()=>new T.BoxGeometry(), head:()=>new T.IcosahedronGeometry(.5,0),
    pipe:()=>new T.CylinderGeometry(.5,.5,1,lite?6:10), bell:()=>new T.CylinderGeometry(.315,.5,1,lite?7:9),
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
  // Batch repeated signs and panels, leaving the ball and its contact patch independent.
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
  for(const x of [-6.2,5.0]) panel(contact,[x,.034,-8.45],9,2,0,-pi/2)
  if (frame.shot==='chairs'||frame.shot==='shirts'||frame.shot==='desk') {
    for(let i=0;i<6;i++)panel(contact,[-7.65-i*.65,.024,-8.24],1.55,1.62,0,-pi/2)
    panel(contact,[5.1,.024,-8.35],6,2.4,0,-pi/2)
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
    if(packed) for(let j=1;j<7;j++) {
      const beat = (t*1.65+((j-1)%3+1)*.14)%1
      sway[j]!.position.y=.115*Math.sin(pi*beat)**2
    }
    const u=t%1,h=bounce?4.905*u*(1-u):0
    ball.position.set(frame.shot==='door'?-.75:-11.65,.14+h,frame.shot==='door'?-8.98:3.72)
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
  spots.sort((x,y)=>x.d-y.d)
  const people = spots.length || practice ? standPeople({spots, lite, sway, keep, court: sway[0],
    done: () => { for (let j=4;j<7;j++) sway[j]!.clear() },
    players: practice ? players.map(([x,z],i)=>({x,z,yaw: x < -9 ? pi/2 : -pi/2, shirt: new T.Color(i<5?ink:paper), trim: new T.Color(i<5?paper:metal), shooter: i===0, scale: .95+(i%4)*.03})) : [],
    playersDone: () => sway[7]!.clear()}) : null
  return {group,animate,dispose(){
    alive=false
    people?.dispose()
    // the shared building is not ours to dispose. The caller builds the next bowl before disposing this one, and that
    // build has already taken the interior into its own group: only let go of it while it is still ours.
    if (asset && asset.interior.parent === group) asset.interior.removeFromParent()
    group.removeFromParent();for(const obj of owned)obj.dispose();owned.clear()
  }}
}

/** the floor height under a bowl point, for the camera's own checks (re-exported for tests) */
export const bankStep = (st: BowlStand, u: number, v: number) => stepAt(st, fromLip(st, u, v))
