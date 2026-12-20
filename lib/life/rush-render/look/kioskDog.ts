import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

type Point = {x:number; z:number}
type Keep = <T extends {dispose():void}>(item:T)=>T

/** One local animal per district. No network activity while the player is elsewhere. */
export function kioskDog(parent:THREE.Group, sites:Point[], keep:Keep, lite:boolean) {
  let requested=false, disposed=false, active=false
  let dog:THREE.Group|undefined, mixer:THREE.AnimationMixer|undefined
  let alert:THREE.AnimationAction|undefined, sniff:THREE.AnimationAction|undefined
  let home:Point|undefined
  let elapsed=0, attention=0
  keep({dispose(){
    disposed=true
    mixer?.stopAllAction()
    if(dog) { mixer?.uncacheRoot(dog); dog.removeFromParent() }
  }})
  async function load(site:Point) {
    const gltf=await new GLTFLoader().loadAsync('/life/fauna/kiosk-dog.glb')
    const model=gltf.scene
    const resources=new Set<{dispose():void}>()
    model.traverse(o=>{
      if(o instanceof THREE.Mesh) {
        resources.add(o.geometry)
        for(const m of Array.isArray(o.material)?o.material:[o.material]) resources.add(m)
        if(o instanceof THREE.SkinnedMesh) resources.add(o.skeleton)
      }
    })
    for(const item of resources) { if(disposed) item.dispose(); else keep(item) }
    if(disposed) return
    const idle=gltf.animations.find(a=>a.name.endsWith('|Idle'))
    const low=gltf.animations.find(a=>a.name.endsWith('|Idle_2_HeadLow'))
    if(!idle || !low) return
    const bounds=new THREE.Box3().setFromObject(model,true)
    const height=bounds.max.y-bounds.min.y
    if(!Number.isFinite(height) || height<=0) return
    const scale=.57/height
    model.scale.setScalar(scale)
    model.position.y=-bounds.min.y*scale
    const pivot=new THREE.Group()
    pivot.add(model); pivot.name='district-kiosk-dog'; pivot.visible=false
    pivot.position.set(site.x,.025,site.z)
    mixer=new THREE.AnimationMixer(model)
    alert=mixer.clipAction(idle).setEffectiveWeight(0).play()
    sniff=mixer.clipAction(low).play()
    parent.add(pivot); dog=pivot; home=site
  }
  return (p:Point|undefined, dt:number)=>{
    if(disposed || !p) return
    if(!requested) {
      const site=sites.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<(lite?13:21))
      if(site) { requested=true; void load(site).catch(()=>{ /* optional street detail */ }) }
      return
    }
    if(!dog || !home || !alert || !sniff || !mixer) return
    const dx=p.x-home.x, dz=p.z-home.z, distance=Math.hypot(dx,dz)
    dog.visible=distance<(lite?16:26)
    if(!dog.visible) return
    elapsed+=dt
    if(elapsed<(lite?1/24:1/60)) return
    active=distance<(active?5:3.5)
    attention+=((active?1:0)-attention)*(1-Math.exp(-elapsed*5))
    alert.setEffectiveWeight(attention); sniff.setEffectiveWeight(1-attention)
    if(active && distance>.6) {
      const turn=Math.atan2(dx,dz)-dog.rotation.y
      dog.rotation.y+=THREE.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-elapsed*2,elapsed*2)
    }
    mixer.update(elapsed); elapsed=0
  }
}
