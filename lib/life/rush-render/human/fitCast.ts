import * as THREE from 'three'
import type {Anatomy} from './anatomy'

// Fractional changes in girth, never bone length. The same field dresses skin and sleeves.
// `shoulder` sets the arms further apart or closer (of half the shoulders' width); `belly` fills or empties the middle, mostly to the front.
type Build = readonly [arm: number, forearm: number, chest: number, waist: number, thigh: number, shoulder?: number, belly?: number]
export const fits: Record<string, Build> = {
  'cast:moshe-sinai':[.025,.01,.045,.02,.08],
  'cast:shalom-tikva':[-.075,-.04,-.05,-.135,.06],
  'cast:shavit-elimelech':[.065,.055,.08,-.075,.095],
  'cast:shaul-eisenberg':[.13,.09,.16,.32,.115],
  'cast:eli-tabib':[-.08,-.06,-.045,-.045,-.1],
  'cast:ofer-yannay':[.105,.075,.15,.205,.115],
  // every person of the book has a build of his own, to his description (owner, 27.12.2026): nobody borrows another's outline
  'cast:rachel':[-.03,-.02,0,-.06,0,-.02,-.05], // the mother: slight, quick
  'cast:amit':[-.1,-.05,-.08,-.06,-.08,-.04,0], // a thin boy behind a paper
  'cast:efi':[.12,.12,.12,.06,.08,.07,0], // the hall man: broad, he carries things
  'cast:keren':[-.05,-.03,-.03,-.08,-.03,-.02,-.06], // light and quick
  'cast:teacher':[-.06,-.04,-.02,-.04,-.02,-.03,0], // narrow, straight-backed
  'cast:usher':[.07,.07,.08,.12,.05,.02,.07], // thickset, a life on his feet at a gate
  'cast:vendor':[.07,.15,.06,.12,.06,.02,.09], // a round front, forearms that carry trays
  'cast:yosef':[.07,.05,.08,-.1,-.02,.07,-.03], // tall, wide shoulders, no belt needed
  'cast:barry':[-.1,-.06,-.1,-.08,-.08,-.06,-.04], // small in his own jacket
  'cast:liron':[-.095,-.06,-.095,-.13,-.13,-.02,-.085], // long and lean
  'cast:crowd-aliza':[.07,.08,.11,.2,.12,-.02,.1], // short and full
  'cast:melamed':[-.12,-.04,-.12,-.18,-.1,-.05,-.04], // skin and bone under the hair
  'cast:shachor':[.18,.14,.2,.26,.2,.08,.16], // a very big man, not a ball
  'cast:omer-hermesh':[-.03,.02,-.02,-.1,-.03,.03,-.03], // spare and fit
  'cast:organiser':[.16,.14,.18,.2,.17,.04,.1], // heavy through the chest and the belly
  'cast:soko':[-.17,-.14,-.12,-.12,-.14,-.07,-.03], // a boy the wind moves
  'cast:freddy':[-.05,-.04,-.02,.04,-.06,.01,.04], // thin legs, the start of a belly
  'cast:crowd-dudu':[.12,.08,.17,.2,.14,.03,.17], // a barrel
  'cast:crowd-limor':[.04,.04,.03,-.04,.07,0,-.05], // strong and shapely
  'cast:yaron':[-.06,-.02,-.02,-.1,-.03,.02,-.04], // a soldier's build
  'cast:asaf':[.2,.18,.2,.08,.13,.1,.03], // the widest shoulders on the terrace
  'cast:uli':[-.03,.03,0,-.08,-.04,.02,-.03], // wiry
  'cast:yonatan':[-.07,-.03,-.04,-.1,-.06,.01,-.03], // lean, still growing into his height
  'cast:melanie':[-.05,-.04,.02,-.12,.01,0,-.09], // slim and upright, a small waist
  'cast:dor':[-.12,-.07,-.1,-.13,-.11,-.05,-.03], // all elbows
  'cast:crowd-erez':[.13,.14,.1,.06,.08,.06,.05], // a worker's shoulders and lunch
  'cast:crowd-inbal':[.05,.05,.03,0,.09,-.01,-.02], // short and sturdy
  'cast:crowd-lior':[-.11,-.07,-.08,-.1,-.09,-.05,-.02], // narrow, a screen's stoop
  'cast:crowd-shani':[-.04,.01,-.04,-.09,-.03,0,-.07], // fit, light on her feet
  'cast:crowd-noam':[.04,.03,.045,.14,.11,-.02,.15], // soft and round
  'cast:crowd-maya':[.04,.04,.06,.12,.1,0,.06], // warm and wide
  'cast:metuki':[.04,.04,.05,.1,.12,-.02,.1], // soft all over
  'cast:roma':[.02,.04,.03,-.08,0,.05,-.03], // tall and well made
  'cast:lina':[-.06,-.05,-.02,-.1,-.04,-.01,-.08], // slim, sharp
  'cast:nico':[.17,.14,.19,.2,.13,.07,.12], // a heavy man who is used to it
  'cast:tamar':[-.06,-.05,-.04,-.06,-.02,-.03,-.06], // slight
  'cast:alex':[0,.01,.01,.06,0,.01,.05], // forty and sitting down
  'cast:michal':[-.07,-.04,-.04,-.07,-.04,-.02,-.06], // neat and slim
  'cast:adam':[.05,.04,.08,-.04,.02,.05,-.02], // a gym before work
  'cast:fan-azoulay':[.06,.05,.08,.1,.15,-.01,.24], // short, round, fed and feeding
  'cast:fan-erez-haifa':[-.1,-.07,-.09,-.1,-.1,-.04,-.05], // thin and dry
  'cast:shlomi-tattoo':[.18,.2,.15,-.04,.08,.09,-.03], // arms
  'cast:yevgeny':[.1,.07,.12,-.05,.05,.09,-.02], // tall and strong
  'cast:neta-katamin':[-.1,-.06,-.09,-.12,-.07,-.03,-.03], // lanky
  'cast:gur-katamin':[.12,.15,.13,.06,.1,.08,.05], // a drummer: shoulders and forearms
  'cast:veteran':[-.15,-.09,-.12,-.02,-.11,-.05,.03], // old, thin, a small belly
  'cast:coach':[.07,.08,.09,.08,.09,.04,.08], // a player twenty years on
  'cast:pl-winger':[0,0,.02,-.12,.1,0,-.05], // light, all leg
  'cast:pl-keeper':[.1,.09,.1,-.08,.1,.1,-.04], // wide across the goal
  'cast:pl-stopper':[.14,.12,.12,.08,.13,.09,.07], // a centre-half who stopped
  'cast:bb-guard':[.05,.08,.05,-.1,.08,.03,-.04], // quick, compact
  'cast:bb-centre':[.12,.15,.14,-.03,.14,.1,0], // a giant
  'cast:bb-forward':[.02,.06,.05,-.13,.06,.06,-.05], // long and light
  'cast:bb-shooter':[.01,.04,.02,-.09,.07,.03,-.07], // long arms, a runner's legs
  'cast:ilan-broadcast':[-.03,0,0,.08,-.03,-.01,.07], // years in a booth
  'hta-kobi': [.04,.08,-.025,-.054,-.02],
  'hta-rachel': [-.01,-.02,.012,-.018,.015],
  'hta-kiosk': [.09,.11,.036,.055,.025],
  'hta-neighbour': [.024,-.016,-.025,.022,-.02],
  'hta-ofir-adult':[.13,.115,.07,-.04,.06],
  'hta-ofir-teen':[.06,.04,.03,-.035,.04],
  'hta-amit-adult':[-.035,-.01,-.02,.01,.025],
  'hta-efi-adult':[.12,.12,.075,.1,.06],
  'hta-keren-adult':[.015,.025,.02,-.02,.025],
  'hta-barry':[-.064,-.035,-.05,-.02,-.04],
  'hta-ilan':[.03,.04,.026,.046,.015],
  'hta-yonatan':[-.04,-.02,-.02,-.04,.01],
  'hta-ofir': [.07,.04,.034,-.01,.04],
  'hta-amit': [-.045,-.02,-.025,-.018,.055],
  'hta-efi': [.018,.03,.018,.034,.02],
  'hta-keren': [-.02,-.022,.012,-.018,.02],
  'hta-pogi-6': [.035,.024,-.02,.032,.02],
  'hta-pogi-8': [.018,.02,-.015,.025,.02],
  'hta-pogi-12': [-.028,-.02,-.025,-.018,.018],
  'hta-pogi-15': [-.052,-.026,-.036,-.035,.01],
  'hta-pogi-18': [.06,.05,.035,-.028,.04],
  'hta-pogi-adult': [.09,.085,.048,.025,.035],
  father:[.05,.075,.025,.02,.02], mother:[.015,-.01,.01,.025,.02],
  kiosk:[.065,.07,.03,.045,.02], neighbour:[-.04,-.024,-.02,.025,-.03],
  wild:[-.045,-.04,-.024,-.03,.024], rival:[.012,.03,.015,-.025,.04],
  friend:[.044,.035,.01,.02,.012], boy:[.016,.01,0,.022,.012],
  girl:[-.012,-.02,-.01,.01,.012], teen:[-.03,-.01,-.02,-.025,.025],
  father_heavy:[.07,.06,.025,.04,.03], mother_heavy:[.035,.025,.015,.025,.02],
  grandfather:[-.05,-.015,-.035,.038,-.045], grandmother:[-.02,-.035,-.015,.02,-.02]
}
const buildOf = (id: string): {name: string; fit?: Build} => {
  const name=id.replace(/^look-/,'').replace(/-(00|10|20|90)s$/,'')
  return {name, fit: fits[name] ?? fits[name.replace(/-teen$/,'')] ?? fits[name.replace(/^hero-/,'hta-pogi-')]}
}
const own = new WeakMap<Anatomy, Map<string, Anatomy>>()
/** the measures his hands are laid by (holds.ts, rig.ts), with his own build in them: on the plain body's measures a big man's arms went into his belly */
export function builtAnatomy(A: Anatomy, id: string): Anatomy {
  const {name, fit} = buildOf(id); if (!fit) return A
  let mine = own.get(A); if (!mine) own.set(A, mine = new Map()); const had = mine.get(id); if (had) return had
  const [, , chest, waist, , shoulder = 0, belly = 0] = fit, hips = name.startsWith('cast:') ? waist * .43 : 0
  // the same shares of the spine as in `fitCast`, read off the heights of its bones: girth, belly, how far it goes with the shoulders
  const at = [[A.p.pelvis!, hips, .47, 0], [A.p.spine_01!, waist, 1, 0], [A.p.spine_02!, chest, .93, .3], [A.p.spine_03!, chest, .35, .55]] as const
  const half = A.half.slice(), front = A.front.slice(), back = A.back.slice()
  for (let i = 0; i < half.length; i++) {
    const y = A.y0 + A.dy * i; let n = 0; while (n < 2 && y > at[n + 1]![0].y) n++
    const a = at[n]!, b = at[n + 1]!, t = THREE.MathUtils.clamp((y - a[0].y) / Math.max(1e-4, b[0].y - a[0].y), 0, 1), mix = (j: 1 | 2 | 3) => a[j] + (b[j] - a[j]) * t
    const girth = mix(1), swell = mix(2) * belly, axis = a[0].z + (b[0].z - a[0].z) * t
    half[i] = half[i]! * (1 + girth + swell) + A.shoulderX * shoulder * mix(3)
    front[i] = front[i]! * (1 + swell * .96) + (front[i]! - axis) * girth; back[i] = back[i]! * (1 + swell * .96) + (back[i]! - axis) * girth
  }
  const out = {...A, half, front, back}; mine.set(id, out); return out
}
export function fitCast(model: THREE.Object3D, id: string, cache: Map<THREE.BufferGeometry, THREE.BufferGeometry>) {
  const {name, fit}=buildOf(id)
  if(!fit)return
  const p=new THREE.Vector3(), delta=new THREE.Vector3(), v=new THREE.Vector3()
  model.traverse(o=>{
    const mesh=o as THREE.SkinnedMesh
    if(!mesh.isSkinnedMesh || !/^(\w+_)?(Body|Clothes|Look_apron)/.test(mesh.name))return
    const src=mesh.geometry, hit=cache.get(src)
    if(hit){mesh.geometry=hit;return}
    const {position,skinWeight,skinIndex}=src.attributes
    if(!position || !skinWeight || !skinIndex)return
    const axes=mesh.skeleton.bones.map((bone,i)=>{
      const part=bone.name.replace(/_[lr]$/,'')
      const sleeve=name.startsWith('cast:')&&/^(\w+_)?Clothes/.test(mesh.name)?(fit[0]>0?1.15:.92):1 // a sleeve grows more than the arm in it
      const amount=part==='upperarm'?fit[0]*sleeve:part==='lowerarm'?fit[1]:part==='spine_03'||part==='spine_02'?fit[2]:part==='pelvis'&&name.startsWith('cast:')?fit[3]*.43:part==='spine_01'?fit[3]:part==='thigh'?fit[4]:0
      if(!amount)return null
      const local=mesh.skeleton.boneInverses[i]!.clone().multiply(mesh.bindMatrix)
      return {local,back:local.clone().invert(),amount}
    })
    const coef=fit[6]??0
    // the arms go with the shoulders and come home by the wrist: the hand stays where its bone is, so what it holds stays in it
    const wider=fit[5]??0, bones=mesh.skeleton.bones, armL=bones.findIndex(b=>b.name==='upperarm_l'), armR=bones.findIndex(b=>b.name==='upperarm_r')
    const spot=(j:number)=>new THREE.Vector3().applyMatrix4(mesh.skeleton.boneInverses[j]!.clone().invert()).applyMatrix4(mesh.bindMatrix.clone().invert())
    const half=wider&&armL>=0&&armR>=0?Math.abs(spot(armL).x-spot(armR).x)/2:0
    const carried=bones.map(b=>/^upperarm/.test(b.name)?1:/^clavicle/.test(b.name)?.7:/^lowerarm/.test(b.name)?.45:0), torso=bones.map(b=>b.name==='spine_03'?.55:b.name==='spine_02'?.3:0)
    const middle=mesh.skeleton.bones.map(b=>b.name==='spine_01'?1:b.name==='spine_02'?.93:b.name==='spine_03'?.35:b.name==='pelvis'?.47:0)
    const pos=new THREE.BufferAttribute(new Float32Array(position.count*3),3)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);delta.set(0,0,0)
      for(let j=0;j<4;j++){
        const w=skinWeight.getComponent(i,j), a=axes[skinIndex.getComponent(i,j)]
        if(!a || w<=0)continue
        v.copy(p).applyMatrix4(a.local)
        v.x*=1+a.amount;v.z*=1+a.amount
        delta.addScaledVector(v.applyMatrix4(a.back).sub(p),w)
      }
      if(coef){
        let t=0
        for(let j=0;j<4;j++)t+=skinWeight.getComponent(i,j)*(middle[skinIndex.getComponent(i,j)]??0)
        const swell=t*coef
        p.x*=1+swell
        p.z+=swell*(p.z*.96+Math.abs(p.x)*.18)
      }
      if(half){
        let c=0,t=0
        for(let j=0;j<4;j++){const w=skinWeight.getComponent(i,j),k=skinIndex.getComponent(i,j);c+=w*(carried[k]??0);t+=w*(torso[k]??0)}
        delta.x+=half*wider*(Math.sign(p.x)*c+THREE.MathUtils.clamp(p.x/half,-1,1)*t)
      }
      p.add(delta);pos.setXYZ(i,p.x,p.y,p.z)
    }
    const geo=new THREE.BufferGeometry()
    geo.setIndex(src.index)
    for(const [key,attr] of Object.entries(src.attributes))geo.setAttribute(key,attr)
    geo.setAttribute('position',pos)
    geo.morphAttributes=src.morphAttributes;geo.morphTargetsRelative=src.morphTargetsRelative
    geo.groups=src.groups.slice()
    cache.set(src,geo);mesh.geometry=geo
  })
}
