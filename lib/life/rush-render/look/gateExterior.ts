import {headFont} from '../../type'
import {still} from './painted'
import * as THREE from 'three'
import type {StandPlan} from '@/lib/life/hood/places/stand'
import {kitSurface} from './groundKit'

// Street portal shared by the live scene and the camera survey.
export function mountGate(scene:THREE.Scene,inside:StandPlan,wallZ:number,box:THREE.BoxGeometry,
  keep:<T extends {dispose():void}>(v:T)=>T, std:(colour:string,o?:THREE.MeshStandardMaterialParameters)=>THREE.MeshStandardMaterial,
  trim:string,club?:string,lite=false){

      // the gate is a way in: the wall in two halves and a lintel, the frame as two posts and a beam, and the ground behind it
      const leo = club==='panathinaikos'
      const wm = keep(std(leo?'#ece7da':club?'#b9b5ac':'#3c3f48')), fm = keep(std(leo?'#1f6b42':trim)), gw = inside.gate.w, gh = inside.gate.h
      for (const sx of [-1, 1]) { const h = new THREE.Mesh(box, wm); h.scale.set((46 - gw) / 2 - 0.3, 10, 2); h.position.set(sx * (gw / 2 + 0.15 + (46 - gw) / 4), 5, wallZ); h.receiveShadow = true; scene.add(h)
        const post = new THREE.Mesh(box, fm); post.scale.set(1.3, 7, 2.4); post.position.set(sx * (gw / 2 + 0.69), 3.5, wallZ + 0.1); scene.add(post) }
      const lintel = new THREE.Mesh(box, wm); lintel.scale.set(gw + 0.6, 9.7 - gh, 2); lintel.position.set(0, gh + 0.3 + (9.7 - gh) / 2, wallZ); scene.add(lintel)
      const beam = new THREE.Mesh(box, fm); beam.scale.set(gw + 2.6, 1.6, 2.4); beam.position.set(0, gh + 0.8, wallZ + 0.1); scene.add(beam)
      // (the posts and the beam stand proud of the wall all round: with one inner face between them they fought for it)
      // over the tunnel's own roof the opening is closed: the sky stood in it, between the gate and the stand (24.12.2026)
      const transom = new THREE.Mesh(box, wm); transom.scale.set(gw, gh - 3.75, 0.24); transom.position.set(0, (gh + 3.75) / 2, wallZ - 0.6); transom.receiveShadow = true; scene.add(transom)
      if (leo) {
        void kitSurface(wm, 'leoforos-wall', {lite, keep, repeat: [20 / 12, 10 / 12]})
        const stone = keep(std('#c4c0b5', {roughness: 0.95})), steel = keep(std('#2b7a4a', {metalness: 0.25, roughness: 0.55})), rim = keep(std('#174b30', {metalness: 0.3, roughness: 0.45})), iron = keep(std('#2b2f2d', {metalness: 0.5, roughness: 0.5}))
        const lots = new Map<THREE.Material, THREE.Matrix4[]>(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 0, 1)
        const put = (m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, tilt = 0) => { const l = lots.get(m) ?? []; l.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, wallZ + z), q.setFromAxisAngle(ax, tilt).clone(), new THREE.Vector3(sx, sy, sz))); lots.set(m, l) }
        put(stone, 0, gh + 1.72, 0.2, gw + 3.3, 0.26, 2.9)
        put(stone, 0, 0.03, 1.5, gw, 0.06, 0.5)
        for (const s of [-1, 1]) {
          put(stone, s * (gw / 2 + 0.65), 0.45, 0.12, 1.5, 0.9, 2.62)
          put(stone, s * (gw / 2 + 0.65), 4.95, 0.12, 1.42, 0.22, 2.54)
          // the leaf of the gate, folded back against the wall: a sheet of steel in its frame, a brace across it, three hinges
          const c = s * (gw / 2 + 2.36), w = 2, h = 4.7
          put(steel, c, h / 2 + 0.12, 1.12, w, h, 0.05)
          for (const y of [0.18, 1.7, 3.2, h + 0.06]) put(rim, c, y, 1.17, w, 0.11, 0.07)
          for (const k of [-1, -0.33, 0.33, 1]) put(rim, c + k * (w / 2 - 0.05), h / 2 + 0.12, 1.17, k * k === 1 ? 0.1 : 0.05, h, 0.07)
          put(rim, c, 2.45, 1.16, 2.35, 0.07, 0.05, s * 0.64)
          for (const y of [0.6, 2.4, 4.2]) put(iron, s * (gw / 2 + 1.33), y, 1.2, 0.12, 0.26, 0.16)
          put(iron, c + s * 0.82, 1.35, 1.22, 0.05, 0.4, 0.06)
          // the two lamps over the name, on their arms
          put(iron, s * 2.6, gh + 2.15, 1.65, 0.05, 0.05, 0.9); put(iron, s * 2.6, gh + 2.05, 2.05, 0.7, 0.16, 0.24)
        }
        // the transom's own steel: bars from the beam to the tunnel's roof
        for (let k = -6; k <= 6; k++) put(rim, k * gw / 13, (gh + 3.75) / 2, -0.44, 0.05, gh - 3.75, 0.05)
        for (const [m, l] of lots) { const im = new THREE.InstancedMesh(box, m, l.length); l.forEach((v, i) => im.setMatrixAt(i, v)); im.receiveShadow = true; im.name = 'leoforos-main-gate'; im.computeBoundingSphere(); scene.add(im) }
      }

  if(!club)return
  const ath=leo
  const c=document.createElement('canvas');c.width=1024;c.height=128
  const ctx=c.getContext('2d')
  if(!ctx)return
  ctx.fillStyle=ath?'#105035':'#802b2b';ctx.fillRect(0,0,1024,128)
  ctx.fillStyle='#efece0';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=headFont(61)
  ctx.fillText(ath?'ΑΠΟΣΤΟΛΟΣ ΝΙΚΟΛΑΪΔΗΣ':'אצטדיון בלומפילד',512,65,944)
  const map=still(keep(new THREE.CanvasTexture(c)));map.colorSpace=THREE.SRGBColorSpace
  const name=new THREE.Mesh(keep(new THREE.PlaneGeometry(8,1)),keep(new THREE.MeshBasicMaterial({map,toneMapped:false})))
  name.position.set(0,gh+.8,wallZ+1.32);scene.add(name)
}
