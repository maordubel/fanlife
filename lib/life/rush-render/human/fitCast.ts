import * as THREE from 'three'

// Fractional changes in girth, never bone length. The same field dresses skin and sleeves.
type Build = [arm: number, forearm: number, chest: number, waist: number, thigh: number]
const fits: Record<string, Build> = {
  'cast:moshe-sinai':[.025,.01,.045,.02,.08],
  'cast:shalom-tikva':[-.075,-.04,-.05,-.135,.06],
  'cast:shavit-elimelech':[.065,.055,.08,-.075,.095],
  'cast:shaul-eisenberg':[.13,.09,.16,.32,.115],
  'cast:eli-tabib':[-.08,-.06,-.045,-.045,-.1],
  'cast:ofer-yannay':[.105,.075,.15,.205,.115],
  'cast:yosef':[.04,.02,.025,-.105,-.05],
  'cast:metuki':[0.04,0.04,0.05,0.11,0.14],
  'cast:uli':[-0.03,0.01,0.01,-0.06,-0.02],
  'cast:gur-katamin':[0.04,0.03,0.09,-0.01,0.09],
  'cast:yaron':[-0.09,-0.05,-0.05,-0.08,-0.04],
  'cast:teacher':[-0.04,-0.03,0.01,-0.03,0],
  'cast:melanie':[0.01,0,0.03,-0.06,0.04],
  'cast:soko':[-0.17,-0.14,-0.12,-0.12,-0.12],
  'cast:dor':[-0.11,-0.06,-0.09,-0.12,-0.1],
  'cast:neta-katamin':[-0.08,-0.05,-0.07,-0.09,-0.04],
  'cast:crowd-lior':[-0.1,-0.06,-0.06,-0.08,-0.07],
  'cast:crowd-noam':[0.04,0.03,0.045,0.18,0.11],
  'cast:liron':[-0.095,-0.06,-0.095,-0.11,-0.13],
  'cast:freddy':[-0.04,-0.04,-0.03,0.04,-0.03],
  'cast:omer-hermesh':[-0.07,-0.01,-0.06,-0.08,-0.03],
  'cast:adam':[0.06,0.04,0.05,0.04,0.02],
  'cast:alex':[-0.02,0.01,-0.04,0.06,0],
  'cast:crowd-limor':[0.08,0.07,0.04,0.02,0.06],
  'cast:crowd-inbal':[0.05,0.04,0.02,-0.04,0.08],
  'cast:crowd-shani':[-0.04,0.01,-0.04,-0.06,-0.03],
  'cast:lina':[-0.01,-0.03,0.01,-0.05,0.01],
  'cast:michal':[-0.05,-0.01,-0.02,-0.04,-0.02],
  'cast:tamar':[0.01,0.02,-0.02,0.05,0.04],
  'cast:crowd-aliza':[0.07,0.08,0.11,0.23,0.14],
  'cast:crowd-maya':[-0.04,0.01,-0.03,-0.05,-0.03],
  'cast:shachor':[0.16,0.13,0.2,0.39,0.2],
  'cast:crowd-dudu':[0.12,0.08,0.19,0.24,0.14],
  'cast:organiser':[0.04,0.02,0.05,-0.04,0.05],
  'cast:asaf':[0.18,0.16,0.17,0.13,0.11],
  'cast:fan-azoulay':[0.045,0.04,0.065,0.08,0.16],
  'cast:fan-erez-haifa':[-0.08,-0.06,-0.06,-0.06,-0.06],
  'cast:shlomi-tattoo':[0.11,0.14,0.07,-0.04,0.05],
  'cast:yevgeny':[0.06,0.04,0.08,-0.07,0.04],
  'cast:melamed':[-0.12,-0.02,-0.11,-0.18,-0.09],
  'cast:vendor':[0.05,0.13,0.03,0.05,0.03],
  'cast:crowd-erez':[0.11,0.12,0.08,0.02,0.06],
  'cast:roma':[0,0.02,0,-0.06,0.03],
  'cast:nico':[0.17,0.14,0.21,0.23,0.13],
  'cast:coach':[0.04,0.06,0.06,0.03,0.06],
  'cast:ilan-broadcast':[-0.03,0,0,0.06,-0.03],
  'cast:usher':[0.07,0.07,0.08,0.08,0.05],
  'cast:veteran':[-0.15,-0.09,-0.12,-0.04,-0.11],
  // the sportsmen (castBook.ts pl-, bb-): shoulders and thighs of people who train, a waist to match
  'cast:pl-winger':[.08,.07,.085,-.1,.13],'cast:pl-keeper':[.15,.11,.1,-.07,.11],'cast:pl-stopper':[.16,.13,.1,.07,.12],
  'cast:bb-guard':[.08,.1,.075,-.1,.1],'cast:bb-centre':[.08,.13,.11,-.07,.12],'cast:bb-forward':[.05,.09,.085,-.12,.09],
  'cast:bb-shooter':[.02,.05,.02,-.06,.09],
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
export function fitCast(model: THREE.Object3D, id: string, cache: Map<THREE.BufferGeometry, THREE.BufferGeometry>) {
  const name=id.replace(/^look-/,'').replace(/-(00|10|20|90)s$/,'')
  const fit=fits[name] ?? fits[name.replace(/-teen$/,'')] ?? fits[name.replace(/^hero-/,'hta-pogi-')]
  if(!fit)return
  const p=new THREE.Vector3(), delta=new THREE.Vector3(), v=new THREE.Vector3()
  model.traverse(o=>{
    const mesh=o as THREE.SkinnedMesh
    if(!mesh.isSkinnedMesh || !/^(Body|Clothes|Look_apron)/.test(mesh.name))return
    const src=mesh.geometry, hit=cache.get(src)
    if(hit){mesh.geometry=hit;return}
    const {position,skinWeight,skinIndex}=src.attributes
    if(!position || !skinWeight || !skinIndex)return
    const axes=mesh.skeleton.bones.map((bone,i)=>{
      const part=bone.name.replace(/_[lr]$/,'')
      const sleeve=name.startsWith('cast:')&&mesh.name.startsWith('Clothes')?(fit[0]>0?1.15:.92):1 // a sleeve grows more than the arm in it
      const amount=part==='upperarm'?fit[0]*sleeve:part==='lowerarm'?fit[1]:part==='spine_03'||part==='spine_02'?fit[2]:part==='pelvis'&&name.startsWith('cast:')?fit[3]*.43:part==='spine_01'?fit[3]:part==='thigh'?fit[4]:0
      if(!amount)return null
      const local=mesh.skeleton.boneInverses[i]!.clone().multiply(mesh.bindMatrix)
      return {local,back:local.clone().invert(),amount}
    })
    const girth:Record<string,number>={'cast:fan-azoulay':.405,'cast:shachor':.28,'cast:nico':.15,'cast:metuki':.125,'cast:liron':-.085,'cast:crowd-dudu':.19,'cast:crowd-aliza':.13,'cast:crowd-noam':.18}
    const coef=girth[name]??0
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
