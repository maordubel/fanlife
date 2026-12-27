import * as THREE from 'three'
import {leads, leadKey} from './leads'
import {parts} from './storyLook'
import {fitCast} from './fitCast'
import {castWear, MIEN} from './castWear'
import {cropOf, crownOf} from './hairline'
import {onFace, onSheet} from './faces'
import {groomOf} from './groom'

// Related looks share a profile across decades. Dimensions are fractions of half the eye spacing.
type Profile = [jaw: number, cheek: number, nose: number, brow: number, smile: number, cut: number, warmth: number, beard: number]
const profiles: Record<string, Profile> = {
  father: [.09, -.03, .14, .04, .13, .94, .08, .13],
  'hta-kobi': [-.09, -.12, .02, .21, .29, .55, .28, .34],
  'hta-pogi': [.07, .13, -.09, .12, .24, .86, 0, 0],
  hero: [-.03, .025, .02, .045, .12, .95, .08, 0],
  mother: [-.07, .04, -.04, .09, .22, .97, .04, 0],
  'hta-rachel': [.09, -.08, .12, .2, .08, 1, 0, 0],
  'hta-amit': [-.09, .07, -.06, .13, .28, .66, .32, 0],
  'hta-efi': [.06, -.06, .14, -.04, .045, .77, .05, 0],
  'hta-keren': [-.1, .055, -.12, .16, .15, .84, .28, 0],
  'hta-ofir-adult':[.136,-.078,.085,.12,.038,1,.05,.47],
  'hta-amit-adult':[-.09,.025,-.03,.095,.135,.82,.16,.17],
  'hta-keren-adult':[-.08,.04,-.11,.12,.125,.92,.19,0],
  'hta-efi-adult':[.1,-.04,.14,-.04,.089,.83,.07,.26],
  'hta-barry':[-.075,-.12,.13,.19,.115,.85,.08,.19],
  'hta-ilan':[.108,.048,.07,.043,.04,.68,0,.24],
  'hta-yonatan':[.04,.078,-.055,.16,.27,.87,.29,0],
  'hta-ofir': [.075, -.05, .085, .12, .12, 1, .18, 0],
  'hta-kiosk': [.09, .06, -.025, .17, .27, .92, .01, .08],
  kiosk: [.045, .1, .13, -.01, .1, .96, .18, .24],
  'hta-neighbour': [-.04, -.06, .12, .2, .21, .9, .06, 0],
  neighbour: [.04, .09, -.05, .075, .1, 1, .12, 0],
  friend: [.04, .06, -.07, .17, .28, 1, .16, 0],
  rival: [.09, -.08, .07, -.04, 0, 1, .03, 0],
  wild: [-.07, -.1, .09, .2, .17, .91, .21, 0],
  boy: [-.02, .06, -.04, .08, .17, 1, .08, 0],
  girl: [-.05, .06, -.04, .12, .21, 1, .18, 0],
  teen: [.015, -.06, .04, .1, .1, 1, .03, 0],
  father_heavy: [.03, .035, .07, .13, .08, 1, .06, .09],
  mother_heavy: [.025, .06, .05, .075, .13, 1, .06, 0],
  grandfather: [-.03, -.09, .13, .145, .09, 1, 0, .055],
  grandmother: [-.06, .03, .09, .15, .18, 1, 0, 0]
}
function profile(id: string) {
  // a person of the cast book on a generic body: his own face (castWear.ts)
  if (id.startsWith('cast:')) return castWear(id.slice(5))?.face
  const name = id.replace(/^look-/, '').replace(/-teen$/,'').replace(/-(00|10|20|90)s$/, '')
  return profiles[name.startsWith('hero-') ? 'hero' : name.startsWith('hta-pogi-') ? 'hta-pogi' : name]
}

// Apply the offsets in the neutral pose once. Morph deltas, bone weights, gaze and lip sync stay intact.
/** off the side view of a sheet, half eye spacings: nose out, chin back, ear up, ear back; and how lean the jaw is (a share of its width) */
const ASIDE: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  'hta-amit-adult': [.05, 0, .15, .35, .13],
  'hta-pogi-6': [.06, .2, .2, .2, .05], 'hta-pogi-8': [.08, .22, .2, .25, .07], 'hta-pogi-12': [.12, .25, .3, .4, .13], 'hta-pogi-15': [.12, .22, .3, .42, .15], 'hta-pogi-18': [.12, .2, .3, .4, .14],
}
export function portrait(model: THREE.Object3D, id: string, cache: Map<THREE.BufferGeometry, THREE.BufferGeometry>, mature=false, pilot=false, face: string | null=null, era=mature ? 2 : 0) {
  const spec = profile(id)
  const left = model.getObjectByName('eye_l'), right = model.getObjectByName('eye_r')
  if (!spec || !left || !right) return
  fitCast(model,id,cache)
  const [baseJaw, cheek, nose, brow, baseSmile, cut, warmth, baseBeard] = spec
  // a cast-book face's own features and resting expression (castWear.ts); the canon's looks have none
  const cw = id.startsWith('cast:') ? castWear(id.slice(5)) : null
  const key = pilot ? leadKey(id) : ''
  const lead = leads[key]
  const [wide, chinL, eyeO, mouthW, lipsF, slant] = cw?.shape ?? lead?.shape ?? [0, 0, 0, 0, 0, 0]
  const crop=pilot ? cropOf(id) ?? groomOf(id, era)?.line ?? null : null, sheet=new THREE.Vector2(), moved=new THREE.Vector3(), turned=new THREE.Vector3()
  const adult=id==='look-hta-pogi-adult' || id==='look-hero-adult', young=id==='look-hta-pogi-18'
  const batya=id==='look-hta-neighbour', kobi=id==='look-hta-kobi', rafi=id==='look-hta-kiosk'
  const jaw=baseJaw+(adult?.075:young?.035:0)
  const beard=id==='cast:gur-katamin'?.54:face?0:id==='look-hero-adult'?.22:adult?.49:young?.125:kobi?.21:rafi?.16:crop?0:baseBeard
  const smile=batya?.55:id==='look-hta-ofir'?.025:adult?.085:baseSmile
  const aside=face?ASIDE[id.replace(/^look-/,'')]:undefined
  model.updateMatrixWorld(true)
  const eye = left.getWorldPosition(new THREE.Vector3()), other = right.getWorldPosition(new THREE.Vector3())
  const unit = eye.distanceTo(other) * .5
  if (unit < .01 || unit > .06) return
  eye.lerp(other, .5)
  const p = new THREE.Vector3()
  const bell = (v: number) => Math.exp(-v * v)
  const ramp = THREE.MathUtils.smoothstep
  model.traverse(o => {
    const m = o as THREE.SkinnedMesh
    if (!m.isSkinnedMesh || !/^(Head|Eyes|Hair|Hair2|Hair_hat|Acc_cap_flat|Brows|Acc_moustache)$/.test(m.name)) return
    const src = m.geometry, cached = cache.get(src)
    if (cached) { m.geometry = cached; return }
    const attr = src.attributes.position!
    const count = attr.count, rest = new Float32Array(count * 3)
    let top = -Infinity, bottom = Infinity, hi = -Infinity, lo = Infinity
    for (let i = 0; i < count; i++) {
      m.getVertexPosition(i, p)
      p.sub(eye).divideScalar(unit).toArray(rest, i * 3)
      top = Math.max(top, p.y); bottom = Math.min(bottom, p.y)
      hi = Math.max(hi, attr.getY(i)); lo = Math.min(lo, attr.getY(i))
    }
    if (top - bottom < .01) return
    if (m.name === 'Eyes') {
      // The eye bones give the pupil centre. Keep this plane in bind space so it turns with the gaze.
      const uv = new Float32Array(count * 2)
      for (let i = 0; i < count; i++) {
        const x = rest[3*i]!
        uv[i*2] = x - Math.sign(x)
        uv[i*2+1] = rest[3*i+1]!
      }
      const geo = src.clone()
      geo.setAttribute('irisPlane', new THREE.BufferAttribute(uv, 2))
      cache.set(src, geo); m.geometry = geo
      return
    }
    const scale = (hi - lo) / (top - bottom)
    const normals = new Float32Array(count * 3), skull = crop && m.name === 'Head' && src.attributes.normal ? new Float32Array(count * 3) : null
    const to = face && m.name === 'Head' ? new Float32Array(count * 3) : null
    const pos = new Float32Array(count * 3), rgb = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const x = rest[3*i]!, y = rest[3*i+1]!, z = rest[3*i+2]!, u = Math.abs(x)
      p.set(x, Math.max(-1, y - .48), z + 2.48).normalize().toArray(normals, i*3)
      let dx = 0, dy = 0, dz = 0, r = 1, g = 1, b = 1
      if (m.name === 'Head') {
        const front = ramp(z, -1.5, .15)
        const chin = bell((y + 2.67) / 1.02) * front
        const cheeks = bell((u - 1.52) / .72) * bell((y + .97) / .69) * front
        const ridge = bell(x / .52) * bell((y + 1.08) / .68) * front
        const amp = cw ? 1.75 : 1  // the cast book's faces pushed further apart than the canon's (owner: "differentiate them")
        dx = x * amp * (jaw * chin * .57 + cheek * cheeks * .47 + nose * ridge)
        dz = amp * (jaw * chin * .68 + cheek * cheeks * .45 + nose * ridge)
        const socket = bell((u - 1) / .71) * bell((y - .08) / .46) * front
        if (cw || lead) {
          // width through the cheekbones and jaw, the chin's length, the eye's opening, the mouth's width, the lips' fullness
          dx += x * wide * (cw ? .135 : .085) * bell((y + 1.3) / 1.7) * ramp(z, -2.6, -.2)
          dy -= chinL * (cw ? .5 : .34) * bell((y + 2.8) / .75) * front
          const lidZone = bell((u - 1) / .55) * front
          dy += (y - .08) * eyeO * (cw ? .28 : .22) * lidZone * bell((y - .08) / .38)
          dx += (x - Math.sign(x)) * eyeO * .09 * lidZone * bell((y - .08) / .38)
          const mouthZone = bell(x / 1.25) * bell((y + 2.02) / .4) * front
          dx += x * mouthW * (cw ? .19 : .16) * mouthZone
          dz += lipsF * (cw ? .24 : .2) * bell(x / .85) * bell((y + 2.02) / .3) * front
        }
        if(id==='cast:metuki'||id==='cast:fan-azoulay'||id==='cast:crowd-inbal'){
          const pit=bell((u-.92)/.17)*bell((y+1.83)/.18)*front
          dz-=pit*(id==='cast:metuki'?.093:.063)
        }
        if(cw){
          const soft=id==='cast:fan-azoulay'?.64:id==='cast:metuki'?.45:id==='cast:liron'?-.36:0
          const cheekPad=bell((y+1.6)/1.14)*ramp(z,-3,-1)
          dx+=soft*x*.087*cheekPad
          dz+=soft*(.18*cheeks+.16*chin)
          if(id==='cast:liron'){dz+=.115*ridge;dy-=.14*chin}
          if(id==='cast:gur-katamin'||id==='cast:nico'||id==='cast:asaf'||id==='cast:shlomi-tattoo'||id==='cast:adam'){
            const bulk=(id==='cast:gur-katamin'||id==='cast:nico'?.22:.105)*ramp(z,-2.5,-.4)*ramp(-y,1.93,2.7)*(1-ramp(-y,3.55,4.35))
            dy-=bulk;dz+=bulk*.76;dx+=bulk*x*.095
          }
        }
        const temple = ramp(u, 1.62, 2.94) * .18
        const hairline = ramp(y, 1.52, 3.8) * .29
        const lower = ramp(-y, 2.9, 4.65) * .34
        const shade = 1 - .11 * socket - temple - hairline - lower
        const blush = cheeks * .074 + ridge * .07
        const lip = bell(x / .85) * bell((y + 2.02) / .28) * front
        const beardLine=1.84-.68*ramp(u,.65,2.1)
        const whiskers=bell((y+1.69)/.22)*bell(x/.83)
        const grain=.84+.16*Math.sin(x*114+y*79+z*181)
        const stubble=Math.min(.74,beard*1.32)*grain*Math.max(ramp(-y,beardLine,beardLine+.59),whiskers)*ramp(z,-2.35,-.32)*(1-lip)
        const tired=(mature?.21:kobi?.14:rafi||batya?.18:adult?.085:.036)*bell((u-1)/.7)*bell((y+.42)/.18)*front
        const crease=(batya||rafi?.15:kobi?.07:0)*bell((u-.61+.35*(y+1.32))/.12)*bell((y+1.98)/.64)*front
        const lines=mature ? (.075*bell((y-.91-.05*x*x)/.048)+.065*bell((y-1.19-.045*x*x)/.055))*front : 0
        // Bake small shadows in face space so they move with speech and expression.
        const lid=lead ? bell((u-1)/.54)*bell((y+.235-.06*(u-1))/.085)*.065 : 0
        const nostril=lead ? bell((u-.34)/.155)*bell((y+1.39)/.095)*.21 : 0
        const philtrum=lead ? bell(x/.14)*bell((y+1.68)/.21)*.065 : 0
        const fold=lead ? lead.crease*bell((u-.67+.33*(y+1.34))/.115)*bell((y+1.94)/.61) : 0
        const spots = (id==='cast:melanie'||id==='cast:tamar'||id==='cast:dor'||id==='cast:yaron')
          ? Math.pow(Math.max(0, Math.sin(x*109+z*28)*Math.sin(y*132-x*13)),5)*.24*bell((y+.62)/.43)*front : 0
        const ageShade=spots+tired+Math.max(crease,fold*front)+lines+(lid+nostril+philtrum)*front
        r = (shade - ageShade + blush * .36) * (1 - stubble)
        g = (shade - ageShade - blush - .34 * lip) * (1 - .78 * stubble)
        b = (shade - ageShade - .71 * blush - .16 * lip) * (1 - .57 * stubble)
        if(face && to){
          // the sheet's proportions stand in for the drawn ones, and its own face for the drawn shadows
          const k=onFace(x,y,z)
          onSheet(face,x,y,sheet)
          dx=(sheet.x-x)*k;dy=(sheet.y-y)*k
          to[i*3]=sheet.x;to[i*3+1]=sheet.y;to[i*3+2]=z
          // and what the sheet's own side view says: how far out the nose, how far back the chin, where the ear sits
          if(aside){
            const [noseOut,chinBack,earUp,earBack,slim]=aside,ear=ramp(u,2.25,2.75)*bell((z+3)/.95)*bell((y+.75)/1.5),under=ramp(-y,2.2,3.3)*(1-ramp(-y,4.4,6.2))
            dz+=noseOut*bell(x/.55)*bell((y+1.05)/.62)*front-chinBack*under*ramp(z,-2.6,-.6)-earBack*ear
            dy+=earUp*ear+chinBack*.7*under*bell((z+1.9)/1.1)
            // the jaw's own line: the cheek is drawn in below the bone, and the soft place between the chin and the throat is lifted
            const low=bell((y+2.9)/1.25)*ramp(z,-4.6,-3)*(1-.55*ramp(z,-1.1,-.2))
            dx-=x*slim*low*ramp(u,.9,2.1);dy+=slim*3.4*bell((y+3.7)/.95)*bell((z+2.1)/1.2)*(1-.4*ramp(u,1,2.2))
          }
          r=g=b=1
        }
        if(crop){
          const on=crownOf(p.set(x,y,z),crop.high,moved,turned)
          dx+=moved.x;dy+=moved.y;dz+=moved.z
          if(skull){p.fromBufferAttribute(src.attributes.normal as THREE.BufferAttribute,i).lerp(turned,on).normalize().toArray(skull,i*3)}
          // his picture carries its own soft shadows: the head's sockets and nose are not to darken it a second time
          if(skull && to){const k=.62*onFace(x,y,z);p.fromArray(skull,i*3).lerp(turned.set(x*.8,(y+.9)*.55,z+2.7).normalize(),k).normalize().toArray(skull,i*3)}
        }
      } else if(m.name==='Acc_cap_flat'){
        dy=rafi?.42*ramp(y,.45,2.1):0
      } else if (m.name === 'Brows') {
        dy = -.065 + brow * (.52 + .72 * bell((u - 1.32) / .46)) + x * .027 - slant * (cw ? .2 : .16) * (1.45 - Math.min(u, 2.4))
        if (cw) dy += (cw.body.startsWith('mother') ? .4 : 1) * (.17 * bell((u - .55) / .42) - .12 * bell((u - 1.6) / .42)) // the drawn brows dive to the nose: thirty people scowled alike
        dz = .018
        if (cw?.brows) { let a0 = 0, n0 = 0; for (let j = 0; j < count; j++) if (Math.abs(rest[3*j]! - x) < .12) { a0 += rest[3*j+1]!; n0++ } dy += (y - a0 / Math.max(1, n0)) * cw.brows } // fuller, about their own line
      } else if (m.name === 'Acc_moustache') {
        dy = (y + 1.88) * -.23 + .046 * bell(x / .55)
        dx = x * (kobi ? .02 : rafi ? .11 : (cut - 1) * .35)
        if(kobi){
          // full under the nose, falling past the corners of the mouth and closing to a point: never a ragged end
          const line=-1.8-.34*ramp(u,.45,1.45),body=1.5*(1-.72*ramp(u,.5,1.4))
          dy=line+(y+1.8)*body-y
        } else {
          if(rafi)dy+=(y+1.85)*.44
          dy -= .12 * ramp(u, .7, 1.3)
        }
        dz = .045
      } else {
        const ends = ramp(-y, 1, 9)
        const crown = ramp(y, 1.15, 5.2)
        const outer = ramp(u, 2.45, 4.9)
        dy = (cut - 1) * (crown * 1.32 + ends * (y + 1))
        if (id === 'look-hta-rachel') {
          dx += .36 * ends
          dz += .18 * bell(x / 1.5) * ramp(y, 1, 2.4)
        }
        dx += (cut - 1) * outer * x * .65 + warmth * .34 * crown
        dz += -.19 * ends + (cut - 1) * ramp(z, 1.2, 2.7) * .64
        // Taper the ends at the shoulders and round off the outer hair cards.
        dx -= ends * x * .12
        const curls=lead ? lead.curl*(adult ? .8 : 1) : batya?.19:adult||id==='look-hta-efi'?.145:kobi?.105:.035
        const wave=Math.sin(x*4.8+1.8*Math.sin(y*3)+z*1.35)
        if(rafi && m.name==='Hair_hat')dy-=.62*ramp(y,1.05,3.8)
        const cap=m.name==='Hair_hat'?0:ramp(y,-.8,1.8)
        dx+=cap*(curls*wave+(batya?.16:adult?-.10:0))*crown
        dy+=cap*curls*Math.cos(z*5.2+x*3.4)
        dz+=cap*curls*wave
        if(lead && cap>0){
          const roll=Math.sin(5.3*z+2.6*x+Math.sin(4.1*y))
          const tuft=cap*(.45+.55*crown)*lead.curl
          dx+=lead.part*cap*crown+tuft*.35*roll
          dy+=tuft*(.48+.38*roll)
          dz+=tuft*.35*Math.sin(6.8*x-2*y)
        }
        if(batya){dx+=.07*x*cap;dy-=.39*crown;dz+=.09*cap}
        if (y > 1) {
          const h = Math.hypot(x, y - .55, z + 2.65)
          const tame = Math.max(0, h - 4.82) * .40 / h
          dx -= x * tame; dy -= (y - .55) * tame; dz -= (z + 2.65) * tame
        }
        const band = .76 + .52 * ramp(y, -1.6, 3.95) + .08 * Math.sin(x * 13 + y * .64)
        if(batya){r=band*.62;g=band*.41;b=band*.24}
        else {r = band * (1 + warmth * 1.49); g = band * (1 + warmth * .65); b = band * (1 + warmth * .22)}
      }
      if(lead && m.name.startsWith('Hair')){
        const wave=.92+.075*Math.sin(5.7*x+1.8*y+Math.sin(z*3.1))+.045*Math.cos(8*z-y*4.2)
        const nape=.84+.16*ramp(y,-1.2,1.35)
        r*=wave*nape;g*=wave*nape;b*=wave*nape
        if(key==='barry'){r*=.89;g*=.95;b*=1.04}
      }
      if(mature && m.name.startsWith('Hair')){
        const silver=ramp(u,1.24,2.77)*(.46+.14*Math.sin(22*x+8*y))
        r+=silver;g+=silver;b+=silver
      }
      pos[i*3] = attr.getX(i) + dx * scale
      pos[i*3+1] = attr.getY(i) + dy * scale
      pos[i*3+2] = attr.getZ(i) + dz * scale
      rgb[i*3] = r; rgb[i*3+1] = g; rgb[i*3+2] = b
    }
    const geo = new THREE.BufferGeometry()
    geo.setIndex(src.index)
    for (const [key, a] of Object.entries(src.attributes)) geo.setAttribute(key, a)
    geo.morphAttributes = src.morphAttributes
    geo.morphTargetsRelative = src.morphTargetsRelative
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    if (pilot && m.name === 'Head') geo.setAttribute('faceAt', new THREE.BufferAttribute(rest, 3)) // hairline.ts reads it by the pixel
    if (to) geo.setAttribute('faceTo', new THREE.BufferAttribute(to, 3))
    if (skull) geo.setAttribute('normal', new THREE.BufferAttribute(skull, 3))
    if (m.name.startsWith('Hair')) geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    if (pilot && m.name === 'Head') neckDown(geo)
    cache.set(src, geo); m.geometry = geo
  })
  return {smile: cw ? Math.max(0, baseSmile * .4) : smile, brow, rest: cw ? MIEN[cw.mien] : undefined}
}

// The Worker reference portraits. Only canonical civilian garments get overrides.
const wardrobe: Record<string, Record<string,string>> = {
  'look-hta-kobi': {tint_top:'#385779',tint_trim:'#5f7d99',tint_inner:'#e7d8c6'},
  'look-hta-rachel': {tint_top:'#702538',tint_inner:'#f1e4ce',tint_trim:'#572433'},
  'look-hta-neighbour': {tint_top:'#866491',tint_inner:'#f1e2d4'},
  'look-hta-kiosk': {tint_top:'#b8c5cb',look_apron:'#e0d4b8',acc_moustache:'#807971'},
  'look-hta-amit': {tint_top:'#253851',tint_inner:'#a6232a'},
  'look-hta-efi': {tint_top:'#902631'}
}
// Kobi's 1990s tracksuit (owner): the jacket blue with its red bands, and the jeans gone too: the bottoms in the same blue
const track: Record<string,string>={tint_top:'#192e50',tint_trim:'#ae2733',tint_inner:'#efece0','look-hta-kobi_clothes_0':'#2a3c66'}
export function tailor(id:string,m:THREE.MeshStandardMaterial,year?:number|null){
  const role=parts[id.replace(/^look-hta-/,'')]
  if(role && (m.name==='tint_top'||m.name==='tint_trim'))m.color.set(role[m.name==='tint_top'?1:2])
  if(role?.[4] && /^(hair|.*_(hair2?|brows))$/.test(m.name))m.color.set(role[4])
  const clothes=id==='look-hta-kobi' && year!=null && year>=1990 ? track : wardrobe[id]
  const colour=clothes?.[m.name]
  if(colour)m.color.set(colour)
}

/**
 * The head's skin ends at the throat and the body's begins a hair lower, with nothing between them: an open collar showed the hollow of
 * his clothes as black teeth round the neck (seen in frames, 25.12.2026). The last ring of the neck runs on down inside, in its own skin.
 */
function neckDown(geo: THREE.BufferGeometry): void {
  const P = geo.getAttribute('position'), at = geo.getAttribute('faceAt'), ix = geo.index; if (!ix || !at) return
  // the open edges of the neck: a side only one face has, by where its ends stand (a seam of the picture is not an edge)
  const key = (i: number) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, edges = new Map<string, [number, number] | null>()
  for (let i = 0; i + 2 < ix.count; i += 3) for (let k = 0; k < 3; k++) { const a = ix.getX(i + k), b = ix.getX(i + (k + 1) % 3), ka = key(a), kb = key(b); if (at.getY(a) > -4.2 || at.getY(b) > -4.2 || ka === kb) continue
    const id = ka < kb ? ka + '|' + kb : kb + '|' + ka; edges.set(id, edges.has(id) ? null : [a, b]) }
  const ring = [...edges.values()].filter((e): e is [number, number] => !!e); if (ring.length < 8) return
  // half eye spacings to the mesh's own units, along each of its axes
  let lo = 0, hi = 0; for (let i = 0; i < P.count; i++) { if (at.getY(i) < at.getY(lo)) lo = i; if (at.getY(i) > at.getY(hi)) hi = i }
  const unit = (P.getY(hi) - P.getY(lo)) / Math.max(.1, at.getY(hi) - at.getY(lo)), first = new Map<number, number>(), from: number[] = [], tris: number[] = []
  const low = (i: number) => { let n = first.get(i); if (n === undefined) { n = P.count + from.length; first.set(i, n); from.push(i) } return n }
  for (const [a, b] of ring) { const c = low(a), d = low(b); tris.push(b, a, c, b, c, d) }
  for (const [name, A] of Object.entries(geo.attributes)) {
    const T = A as THREE.BufferAttribute, size = T.itemSize, out = new (T.array.constructor as Float32ArrayConstructor)((T.count + from.length) * size)
    const one = new THREE.BufferAttribute(out, size, T.normalized)
    for (let i = 0; i < T.count; i++) for (let k = 0; k < size; k++) one.setComponent(i, k, T.getComponent(i, k))
    from.forEach((i, n) => { for (let k = 0; k < size; k++) one.setComponent(T.count + n, k, T.getComponent(i, k)) })
    if (name === 'position') from.forEach((i, n) => { one.setXYZ(T.count + n, T.getX(i) * .97, T.getY(i) - 1.5 * unit, T.getZ(i) + (at.getZ(i) > -2.6 ? .28 : 0) * unit) })
    geo.setAttribute(name, one)
  }
  if (geo.morphAttributes.position) geo.morphAttributes = Object.fromEntries(Object.entries(geo.morphAttributes).map(([k, list]) => [k, list!.map(A => { const T = A as THREE.BufferAttribute, one = new THREE.BufferAttribute(new Float32Array((T.count + from.length) * 3), 3); for (let i = 0; i < T.count; i++) one.setXYZ(i, T.getX(i), T.getY(i), T.getZ(i)); if (!geo.morphTargetsRelative) from.forEach((i, n) => one.setXYZ(T.count + n, T.getX(i), T.getY(i), T.getZ(i))); return one })]))
  geo.setIndex([...Array.from({length: ix.count}, (_, i) => ix.getX(i)), ...tris])
}
