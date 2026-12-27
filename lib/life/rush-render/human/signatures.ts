import * as THREE from 'three'
import type {Unit} from './face'

// The same small tell survives a change of clothes or age. Keep it below authored acting.
type Cut = 'piping' | 'rib' | 'panel' | 'check' | 'stripe' | 'plain'
type Signature = readonly [Unit, number, Cut, number, number]
export const signatures: Record<string, Signature> = {
  amit:['mouthPressRight',.13,'check',.16,.83],
  efi:['browDownRight',.12,'piping',.28,.68],
  keren:['mouthDimpleLeft',.17,'rib',.12,.91],
  teacher:['browOuterUpRight',.16,'rib',.19,.94],
  usher:['mouthPressLeft',.12,'panel',.22,.72],
  vendor:['cheekSquintRight',.14,'stripe',.24,.84],
  yosef:['browDownRight',.16,'plain',.17,.73],
  barry:['mouthSmileLeft',.15,'check',.22,.92],
  liron:['browOuterUpLeft',.18,'plain',.11,.63],
  'crowd-aliza':['mouthDimpleRight',.13,'rib',.17,.89],
  melamed:['cheekSquintLeft',.12,'stripe',.21,.93],
  shachor:['mouthDimpleRight',.17,'plain',.24,.86],
  'omer-hermesh':['browOuterUpRight',.11,'panel',.16,.82],
  organiser:['browDownLeft',.1,'piping',.32,.56],
  soko:['eyeSquintLeft',.19,'check',.25,.78],
  freddy:['mouthPressRight',.14,'stripe',.13,.66],
  'crowd-dudu':['mouthSmileRight',.17,'panel',.21,.81],
  'crowd-limor':['mouthDimpleLeft',.15,'stripe',.18,.74],
  yaron:['mouthPressLeft',.16,'panel',.14,.86],
  asaf:['eyeSquintRight',.19,'piping',.2,.53],
  uli:['browOuterUpLeft',.29,'check',.27,.85],
  yonatan:['mouthDimpleRight',.18,'piping',.19,.65],
  melanie:['browOuterUpRight',.15,'rib',.15,.82],
  dor:['mouthSmileRight',.12,'panel',.25,.96],
  'crowd-erez':['eyeSquintRight',.14,'check',.18,.96],
  'crowd-inbal':['browInnerUp',.11,'panel',.32,.7],
  'crowd-lior':['mouthPressRight',.16,'rib',.1,.92],
  'crowd-shani':['eyeSquintRight',.15,'panel',.19,.88],
  'crowd-noam':['mouthSmileLeft',.14,'stripe',.25,.84],
  'crowd-maya':['cheekSquintLeft',.16,'rib',.14,.95],
  metuki:['mouthDimpleLeft',.3,'plain',.1,.87],
  roma:['browOuterUpLeft',.14,'panel',.23,.62],
  lina:['mouthSmileRight',.13,'piping',.23,.72],
  nico:['cheekSquintLeft',.13,'panel',.17,.91],
  tamar:['mouthSmileLeft',.1,'rib',.22,.98],
  alex:['browDownLeft',.13,'plain',.18,.95],
  michal:['browOuterUpRight',.17,'stripe',.11,.69],
  adam:['mouthPressRight',.14,'plain',.09,.64],
  'fan-azoulay':['mouthDimpleLeft',.14,'check',.28,.84],
  'fan-erez-haifa':['eyeSquintLeft',.13,'stripe',.16,.91],
  'shlomi-tattoo':['mouthPressLeft',.18,'plain',.23,.79],
  yevgeny:['browDownLeft',.14,'piping',.26,.59],
  'neta-katamin':['eyeSquintRight',.12,'stripe',.26,.87],
  'gur-katamin':['mouthSmileRight',.14,'rib',.13,.85],
  veteran:['mouthSmileRight',.13,'check',.13,.94],
  coach:['browOuterUpLeft',.16,'piping',.33,.58],
  'pl-winger':['browOuterUpRight',.14,'stripe',.3,.54],
  'pl-keeper':['mouthPressRight',.17,'panel',.31,.61],
  'pl-stopper':['mouthDimpleRight',.13,'check',.3,.77],
  'bb-guard':['mouthSmileLeft',.18,'piping',.15,.57],
  'bb-centre':['cheekSquintRight',.17,'rib',.28,.63],
  'bb-forward':['browInnerUp',.13,'piping',.27,.59],
  'bb-shooter':['browDownLeft',.11,'stripe',.29,.71],
  'ilan-broadcast':['mouthDimpleRight',.15,'stripe',.12,.75],
  hero:['mouthDimpleRight',.1,'plain',.1,.84],
  father:['browInnerUp',.11,'check',.19,.8],
  mother:['cheekSquintLeft',.12,'rib',.12,.93],
  friend:['mouthSmileLeft',.14,'panel',.14,.86],
  rival:['browDownRight',.12,'piping',.2,.69],
  wild:['mouthSmileRight',.17,'stripe',.19,.75],
  'ath-kiosk':['cheekSquintLeft',.13,'stripe',.13,.91],
  'ath-neighbour':['browOuterUpRight',.1,'rib',.11,.86],
  kobi:['mouthDimpleLeft',.12,'plain',.12,.82],
  rachel:['cheekSquintLeft',.12,'rib',.14,.93],
  kiosk:['cheekSquintRight',.16,'check',.16,.86],
  neighbour:['browOuterUpLeft',.13,'plain',.12,.91],
  pogi:['mouthSmileRight',.16,'panel',.18,.83],
  ofir:['browOuterUpRight',.13,'piping',.17,.72],
  ilan:['mouthPressLeft',.11,'stripe',.14,.78],
}
export function signatureName(id:string) {
  return id.replace(/^look-hta-/,'').replace(/-(adult|teen|15|18|90s|00s|10s|20s)$/,'')
}

// One program for all cuts, measured in the garment's bind pose so the weave follows the bones.
export function dressTop(m:THREE.MeshStandardMaterial,g:THREE.BufferGeometry,s:Signature,lite:boolean) {
  const [, ,cut,strength,roughness]=s
  m.roughness=roughness
  if(lite)return
  if(!g.boundingBox)g.computeBoundingBox()
  const b=g.boundingBox
  if(!b || b.max.y-b.min.y<1e-5)return
  const size=1/(b.max.y-b.min.y)
  const pattern=new THREE.Vector4(b.min.y,size,['plain','rib','panel','check','stripe','piping'].indexOf(cut),strength)
  const base=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=(shader,renderer)=>{
    base.call(m,shader,renderer)
    shader.uniforms.lifeCut={value:pattern}
    shader.vertexShader='uniform vec4 lifeCut; varying vec2 lifeSeam;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      lifeSeam=vec2(position.x,position.y-lifeCut.x)*lifeCut.y;`)
    shader.fragmentShader='uniform vec4 lifeCut; varying vec2 lifeSeam;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 thread=lifeSeam*vec2(12.,10.);
      vec2 aa=fwidth(thread);
      vec2 weave=(1.-smoothstep(vec2(.12),vec2(.48),aa))*(.5+.5*cos(thread*6.283185));
      float hem=1.-smoothstep(.012,.036,abs(lifeSeam.y-.065));
      float band=1.-smoothstep(.09,.11,abs(lifeSeam.y-.66));
      float stitch=1.-smoothstep(.006,.017+min(.04,aa.y*.05),abs(abs(lifeSeam.y-.67)-.032));
      float cutType=lifeCut.z;
      float shade=cutType<.5?hem:cutType<1.5?weave.x*.6+hem*.4:cutType<2.5?band:
        cutType<3.5?(weave.x+weave.y)*.5:cutType<4.5?weave.x:stitch;
      diffuseColor.rgb *= 1.-lifeCut.w*shade;`)
  }
  m.customProgramCacheKey=()=>key+'-life-cut-v1'
}

/** a cardigan worn open over a blouse (Mum's sheet): the front between its edges, and the collar, are the blouse's cloth */
export function openFront(m: THREE.MeshStandardMaterial, blouse: string) {
  // her top as it was packed: the middle of her at 0, from the hem to the collar -.567 to .567
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), at = new THREE.Vector4(-.567, 1 / 1.134, 0, 0), cloth = new THREE.Color(blouse)
  m.onBeforeCompile = (shader, renderer) => {
    base.call(m, shader, renderer); shader.uniforms.frontAt = {value: at}; shader.uniforms.blouse = {value: cloth}
    shader.vertexShader = 'uniform vec4 frontAt; varying vec3 vFront;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFront=vec3(position.x-frontAt.z,position.y-frontAt.x,position.z-frontAt.w)*frontAt.y;`)
    shader.fragmentShader = 'uniform vec3 blouse; varying vec3 vFront;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float gap=mix(.075,.13,smoothstep(.15,.8,vFront.y)), side=abs(vFront.x), soft=fwidth(side)+.003;
      float shown=(1.-smoothstep(gap-soft,gap+soft,side))*step(0.,vFront.z);
      shown=max(shown,smoothstep(.9,.92,vFront.y)*(1.-smoothstep(.125,.14,side)));
      float fold=.93+.07*sin(vFront.x*95.+3.*sin(vFront.y*9.)), button=1.-smoothstep(.004,.009,length(vec2(vFront.x,mod(vFront.y,.13)-.065)));
      float edge=1.-.45*(1.-smoothstep(0.,.018,abs(side-gap)))*step(0.,vFront.z)*(1.-smoothstep(.86,.9,vFront.y));
      float grain=dot(sampledDiffuseColorLuma(),vec3(.3333));
      diffuseColor.rgb=mix(diffuseColor.rgb*edge,blouse*fold*(1.-.35*button)*grain,shown);`)
      .replace('void main() {', `vec3 sampledDiffuseColorLuma(){
#ifdef USE_MAP
      return vec3(clamp(dot(texture2D(map,vMapUv).rgb,vec3(.3333))*1.15,.55,1.));
#else
      return vec3(1.);
#endif
      }\nvoid main() {`)
  }
  m.customProgramCacheKey = () => key + '-front-v1'
}

/**
 * The cloth under a raised arm: the bodies' tops were baked with the arms down, so the texture is black (with specks of
 * skin) where the sleeve meets the side, and it showed every time somebody cheered. The map of a tinted top is only its
 * shading, so it is read as a grey that never falls under a deep fold.
 */
const opened = new WeakMap<THREE.Material, unknown>()
export function openSleeves(m: THREE.MeshStandardMaterial) {
  // one material is shared by many people, and another finish may have been laid on it since
  if (opened.get(m) === m.onBeforeCompile) return
  // cloth has an inside: through a raised sleeve and an open collar one saw the street behind him (24.12.2026)
  m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide
  const base = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.onBeforeCompile = (shader, renderer) => {
    base.call(m, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      float clothFold=max(.58,dot(texture2D(map,vMapUv).rgb,vec3(.3333)));
      diffuseColor.rgb*=clothFold;
    #endif`)
  }
  opened.set(m, m.onBeforeCompile)
  m.customProgramCacheKey = () => key + '-life-sleeve-v1'
}

/**
 * A steward's work clothes over his own top (the gate, `acts/arena.ts`): a dark long-sleeved top, and over the trunk the
 * open-sided bib with two grey reflective bands, the straps over the shoulders and the zip. Drawn in the garment's bind
 * pose, so it bends with him and costs no extra body.
 */
export function stewardBib(m: THREE.MeshStandardMaterial, g: THREE.BufferGeometry) {
  if (!g.boundingBox) g.computeBoundingBox()
  const b = g.boundingBox
  if (!b || b.max.y - b.min.y < 1e-5) return
  const range = {value: new THREE.Vector2(b.min.y, 1 / (b.max.y - b.min.y))}, bib = {value: new THREE.Color('#e4571f')}, band = {value: new THREE.Color('#d9dde0')}
  const base = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.onBeforeCompile = (shader, renderer) => {
    base.call(m, shader, renderer)
    Object.assign(shader.uniforms, {bibRange: range, bibCol: bib, bibBand: band})
    shader.vertexShader = 'uniform vec2 bibRange; varying vec3 bibAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      bibAt=vec3(position.x*bibRange.y,(position.y-bibRange.x)*bibRange.y,position.z);`)
    shader.fragmentShader = 'uniform vec3 bibCol; uniform vec3 bibBand; varying vec3 bibAt;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float bx=abs(bibAt.x), by=bibAt.y;
      float trunk=1.-smoothstep(.285,.295,bx+max(0.,by-.62)*.12);
      float neck=1.-smoothstep(.0,.012,by-(.78+bx*1.05));
      float worn=trunk*neck*smoothstep(.045,.055,by);
      float strips=max(1.-smoothstep(.028,.034,abs(by-.2)),1.-smoothstep(.028,.034,abs(by-.42)));
      strips=max(strips,(1.-smoothstep(.028,.034,abs(bx-.17)))*step(.42,by));
      vec3 bibc=mix(bibCol,bibBand,strips);
      bibc*=1.-.55*(1.-smoothstep(.004,.009,bx))*step(0.,bibAt.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,bibc,worn);`)
  }
  m.customProgramCacheKey = () => key + '-life-bib-v1'
}

// Worn indigo is strongest at bends. The mesh's original atlas selects denim;
// skin, shoes, black trousers and Kobi's tracksuit keep their original finish.
export function wornDenim(m: THREE.MeshStandardMaterial,g: THREE.BufferGeometry) {
  if(!g.boundingBox)g.computeBoundingBox()
  const b=g.boundingBox
  if(!b || b.max.y-b.min.y<.001)return
  const range=new THREE.Vector2(b.min.y,1/(b.max.y-b.min.y))
  const base=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=(shader,renderer)=>{
    base.call(m,shader,renderer)
    shader.uniforms.jeanRange={value:range}
    shader.vertexShader='uniform vec2 jeanRange; varying float jeanHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      jeanHeight=(position.y-jeanRange.x)*jeanRange.y;`)
    shader.fragmentShader='varying float jeanHeight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float indigoMask=smoothstep(.018,.105,diffuseColor.b-diffuseColor.r);
      float bend=1.-smoothstep(.0,.155,abs(jeanHeight-.43));
      float hemWear=1.-smoothstep(.01,.08,abs(jeanHeight-.06));
      float foldFade=1.-smoothstep(.004,.024,fwidth(jeanHeight));
      float creasing=sin(jeanHeight*210.)*foldFade*(bend+hemWear);
      diffuseColor.rgb+=indigoMask*(vec3(.023,.026,.03)*bend+vec3(.011)*hemWear+diffuseColor.rgb*.08*creasing);`)
  }
  m.customProgramCacheKey=()=>key+'-life-worn-v1'
}
