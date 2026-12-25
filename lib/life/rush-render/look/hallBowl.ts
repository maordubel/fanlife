import {headFont} from '../../type'
import * as T from 'three'
import {aisleRows, bankSpan, bowlToWorld, e2Inside, e2Outside, fromLip, HALL, HALL_ARROW, HALL_FIXTURES, HALL_LOBBY, HALL_SHELL, hallCentre, lobbyEast, rowDepth, rowHeight, SEAT, SEAT_VIEW, seatBowl, standTop, stepAt, type BowlStand, type HallPlan} from '../../hood/places/hall'
import {HUNG_ADS, S2_BOARDS, S2_BOARD_V} from '../../hood/places/hallAds'
import {hallSeats, type HallSeat, type SeatPaint} from '../../hood/places/hallSeats'
import {hallMood, type HallFrame, type HallShot} from '../../hood/places/hallStory'
import {banner, cloth, courtBoard, printFloor, type HallKit} from './hallPrint'
import {adQuads, hangAds} from './hallAdPrint'
import {hangTurning} from './outdoorPrint'
import {boardAds} from '../../outdoorAds'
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
/** the roof's underside along the hall (bowl frame): its ridge crosses the court near halfway (A 03:27, D 0:28) */
export const roofY = (u: number) => S.upper + (S.ridge - S.upper) * (1 - Math.min(1, Math.abs(u - S.ridgeU) / (u > S.ridgeU ? S.endE1 - S.ridgeU : S.ridgeU - S.endE2)))
/** where a lamp cannot hang: over the pale bank's cut corners */
const lampHangs = (u: number, v: number) => v > -9 || (u > -11 && u < 9.5)

/** Analytic reflections from the clerestory and the pendant lamps. No second camera, scene render or framebuffer. */
function varnish(m:T.MeshBasicMaterial,dim:boolean) {
  const wallU = ((S.endE1 - S.endE2) / 2).toFixed(2), wallV = S.upperV.toFixed(2), glow = ((S.clerestory[0] + S.clerestory[1]) / 2).toFixed(2)
  const lampY = F.lamps.y.toFixed(2), du = (F.lamps.u[1]! - F.lamps.u[0]!).toFixed(2), dv = (F.lamps.v[1]! - F.lamps.v[0]!).toFixed(2)
  m.onBeforeCompile=shader=>{
    shader.uniforms.hallDay={value:dim ? 0 : 1}
    shader.vertexShader='varying vec3 vCourt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCourt=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 vCourt; uniform float hallDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p = vec2((vMapUv.x-.5)*32.,(.5-vMapUv.y)*20.);
      vec3 ray = normalize(vCourt-cameraPosition);
      vec2 d = ray.xz;
      // the grain is read off one bare patch of the parquet, mirrored: read off the whole floor it printed ghosts of its signs
      vec2 bare = abs(fract(p*vec2(.19,.23))*2.-1.);
      float grain = texture2D(map,vec2(.581,.34)+bare*vec2(.1,.32)).g;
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
    // out of the way in under E2 and round the boards' end, by the deep bank (D 0:19, A 00:14-00:17), the whole court opening to his left
    door: [[-14.95,1.62,8.55],[-3,1.75,-1.6],63],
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
  const steel = historic ? new T.Color(dim ? '#6a232b' : '#b8252d') : mix(ink,.3).lerp(new T.Color('#403c3a'),.31), bright = mix(ink,.56)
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
  let turned: ReturnType<typeof hangTurning> | null = null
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

  /** a wall between two points (u,v), facing the court */
  function wall(mat:T.MeshBasicMaterial, a:readonly [number,number], b:readonly [number,number], y0:number, y1:number, off=0, from:readonly [number,number]=[0,0]) {
    const mu=(a[0]+b[0])/2, mv=(a[1]+b[1])/2, len=Math.hypot(b[0]-a[0],b[1]-a[1])
    let nu=(b[1]-a[1])/len, nv=-(b[0]-a[0])/len
    if (nu*(from[0]-mu)+nv*(from[1]-mv)<0) { nu=-nu; nv=-nv }
    return panel(mat,[mu+nu*off,(y0+y1)/2,mv+nv*off],len,y1-y0,Math.atan2(nu,nv))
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
    const E2=S.endE2, E1=S.endE1, VU=S.upperV, len=E1-E2, mid=(E1+E2)/2, K=S.cut, IN=S.e2In
    span(E2,E1,-.16,-.02,-VU,VU,'#3a3532')
    // the hall's true outline: white below, green ribs above, each wall's own bright strip under the roof (A 03:27-03:57)
    const face = (a:readonly [number,number], b:readonly [number,number], y0:number, white:number, strip:readonly [number,number], lit=true) => {
      if (white>y0) wall(lining,a,b,y0,white)
      wall(tin,a,b,Math.max(y0,white),strip[0]); wall(lit?glazing:tin,a,b,strip[0],strip[1]); wall(tin,a,b,strip[1],S.ridge)
    }
    face([E1,VU],[K.u0,K.v0],0,S.white,S.strip.e1); face([K.u0,K.v0],[K.u1,K.v1],0,S.white,S.strip.s2)
    face([K.u1,K.v1],IN[3],0,0,S.strip.s2,false); face([E2,VU],[E1,VU],0,0,S.strip.s1)
    face(IN[3],IN[2],0,S.whiteE2,S.strip.e2); face(IN[2],IN[1],S.corridorTop,S.whiteE2,S.strip.e2); face(IN[1],IN[0],S.corridorTop,S.whiteE2,S.strip.e2)
    // the corridor behind E2 (owner, 17.12.2026): its inner wall open at the ways in, its ceiling, the tubes
    const end = plan.bowl.stands.find(b => b.face === 'x0')!, tun = end.tunnel ?? HALL.aisle, back: [number,number] = [S.gable,2]
    const cuts = [17.4, IN[1][1], IN[2][1], ...end.aisles.flatMap(m => [m+tun, m-tun])].sort((a,b) => b-a)
    for (let i=1;i<cuts.length;i++) { const a=cuts[i-1]!, b=cuts[i]!, m=(a+b)/2; if (a-b<.01) continue
      const y0 = end.aisles.some(w => Math.abs(m-w)<tun) ? 1.95 : 0
      wall(lining,[e2Inside(a),a],[e2Inside(b),b],y0,S.corridorTop,.01,back)
      const o0=Math.min(e2Outside(a),e2Outside(b)), i1=Math.max(e2Inside(a),e2Inside(b))
      span(o0,i1,S.corridorTop,S.corridorTop+.08,b,a,'#cfc8ba') }
    for (const v of [14.8,7.4,3.6,-.4,-4.6,-8.2]) box((e2Outside(v)+e2Inside(v))/2,S.corridorTop-.05,v,.1,.06,1.24,dim?'#77736a':'#f4f8f6')
    // the roof's underside, both slopes rising to the ridge that crosses the court, on dark red purlins
    for (const [u0,u1] of [[E2,S.ridgeU],[S.ridgeU,E1]] as const) {
      const run=u1-u0, rise=roofY(u1)-roofY(u0)
      box((u0+u1)/2,(roofY(u0)+roofY(u1))/2+.06,0,Math.hypot(run,rise),.1,2*VU,dim?'#55565b':'#d6d1c8',0,0,Math.atan2(rise,run))
    }
    for (let k=1;k<25;k++) { const u=E2+len*k/25; span(u-.05,u+.05,roofY(u)-.24,roofY(u)-.02,-VU,VU,historic?'#6b2b2c':mix('#77736f',.8)) }
    // the red portal frames span the hall's length, two of them over the court (A 03:27-03:57, D 0:28)
    for (const f of S.frames) {
      for (const [u,s] of [[f.u0,1],[f.u1,-1]] as const) {
        span(u-.2,u+.2,0,roofY(u)-.3,f.v-.15,f.v+.15,steel)
        rod([u+s*.1,3,f.v],[u+s*.42,roofY(u)-.4,f.v],.34,steel,true)
      }
      for (const [a,b] of [[f.u0,S.ridgeU],[S.ridgeU,f.u1]] as const) for (const dy of [.24,.62]) rod([a,roofY(a)-dy-(a===S.ridgeU?0:.2),f.v],[b,roofY(b)-dy-(b===S.ridgeU?0:.2),f.v],.36,steel,true)
    }
    span(-11.4,.9,7.02,7.55,-21,-20.82,steel)   // the band behind S2's top row (A 03:31)
    for (const st of plan.bowl.stands) terrace(st)
    // the one leaning perspex screen that shields the players' bench, open at the two stairs (owner, 25.12.2026; A 01:37, A 03:28-03:35)
    { const sc=F.screenS2, far=plan.bowl.stands.find(b => b.id==='far')!, g=HALL.aisle, ed=[sc.u0,...[...far.aisles].sort((a,b)=>a-b).flatMap(m=>[m-g,m+g]),sc.u1]
      const out=(y:number)=>sc.v-.045+sc.lean*(y-sc.mid), tilt=Math.atan(sc.lean)
      for (let i=0;i<ed.length;i+=2) { const a=ed[i]!, b=ed[i+1]!, n=Math.max(1,Math.round((b-a)/sc.pane))
        span(a,b,0,sc.wall,sc.v-.08,sc.v,steel); panel(glass,[(a+b)/2,(sc.wall+sc.mid)/2,sc.v-.045],b-a,sc.mid-sc.wall); span(a,b,sc.mid,sc.mid+.04,sc.v-.07,sc.v-.02,steel)
        for (let k=0;k<=n;k++) { const u=a+(b-a)*k/n; span(u-.014,u+.014,sc.wall,sc.mid,sc.v-.06,sc.v-.03,steel) }
        const cuts=[a,...[sc.high.u0,sc.high.u1].filter(x=>x>a&&x<b),b]
        for (let j=1;j<cuts.length;j++) { const p=cuts[j-1]!, q=cuts[j]!, m=(p+q)/2, top=m>=sc.high.u0&&m<=sc.high.u1?sc.high.top:sc.top, c=Math.max(1,Math.round((q-p)/sc.upper)), y=(sc.mid+top)/2
          panel(glass,[m,y,out(y)],q-p,(top-sc.mid)/Math.cos(tilt),0,tilt); rod([p,top,out(top)],[q,top,out(top)],.045,steel,true)
          for (let k=0;k<=c;k++) { const u=p+(q-p)*k/c; rod([u,sc.mid,out(sc.mid)],[u,top,out(top)],.035,steel,true) } } }
      span(sc.end.u0,sc.end.u1,0,sc.end.h,sc.v-.02,sc.v+.06,steel)
      const d=F.desk; for (const t of [d,F.side]) { span(t.u0,t.u1,.12,t.h,d.v0+.06,d.v1,steel); span(t.u0-.02,t.u1+.02,t.h,t.h+.04,d.v0,d.v1+.05,steel) }
      span(F.redBox.u0,F.redBox.u1,.03,F.redBox.h,d.v0+.04,d.v1,steel)
      for (const q of S2_BOARDS) { const w=S2_BOARD_V-.03; span(q.u0,q.u1,q.y0,q.y1,w-.01,w+.01,bone); for (const y of [q.y0-.03,q.y1+.017]) span(q.u0-.03,q.u1+.03,y-.02,y+.02,w-.03,w+.03,steel)
        for (let k=0;k<5;k++) { const u=q.u0+(q.u1-q.u0)*k/4; span(u-.025,u+.025,0,q.y1,w-.05,w-.01,steel) } } }
    // the baskets: E1's off the wall on red arms over a padded post, E2's off the frame's column on white arms (A 03:41, 03:55)
    const bd = F.board
    for (const rim of F.rims) {
      const s = rim.u>0?1:-1, x = rim.u+s*.375, post = rim.mount==='wall' ? E1-.3 : S.frames[2].u0+.15, arm = rim.mount==='wall' ? steel : bone
      panel(glass,[x,bd.bottom+bd.h/2,0],bd.w,bd.h,-s*pi/2)
      if (rim.mount==='wall') { span(post-.32,post+.1,0,2.3,-.3,.3,'#e9e6de'); span(post-.15,post+.1,0,roofY(post)-.3,-.14,.14,steel) }
      for (const v of [-.55,.55]) { rod([post,3.15,v*.4],[x,3.15,v],.09,arm,true); rod([post,4.5,v*.4],[x,3.8,v],.09,arm,true) }
      for (const [w,h,bottom] of [[bd.w,bd.h,bd.bottom],[.59,.45,bd.bottom+.09]] as const) for (const d of [-1,1]) {
        box(x,bottom+h/2,d*w/2,.055,h,.049,bone); box(x,bottom+h*(d+1)/2,0,.055,.049,w,bone)
      }
    }
    for (const u of F.lamps.u) for (const v of F.lamps.v) if (lampHangs(u,v)) {
      rod([u,F.lamps.y+.4,v],[u,roofY(u)-.1,v],.035,metal)
      add('reflector',[u,F.lamps.y+.2,v],[.5,.36,.5],'#928d82')
    }
    const b1=F.boardE1; span(b1.u-.16,E1,b1.y-b1.h/2,b1.y+b1.h/2,b1.v-b1.w/2,b1.v+b1.w/2,metal)
    // E1's white double door and the blue ones beside the big panel (A 03:39-03:41)
    span(E1-.06,E1,0,2.75,-4.1,-1.4,'#d9d6cf'); span(E1-.08,E1,0,2.75,-2.78,-2.72,'#8d8f92')
    span(E1-.06,E1,0,2.5,6.5,8.8,historic?'#2c6da5':mix('#7d8288',1)); span(E1-.08,E1,0,2.5,7.62,7.68,bone)
    span(E1-.05,E1,2.7,4.26,1.3,3.5,'#2b2c31')
    // the low boards' frame in front of S1
    const b=F.boardsS1; span(b.u0,b.u1,.02,b.h,b.v-.02,b.v+.08,'#8d8f92')
  }

  /** the bank's own frame: a along it, d from the lip toward the back; returns a bowl point */
  function bankAt(st: BowlStand) {
    const lipV = st.face==='z' ? st.v1 : st.v0, lipU = st.u1
    return (a:number,y:number,d:number):V => st.face==='x0' ? [lipU-d,y,a] : [a,y,st.face==='z' ? lipV-d : lipV+d]
  }
  function terrace(st: BowlStand) {
    const at = bankAt(st), axis = st.face==='x0' ? pi/2 : 0, end = st.face==='x0', tun = st.tunnel
    const slab = (a:number,b:number,y0:number,y1:number,d0:number,d1:number,col:T.ColorRepresentation) => { if (b-a>.01) box(...at((a+b)/2,(y0+y1)/2,(d0+d1)/2),b-a,y1-y0,d1-d0,col,0,axis) }
    // E2 stands on a platform: solid between its ways in, open under the seats in them
    const ways: [number,number,number][] = []
    if (tun) { let a=st.v0; for (const m of [...st.aisles].sort((x,y)=>x-y)) { ways.push([a,m-tun,0],[m-tun,m+tun,1.95]); a=m+tun } ways.push([a,st.v1,0]) }
    let prevD = 0, prevH = 0
    for (let r=0;r<st.rows;r++) {
      const h=rowHeight(st,r), d=rowDepth(st,r), d0=d-st.tread, [s0,b1]=bankSpan(st,(d0+d)/2), b0=st.from?st.from[r]!:s0
      if (tun) for (const [a,b,y0] of ways) slab(Math.max(a,b0),Math.min(b,b1),y0,h,d0,d,r%2?'#6d6763':'#78716c')
      else slab(b0,b1,0,h,d0,d,r%2?'#6d6763':'#78716c')
      slab(b0,b1,h-.003,h+.009,d0,d0+.06,'#b2aca3')
      if (!tun) for (const m of st.aisles) if (r<aisleRows(st,m)) { slab(m-HALL.aisle,m+HALL.aisle,h,h+.012,d0,d,st.id==='far'?'#a9a49b':'#3d3a3b')
        if (r>0) slab(m-HALL.aisle,m+HALL.aisle,prevH,(prevH+h)/2,d0-st.tread/2,d0,st.id==='far'?'#a9a49b':'#3d3a3b') }
      prevD=d; prevH=h
    }
    const depth=rowDepth(st,st.rows-1), top=standTop(st)
    if (tun) { // the platform's rail, the red frames of the ways in
      const h=rowHeight(st,0); rod(at(st.v0,h+.75,.05),at(st.v1,h+.75,.05),.05,steel,true)
      for (let k=0;k<14;k++) { const a=st.v0+(st.v1-st.v0)*k/13; rod(at(a,h,.05),at(a,h+.75,.05),.04,steel,true) }
      for (const m of st.aisles) for (const s of [-1,1]) slab(m+s*tun-.06,m+s*tun+.06,0,2,-.05,.06,steel)
      return
    }
    // the broad red parapet up each slanting end (A 03:27, 03:41, 03:51)
    for (const e of [0,1] as const) rod(at(bankSpan(st,0)[e],.6,0),at(bankSpan(st,depth)[e],top+.45,depth),.3,steel,true)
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
  // the posters, each on a board that carried one (hallAds.ts): blank until their sheet arrives
  const posters=material({color:dim?'#747c92':'#f4f0ea'})
  { const hung=new T.Mesh(keep(adQuads(HUNG_ADS.filter(q=>!q.match||packed))),posters); hung.name='hall-posters'; group.add(hung) }
  hangAds({material:posters,floor,floorMap:map,ink:historic?null:ink,lite,keep,alive:()=>alive})
  // lit lenses under the lamps (the housings are the building's)
  const glow=keep(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,opacity:dim?.42:.66,depthWrite:false,fog:false}))
  F.lamps.u.forEach((u,i) => F.lamps.v.forEach((v,j) => {
    if (!lampHangs(u,v)) return
    const y=F.lamps.y, lit=!dim || ((i+j)%2===0)
    add('lens',[u,y-.01,v],[.46,.04,.46],lit?'#fffef3':'#777774')
    if(lit && !lite){ const flare=new T.Sprite(glow); flare.position.set(u,y-.09,v); flare.scale.set(1.5,1.5,1); group.add(flare) }
  }))
  const sheen = dim ? '#747c92' : '#ffffff'
  const word = (title:string,inv=false)=>material({color:sheen,map:texture(banner(kit,title,inv,rnd)),side:T.DoubleSide})
  const name=word(kit.name.toUpperCase())
  // a painted board: grey letters on white, no folds (the long board over E2, B 00:00)
  const painted = (text:string,col:string,w:number,h:number,field='#efebe2')=>material({color:sheen,map:texture(cloth(w,h,c=>{ c.fillStyle=field;c.fillRect(0,0,w,h)
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=headFont(Math.round(h*.62));c.fillText(text,w/2,h*.54,w*.9) }))})
  const place=painted(original && era>=1980 && era<=2006 ? 'USSISHKIN' : kit.name.toUpperCase(),'#77797d',1024,144)
  // An unplayed clock (no invented match result).
  const board = material({map:texture(cloth(768,304,c=>{
    c.fillStyle='#141617';c.fillRect(0,0,768,304)
    c.strokeStyle='#766e63';c.lineWidth=5;c.strokeRect(6,6,756,292)
    c.textAlign='center'; c.fillStyle='#f9ebce'; c.font=headFont(30)
    const names=[kit.initials,'TIME','GUESTS']
    for(let i=0;i<3;i++) {
      const px=128+256*i
      c.fillText(names[i]!,px,55,218)
      c.fillStyle='#080809'; c.fillRect(px-108,78,216,123); c.fillStyle='#f9ebce'
      c.font=headFont(23);c.fillText(i===1?'01':'FOULS',px,246)
      c.font=headFont(30)
    }
    c.fillStyle=packed?'#fd723c':'#352927'; c.shadowColor=packed?'#ff601b':'#241d1c';c.shadowBlur=10
    c.font=headFont(119);c.fillText('00',128,180);c.fillText('00',640,180)
    c.font=headFont(63);c.fillText(era<2000?'20:00':'10:00',384,166)
    for (const x of [128,640]) for(let i=-2;i<=2;i++){c.beginPath();c.arc(x+i*29,271,6,0,pi*2);c.fill()}
  }))})
  // the four-sided board over the centre circle (owner, 17.12.2026; B 00:00, C 12:30): a pale strip over red digits, lowered
  // for a match, wound up under the roof when the hall is empty (A 01:37); and the two white cloths under the middle frame
  { const q=F.scoreboard, y=packed?q.match:q.idle, w=q.w/2
    const face4=material({color:sheen,map:texture(cloth(620,424,c=>{
      c.fillStyle='#17181c';c.fillRect(0,0,620,424);c.fillStyle='#e9e4da';c.fillRect(0,0,620,70)
      c.fillStyle=ink;c.font=headFont(50);c.textAlign='center';c.fillText(kit.initials,310,53,560)
      c.fillStyle=packed?'#ff3b30':'#3a2527';c.shadowColor=packed?'#ff3b30':'#241d1c';c.shadowBlur=9
      c.font=headFont(76);c.fillText(era<2000?'20:00':'10:00',310,156)
      c.font=headFont(112);c.fillText('00',140,280);c.fillText('00',480,280);c.font=headFont(70);c.fillText('1',310,272)
      for (const x of [140,480]) for(let i=-2;i<=2;i++){c.beginPath();c.arc(x+i*34,350,8,0,pi*2);c.fill()}
    }))})
    box(q.u,y,0,q.w,q.h,q.w,'#1c1d21')
    for (const s of [-1,1]) {
      panel(face4,[q.u,y,s*(w+.004)],q.w-.03,q.h-.03,s>0?0:pi); panel(face4,[q.u+s*(w+.004),y,0],q.w-.03,q.h-.03,s*pi/2)
      rod([q.u+s*w*.8,y+q.h/2,0],[q.u+s*w*.8,roofY(q.u)-.7,0],.05,metal)
    }
    const dy=packed?F.clothY.match:0, white=historic?'#efe9de':paper
    for (const b of F.cloths) { span(b.u0,b.u1,F.clothY.bottom+dy,F.clothY.top+dy,-.012,.012,white)
      for (const s of [-1,1]) if (dy) rod([s<0?b.u0:b.u1,F.clothY.top+dy,0],[s<0?b.u0:b.u1,F.clothY.top+.4,0],.015,metal) } }
  panel(board,[F.boardE1.u-.17,F.boardE1.y,F.boardE1.v],F.boardE1.w-.1,F.boardE1.h-.1,-pi/2)
  // E1, thing by thing (A 03:37-03:43): the big panel beside the basket, the one above it, the flags high on the green wall,
  // the long banner by the deep bank. The posters on the panels are FAN LIFE's own (hallAds.ts); no real sponsor's mark.
  { const E=S.endE1, on=(v0:number,v1:number,y0:number,y1:number,d:number,col:T.ColorRepresentation)=>span(E-d,E-d+.03,y0,y1,v0,v1,col)
    on(6.8,7.6,4.6,7.3,.06,paper)
    for (const [a,b,y0,y1] of [[-3.9,-2.5,4.85,6.85],[-6.7,-5.3,6.3,8]] as const) { on(a,b,y0,y1,.31,paper); on(a+.15,a+.33,y0,y1,.32,ink); on(b-.33,b-.15,y0,y1,.32,ink) } }
  // the courtside boards. S1: white panels between two rails, the club's own words on them (A 03:47)
  { const b = F.boardsS1, n = 12, w=(b.u1-b.u0)/n, sheet=material({color:sheen,map:texture(courtBoard(kit,historic))})
    for (let j=0;j<n;j++) panel(sheet,[b.u0+w*(j+.5),b.h/2,b.v-.035],w-.03,b.h-.05,pi)
    // and our own advertisements on them, a pair of panels each, turning (owner, 25.12.2026)
    const each=(b.u1-b.u0)/6, ads=boardAds(era), v=b.v-.04
    turned=hangTurning({name:'hall-turning-ads',lite,ink:original?null:ink,tint:dim?'#9298a6':'#ffffff',keep,alive:()=>alive,off:.012,
      boards:Array.from({length:6},(_,j)=>{ const l=b.u1-each*j-.03, r=l-each+.06; return [[l,.05,v],[r,.05,v],[r,b.h-.05,v],[l,b.h-.05,v]] as const }),
      list:historic?ads.flatMap((a,i)=>i%5===4?[a,null]:[a]):ads})
    group.add(turned.mesh); turned.at(0) }
  // E2: four tall boards (A 03:55, A 01:37); their posters hang on them
  { const b=F.boardsE2, w=(b.v1-b.v0)/b.panels; for (let j=0;j<b.panels;j++) { const v=b.v1-w*(j+.5); span(b.u,b.u+.06,.02,b.h,v-w/2+.015,v+w/2-.015,'#d9d5cc') } }
  // the hall's name or the club's along E2's long board and high behind the deep bank (B 00:00, A 03:47)
  { const y=(F.boardWall.y0+F.boardWall.y1)/2, h=F.boardWall.y1-F.boardWall.y0-.08, w=h*7
    for (const v of [9.8,2,-5]) { const i=v>6?0:1, a=S.e2In[i]!, b=S.e2In[i+1]!, ry=Math.atan2(a[1]-b[1],b[0]-a[0]); panel(place,[e2Inside(v)+.08,y,v],w,h,ry) }
    panel(name,[3.65,8.05,S.upperV-.1],4.6,.58,pi) }
  // the lobby's counter and the toilets' doors (owner, 25.12.2026; places/hall.ts HALL_LOBBY). The words are the hall's own.
  const sheet = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => material({map: texture(cloth(w, h, paint)), color: dim ? '#9aa0ad' : '#ffffff'})
  const says = (words: string, back: string, fore: string) => sheet(256, 64, c => { c.fillStyle = back; c.fillRect(0, 0, 256, 64); c.strokeStyle = fore; c.lineWidth = 3; c.strokeRect(6, 6, 244, 52); c.fillStyle = fore; c.font = headFont(38); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(words, 128, 34, 226) })
  const signInk = historic ? '#b3232b' : ink
  { const k = plan.bowl.kiosk, L = HALL_LOBBY, mid = (k.u0 + k.u1) / 2, kw = k.u1 - k.u0
    // the menu, lit, on the hatch's head; the stall's name under it is the room's own (כניסה over the doorway to the court)
    const menu = sheet(768, 144, c => { c.fillStyle = '#1b1d24'; c.fillRect(0, 0, 768, 144); c.fillStyle = signInk; c.fillRect(0, 0, 768, 7); c.fillRect(0, 137, 768, 7)
      const bun = (x: number, y: number, r: number) => { c.fillStyle = '#c07a4a'; c.beginPath(); c.ellipse(x, y - r * .2, r, r * .62, 0, pi, 0); c.fill(); c.fillStyle = '#f3e6d2'; for (const [a, b] of [[-.5, -.48], [-.1, -.6], [.32, -.52], [.62, -.34]] as const) { c.beginPath(); c.ellipse(x + a * r, y + b * r, r * .07, r * .04, .4, 0, 7); c.fill() }
        c.fillStyle = '#5c9150'; c.beginPath(); for (let q = 0; q <= 12; q++) c.lineTo(x - r * 1.06 + r * 2.12 * q / 12, y - r * .16 + (q % 2 ? r * .13 : 0)); c.lineTo(x + r, y - r * .2); c.lineTo(x - r, y - r * .2); c.fill()
        c.fillStyle = '#b8323a'; c.fillRect(x - r * .92, y - r * .05, r * 1.84, r * .1); c.fillStyle = '#5a2f1f'; c.fillRect(x - r, y + r * .05, r * 2, r * .24); c.fillStyle = '#c07a4a'; c.beginPath(); c.roundRect(x - r * .97, y + r * .3, r * 1.94, r * .32, r * .14); c.fill() }
      bun(96, 82, 56); bun(672, 82, 56)
      c.fillStyle = '#fbf4e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = headFont(62); c.fillText('המבורגר', 384, 52, 400); c.font = headFont(30); c.fillStyle = '#e9b9a4'; c.fillText('צ׳יפס · גרעינים · שתייה קרה', 384, 108, 420) })
    panel(menu, [mid, 2.46, L.counter[0] + .012], kw - .12, .5)
    if (!asset) { box(mid, .52, (k.v0 + k.v1) / 2, kw, 1.03, k.v1 - k.v0, historic ? '#9c262d' : bright); box(mid, 2.46, L.counter[0] - .05, kw, .58, .1, '#26262b') }
    // what it sells is the game's own (lib/life/products.ts), on the counter, before it and on the wall
    const cy = 1.03, cv = L.counter[0] - .16
    for (const [id, du, turn] of [['mavro-pack', .52, -.1], ['mavro-pack', .61, .16], ['leah-bottle', 1.72, .2], ['leah-bottle', 1.84, -.3], ['sunny-bottle', 1.98, .1], ['gate5-seeds', 2.14, .1], ['gate5-seeds', 2.26, -.14]] as const) if (du < kw - .7) placeProp(group, `product:${id}`, {x: k.u0 + du, y: cy, z: cv, face: 'z+', turn})
    placeProp(group, 'product:leah-crate', {x: k.u0 + .42, y: 0, z: L.counter[0] + .3, face: 'z+'}); placeProp(group, 'product:sunny-crate', {x: k.u0 + .44, y: .19, z: L.counter[0] + .31, face: 'z+', turn: .14})
    // over the doorway: the way to the court from inside, the counter from the court
    const d = L.door, dm = (d.u0 + d.u1) / 2
    panel(says('מזנון', '#f2ece0', signInk), [dm, d.h + .38, L.front + .075], 1.5, .37); panel(says('לאולם', signInk, '#fbf4e6'), [dm, d.h + .3, L.front - .16], 1.2, .3, pi)
    { const v = (L.link.v0 + L.link.v1) / 2, a = Math.atan2(e2Inside(L.link.v1) - e2Inside(L.link.v0), L.link.v1 - L.link.v0)
      panel(says('מזנון', '#f2ece0', signInk), [e2Inside(v) - .05, 2.24, v], .9, .22, -pi / 2 + a); panel(says('יציאה', '#f2ece0', signInk), [e2Inside(v) + .06, 2.36, v], .9, .22, pi / 2 + a) }
    if (!asset) { // the room's own walls, when the building is drawn here
      const w = '#dcd6ca', E = lobbyEast, slabV = (u0: number, u1: number, y0: number, y1: number) => span(u0, u1, y0, y1, L.front - .14, L.front, w)
      slabV(L.side, d.u0, 0, L.roof); slabV(d.u1, E(L.front), 0, L.roof); slabV(d.u0, d.u1, d.h, L.roof); span(L.side - .06, L.side, 0, L.roof, L.stub, L.front, w); span(e2Inside(L.stub), L.side, 0, L.roof, L.stub - .05, L.stub, w)
      span(L.side, E(L.back), L.top, L.top + .1, L.back, L.front, '#cfc8ba') } }
  // two doors in the corridor's inner wall: hers and his, painted leaves in the hall's red frames, the word and the figure
  { const wc = plan.bowl.toilets, face = wc.u0 + .15 - .03
    const leaf = (word: string, woman: boolean) => sheet(256, 512, c => {
      c.fillStyle = historic ? '#a3262d' : ink; c.fillRect(0, 0, 256, 512); c.fillStyle = '#dfe3e1'; c.fillRect(20, 20, 216, 492); const sh = c.createLinearGradient(20, 0, 236, 0); sh.addColorStop(0, '#00000026'); sh.addColorStop(.12, '#00000000'); sh.addColorStop(1, '#0000001a'); c.fillStyle = sh; c.fillRect(20, 20, 216, 492)
      c.strokeStyle = '#a9b0ae'; c.lineWidth = 3; c.strokeRect(44, 280, 168, 176); c.fillStyle = '#9aa1a3'; c.fillRect(20, 474, 216, 38); c.fillStyle = '#5b6166'; c.fillRect(196, 258, 26, 9); c.beginPath(); c.arc(202, 262, 10, 0, 7); c.fill()
      c.fillStyle = signInk; c.beginPath(); c.roundRect(60, 60, 136, 176, 10); c.fill(); c.fillStyle = '#fbf6ec'
      c.beginPath(); c.arc(128, 88, 13, 0, 7); c.fill(); c.lineCap = 'round'; c.strokeStyle = '#fbf6ec'
      if (woman) { c.beginPath(); c.moveTo(128, 100); c.lineTo(102, 160); c.lineTo(154, 160); c.fill(); c.lineWidth = 9; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 8, 108); c.lineTo(128 + s * 28, 140); c.moveTo(128 + s * 9, 158); c.lineTo(128 + s * 9, 180); c.stroke() } }
      else { c.beginPath(); c.roundRect(112, 104, 32, 48, 8); c.fill(); c.lineWidth = 11; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 20, 110); c.lineTo(128 + s * 23, 146); c.moveTo(128 + s * 8, 148); c.lineTo(128 + s * 8, 180); c.stroke() } }
      c.font = headFont(40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, 128, 212, 124) })
    for (const [k, word, woman] of [[.22, 'נשים', true], [.78, 'גברים', false]] as const) { const v = wc.v0 + (wc.v1 - wc.v0) * k
      panel(leaf(word, woman), [face - .035, 1.06, v], 1.06, 2.12, -pi / 2)
      for (const s of [-1, 1]) box(face - .03, 1.06, v + s * .56, .1, 2.12, .08, steel); box(face - .03, 2.15, v, .1, .08, 1.2, steel) } }

  // the arrow that sends you in, on the corridor's wall to the right of the way in (D 0:21): the hall's own notice
  { const dv=HALL.doorV+(plan.bowl.stands.find(b => b.face==='x0')!.tunnel ?? 1)+.62
    const arrow=material({map:texture(cloth(256,192,c => {
      c.fillStyle='#e9e4da'; c.fillRect(0,0,256,192); c.fillStyle='#b3232b'
      c.beginPath(); c.moveTo(8,96); c.lineTo(62,30); c.lineTo(62,12); c.lineTo(248,12); c.lineTo(248,180); c.lineTo(62,180); c.lineTo(62,162); c.closePath(); c.fill()
      c.fillStyle='#fbf6ec'; c.font=headFont(44); c.textAlign='center'
      HALL_ARROW.forEach((w,i) => c.fillText(w,154,68+i*48,172)) })),color:dim?'#8a8f9c':'#ffffff'})
    panel(arrow,[e2Inside(dv)-.03,1.72,dv],.62,.46,-pi/2) }

  // seats and people, bank by bank: each bank's own pitch, its aisles, E2's way in
  const shade=['#201b1a','#57382e','#341d18','#171719']
  const skin=['#db936b','#ac6747','#f2b88e','#8f5942','#683f34']
  const sb = seatBowl()
  // the supporters round the seat the lens is in (in front of it: toward −u and −v), nearest first, become real bodies
  const spots: StandSpot[] = [], nearCap = (lite ? STAND_TIERS.lite : STAND_TIERS.desk), nearN = nearCap.full + nearCap.lod
  const nearOf = (st: BowlStand, a: number, y: number, d: number) => st.id === SEAT.stand && a < sb.u + 1.2 && st.v0 + d < sb.v + 1.2 ? Math.hypot(a - sb.u, y - sb.y, st.v0 + d - sb.v) : Infinity
  // every shell where it stood (hallSeats.ts), in the club's colours; the lettering belongs to Hapoel's own years
  const seats = hallSeats(plan.bowl.stands), bankOf = new Map(plan.bowl.stands.map(s => [s.id, s]))
  const shell: Record<SeatPaint, string> = historic ? {a:'#cf2b33',b:'#6b6d72',letter:'#2f66a0',pale:'#d6d0bd',dark:'#26272d',end:'#c4262f'}
    : {a:'#'+new T.Color(ink).getHexString(),b:'#6b6d72',letter:'',pale:'#d6d4cd',dark:'#26272d',end:'#'+new T.Color(ink).getHexString()}
  const wanted = new Set<HallSeat>()
  if (packed) seats.map(s => ({s, d: nearOf(bankOf.get(s.stand)!, s.a, s.y, s.d)})).filter(x => x.d < 9).sort((x,y) => x.d - y.d)
    .slice(0, Math.round(nearN * 1.25)).forEach(x => wanted.add(x.s))
  for (const st of plan.bowl.stands) {
    const at = bankAt(st), end = st.face==='x0', axis = end ? pi/2 : st.face==='near' ? pi : 0
    for (const seat of seats) { if (seat.stand !== st.id) continue
      { const {row:r,a,y,d} = seat, k = Math.floor(a*9)
        const colour = era < 1998 ? '#766253' : shell[seat.paint] || shell[(k+r)%2 ? 'a' : 'b']
        const tone=mix(colour,.82+rnd()*.26)
        // a low rounded shell on its pan (A 03:47): the back leans away and stops under the next row's feet
        add(lite||packed?'box':'seat',at(a,y+.575,d+.22),[.33,.35,.06],tone,new T.Quaternion().setFromEuler(new T.Euler(-.12,axis,0,'YXZ')))
        box(...at(a,y+.4,d-.02),.35,.06,.38,tone,0,axis)
        if(!packed || rnd() < (end?.6:st.id==='far'?.34:lite?.24:.077)) continue
        // keep the supporter's seat and its sightline clear (B 00:00)
        if (st.id===SEAT.stand && Math.abs(a-sb.u)<1.6 && Math.abs(st.v0+d-sb.v)<1.4) continue
        const beat=1+(Math.floor((a+24)/2)+r)%3
        // B 00:00 looks over the heads in front of him: the rows below him sit, and nobody close raises a hand or a card
        const ahead=nearOf(st,a,y,d), seated=st.id!=='near' || ahead<9
        const near = st.id===SEAT.stand && wanted.has(seat) && spots.length < nearN
        parts=groups[near ? beat+3 : beat]!
        const tall=.84+rnd()*.23, y0=y+(seated?-.36:r===0?-.09:0)
        const light=.61+rnd()*.47
        const face=mix(skin[Math.floor(rnd()*skin.length)]!,light)
        const shirt=mix(rnd()<.64?ink:rnd()<.58?paper:'#30292c',light)
        const lean=(rnd()-.5)*.11
        // (E2's front row sits over the ways in: its legs stop on their own step, never through the ceiling below)
        if (end) box(...at(a,y+.27,d-.12),.31,.5,.24,mix('#272533',light),0,axis)
        else box(...at(a,y0+.47,d-.12),.31,.81,.24,mix('#272533',light),0,axis)
        const shoulder=y0+1.29*tall
        add('bell',at(a,shoulder-.24,d+lean-.12),[.45,.67,.35],shirt)
        if (!lite) add('head',at(a,shoulder-.044,d+lean-.12),[.452,.23,.327],shirt)
        add('head',at(a,shoulder+.23,d+lean-.16),[.251,.32,.27],face)
        add('head',at(a,shoulder+.32,d+lean-.144),[.264,.205,.28],shade[Math.floor(rnd()*shade.length)]!)
        const card = !seated && ahead>10 && era>1993 && rnd() < .43 && r>0
        const up = card || (!seated && ahead>8 && rnd()>.58)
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

  // the strings of little shirts (B 00:00, A 01:37, D 0:28): two colours in turn on sagging cords; on a match day S1's
  // string hangs lower and slantwise across the hall
  const cords = packed ? [F.pennantMatch, ...F.pennants.slice(1)] : F.pennants
  for (const q of cords) {
    const a=vec([...q.a]), b=vec([...q.b]), len=a.distanceTo(b), n=Math.floor(len/.6), ry=Math.atan2(-(b.z-a.z),b.x-a.x)
    const on=(t:number):V=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t-q.sag*4*t*(1-t),a.z+(b.z-a.z)*t]
    for (let k=0;k<n;k++) {
      const p0=on(k/n), p1=on((k+1)/n), m=on((k+.36)/n), col=k%2?ink:paper, rz=Math.atan2(p1[1]-p0[1],len/n)
      rod(p0,p1,.016,'#d8d4cc',true)
      box(m[0],m[1]-.07,m[2],.42,.13,.012,col,0,ry,rz); box(m[0],m[1]-.23,m[2],.27,.24,.012,col,0,ry,rz)
    }
  }

  const clock=material({map:texture(cloth(256,192,c=>{
    c.fillStyle='#100e0e'; c.fillRect(0,0,256,192)
    c.font=headFont(165);c.textAlign='center';c.shadowColor='#ea572c';c.shadowBlur=14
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
  // the players' side of the hall, under the leaning screen: benches of bucket seats on a printed base (A 03:31), and the table
  const [red,grey]=[historic?'#c4262f':ink,'#8d9094'], bv=F.benchV
  const props=frame.shot==='desk'||frame.shot==='shirts'||frame.shot==='chairs'
  /** somebody sitting with his face to the court */
  const sitter=(x:number,seatY:number,v:number,shirt:T.ColorRepresentation,legs:T.ColorRepresentation,arms:'knees'|'table'='knees')=>{
    const tone=skin[Math.floor(rnd()*skin.length)]!, k=.94+rnd()*.1, lean=arms==='table'?.1:rnd()*.14, sh=seatY+.56*k
    add('bell',[x,seatY+.3*k,v+lean*.5],[.44,.62*k,.31],shirt,new T.Quaternion().setFromEuler(new T.Euler(lean*.9,0,0)))
    add('head',[x,sh,v+lean],[.45,.2,.29],shirt); add('head',[x,sh+.25,v+lean+.03],[.235,.3,.255],tone); add('head',[x,sh+.33,v+lean+.01],[.25,.19,.265],shade[Math.floor(rnd()*shade.length)]!)
    for (const j of [-1,1]) { const knee:V=[x+j*.12,seatY+.05,v+.44], hand:V=arms==='table'?[x+j*.13,seatY+.3,v+.5]:[x+j*.1,seatY+.14,v+.38]
      rod([x+j*.09,seatY+.07,v],knee,.16,legs,true); rod(knee,[x+j*.13,.1,v+.42],.115,legs,true); box(x+j*.13,.05,v+.48,.1,.09,.27,bone)
      const elbow:V=[x+j*.27,seatY+.27,v+lean+.12]; rod([x+j*.2,sh,v+lean],elbow,.115,shirt,true); rod(elbow,hand,.085,arms==='table'?shirt:tone,true) }
  }
  F.benches.forEach((b,i) => {
    if (i===1 ? frame.shot==='desk'||frame.shot==='shirts' : i===0 && frame.shot==='chairs') return
    const n=Math.round(b.half*2/.475), w=b.half*2/n
    span(b.u-b.half,b.u+b.half,.03,.33,bv-.2,bv+.225,historic?'#235c93':mix(ink,.8)); span(b.u-b.half-.02,b.u+b.half+.02,.33,.37,bv-.22,bv+.24,grey)
    for (const s of [-1,1]) { span(b.u+s*b.half-.02,b.u+s*b.half+.02,.03,.62,bv-.24,bv+.24,grey); if (i===2) rod([b.u+s*b.half,.6,bv+.2],[b.u+s*b.half,.86,bv-.26],.04,grey,true) }
    if (i===2) rod([b.u-b.half,.86,bv-.27],[b.u+b.half,.86,bv-.27],.035,historic?'#5a4a86':grey,true)
    for (let j=0;j<n;j++) { const x=b.u-b.half+w*(j+.5), tone=mix(red,.9+rnd()*.16)
      box(x,.415,bv,.42,.05,.4,tone,-.05); add('seat',[x,i===2?.63:.58,bv-.2],[.42,i===2?.42:.33,.07],tone,new T.Quaternion().setFromEuler(new T.Euler(-.2,0,0)))
      for (const s of [-1,1]) box(x+s*.2,.47,bv-.03,.03,.1,.34,tone,-.05)
      if (packed && !props && (i<2 ? j!==3 : j!==1)) sitter(x,.42,bv-.03,i===1?paper:i===2?'#2b2f3b':rnd()<.7?ink:mix(ink,.7),i===2?'#20232b':i===1?mix(paper,.8):mix(ink,.62))
      else if (j%4===2) { box(x,.46,bv+.02,.3,.045,.3,paper,0,.2); box(x+.02,.33,bv+.215,.2,.24,.012,paper) } }
    if (i<2) { const x=b.u+(i?1:-1)*(b.half+.36) // the crate of Leah by the bench's outer end
      if (historic) { placeProp(group,'product:leah-crate',{x,y:0,z:bv,turn:i?-.12:.1}); return }
      box(x,.13,bv,.42,.24,.3,mix(ink,.7)); for (let q=0;q<6;q++) { add('pipe',[x-.13+.13*(q%3),.3,bv-.07+.14*Math.floor(q/3)],[.075,.22,.075],'#cfe2ea'); add('pipe',[x-.13+.13*(q%3),.425,bv-.07+.14*Math.floor(q/3)],[.04,.035,.04],red) } }
  })
  // the scorers' table: the clock's console and the scoreboard's, the shot clock's box, the possession arrow, the horn, the
  // microphone, the sheet and its pens, the foul paddles; the red lamp and the balls on their rack beside it
  { const d=F.desk, y=d.h+.04, m=F.side.h+.04, c=(d.u0+d.u1)/2, face=(x:number,yy:number,v:number,w:number,h:number,dd:number,col:string)=>box(x,yy+h/2,v,w,h,dd,col)
    for (const [x,lit] of [[d.u0+.32,'#ff4a33'],[c+.12,'#6fd08a']] as const) { face(x,y,-9.12,.4,.1,.28,'#24262c'); box(x,y+.13,-9.08,.36,.02,.2,'#33363e',-.35); for (let q=0;q<8;q++) box(x-.13+.085*(q%4),y+.125+.03*Math.floor(q/4),-9.17+.07*Math.floor(q/4)+.02,.04,.018,.04,q===2?lit:'#c9ccd2',-.35) }
    face(d.u1-.3,y,-9.1,.26,.3,.2,'#1c1d21'); box(d.u1-.3,y+.16,-8.995,.2,.2,.012,packed?'#ff5a3a':'#4a2a2a')
    box(c-.32,y+.1,-8.98,.36,.2,.05,'#1c1d21'); box(c-.34,y+.1,-8.95,.17,.045,.012,red); box(c-.44,y+.1,-8.95,.075,.075,.012,red,0,0,pi/4)
    add('pipe',[c+.45,y+.03,-8.98],[.13,.06,.13],red); add('bell',[c+.45,y+.11,-8.98],[.16,.1,.16],red)
    rod([c+.62,y,-9.05],[c+.66,y+.27,-9.2],.014,metal); add('head',[c+.66,y+.29,-9.21],[.055,.065,.055],'#1c1d21')
    for (const [x,r] of [[d.u0+.72,.1],[c-.08,-.06]] as const) { box(x,y+.006,-9.12,.3,.012,.21,'#f1eee6',0,r); for (let q=0;q<5;q++) box(x,y+.014,-9.19+q*.034,.24,.003,.006,'#8b8f98',0,r); rod([x+.18,y+.012,-9.17],[x+.2,y+.012,-9.03],.013,'#235c93') }
    for (let q=0;q<5;q++) { rod([F.side.u0+.16+q*.1,m,-9.24],[F.side.u0+.16+q*.1,m+.2,-9.24],.016,'#c9b7a2'); add('pipe',[F.side.u0+.16+q*.1,m+.25,-9.24],[.13,.012,.13],q===4?red:'#f3f0ea',new T.Quaternion().setFromEuler(new T.Euler(pi/2,0,0))) }
    face(F.side.u1-.27,m,-9.12,.36,.02,.26,'#30333b'); box(F.side.u1-.27,m+.14,-8.98,.36,.24,.015,'#30333b',.2)
    if (historic) for (const [id,x,yy,z,turn] of [['leah-bottle',d.u0+.565,y,-8.93,.1],['leah-bottle',F.side.u0+.62,m,-8.94,-.2],['gate5-seeds',F.side.u0+.13,m,-8.95,.2],['kol-tin',d.u1-.08,y,-8.92,.3]] as const) placeProp(group,`product:${id}`,{x,y:yy,z,turn})
    else for (const x of [F.side.u0+.68,d.u1-.62]) { add('pipe',[x,(x<.4?m:y)+.1,-9.2],[.065,.2,.065],'#c8344a'); add('pipe',[x,(x<.4?m:y)+.225,-9.2],[.03,.07,.03],'#c8344a'); add('pipe',[x,(x<.4?m:y)+.1,-9.2],[.068,.07,.068],'#f3f0ea') }
    rod([F.redBox.u0+.3,F.redBox.h,-9.1],[F.redBox.u0+.3,F.redBox.h+.34,-9.1],.03,grey); add('head',[F.redBox.u0+.3,F.redBox.h+.39,-9.1],[.13,.15,.13],packed?'#ff4430':'#8c2a26')
    for (const x of [F.side.u0+.3,F.side.u1-.25,d.u0+.35,d.u0+.95,d.u0+1.5,d.u1-.3]) { box(x,.45,-9.74,.4,.045,.38,'#2a2c33'); box(x,.72,-9.93,.4,.36,.04,'#2a2c33',-.1); for (const j of [-.17,.17]) { rod([x+j,.44,-9.6],[x+j,0,-9.57],.022,grey); rod([x+j,.6,-9.92],[x+j,0,-9.96],.022,grey) }
      if (packed && !props) sitter(x,.46,-9.72,x>d.u1-.4||x<0?'#26345a':'#5d6067','#1e2026','table') }
    if (!props) { const bx=-11.35, z=-8.75 // the rack of match balls past the far bench
      for (const s of [-.42,.42]) { rod([bx+s,0,z-.13],[bx+s,.8,z],.03,grey); rod([bx+s,0,z+.13],[bx+s,.8,z],.03,grey) }
      for (const [q,yy] of [[0,.24],[1,.52],[2,.8]] as const) { rod([bx-.42,yy,z],[bx+.42,yy,z],.025,grey); for (let j=0;j<3-(q===2?1:0);j++) add('head',[bx-.27+j*.27,yy+.13,z],[.24,.24,.24],mix('#d66528',.85+rnd()*.25)) } } }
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
          c.textAlign='center';c.font=headFont(43);c.fillStyle=paper;c.fillText(kit.initials,192,132,260)
          c.font=headFont(222);c.fillText(String(j+1),192,337)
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
  for(const b of F.benches) panel(contact,[b.u,.034,F.benchV+.1],b.half*2+1.8,1.5,0,-pi/2)
  panel(contact,[(F.side.u0+F.desk.u1)/2,.033,-9.05],5,1.6,0,-pi/2)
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
    turned?.at(t)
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
