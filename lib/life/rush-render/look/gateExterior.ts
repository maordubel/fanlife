import * as THREE from 'three'
import type {StandPlan} from '@/lib/life/hood/places/stand'

// Street portal shared by the live scene and the camera survey.
export function mountGate(scene:THREE.Scene,inside:StandPlan,wallZ:number,box:THREE.BoxGeometry,
  keep:<T extends {dispose():void}>(v:T)=>T, std:(colour:string)=>THREE.MeshStandardMaterial,
  trim:string,club?:string){

      // the gate is a way in: the wall in two halves and a lintel, the frame as two posts and a beam, and the ground behind it
      const wm = keep(std(club==='panathinaikos'?'#d4d0c0':club?'#b9b5ac':'#3c3f48')), fm = keep(std(trim)), gw = inside.gate.w, gh = inside.gate.h
      for (const sx of [-1, 1]) { const h = new THREE.Mesh(box, wm); h.scale.set((46 - gw) / 2, 10, 2); h.position.set(sx * (gw / 2 + (46 - gw) / 4), 5, wallZ); h.receiveShadow = true; scene.add(h)
        const post = new THREE.Mesh(box, fm); post.scale.set(1.3, 7, 2.4); post.position.set(sx * (gw / 2 + 0.65), 3.5, wallZ + 0.1); scene.add(post) }
      const lintel = new THREE.Mesh(box, wm); lintel.scale.set(gw, 10 - gh, 2); lintel.position.set(0, gh + (10 - gh) / 2, wallZ); scene.add(lintel)
      const beam = new THREE.Mesh(box, fm); beam.scale.set(gw + 2.6, 1.6, 2.4); beam.position.set(0, gh + 0.8, wallZ + 0.1); scene.add(beam)

  if(!club)return
  const ath=club==='panathinaikos'
  const c=document.createElement('canvas');c.width=1024;c.height=128
  const ctx=c.getContext('2d')
  if(!ctx)return
  ctx.fillStyle=ath?'#105035':'#802b2b';ctx.fillRect(0,0,1024,128)
  ctx.fillStyle='#efece0';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 61px sans-serif'
  ctx.fillText(ath?'ΑΠΟΣΤΟΛΟΣ ΝΙΚΟΛΑΪΔΗΣ':'אצטדיון בלומפילד',512,65,944)
  const map=keep(new THREE.CanvasTexture(c));map.colorSpace=THREE.SRGBColorSpace
  const name=new THREE.Mesh(keep(new THREE.PlaneGeometry(8,1)),keep(new THREE.MeshBasicMaterial({map,toneMapped:false})))
  name.position.set(0,gh+.8,wallZ+1.32);scene.add(name)
}
