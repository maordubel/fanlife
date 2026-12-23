import * as THREE from 'three'
import {leads, leadKey} from './leads'
import {parts} from './storyLook'
import {fitCast} from './fitCast'
import {castWear, MIEN} from './castWear'

// Related looks share a profile across decades. Dimensions are fractions of half the eye spacing.
type Profile = [jaw: number, cheek: number, nose: number, brow: number, smile: number, cut: number, warmth: number, beard: number]
const profiles: Record<string, Profile> = {
  father: [.09, -.03, .14, .04, .13, .94, .08, .13],
  'hta-kobi': [-.09, -.12, .02, .21, .29, .55, .28, .34],
  'hta-pogi': [.07, .13, -.09, .12, .24, .81, .25, 0],
  hero: [-.03, .025, .02, .045, .12, .95, .08, 0],
  mother: [-.07, .04, -.04, .09, .22, .97, .04, 0],
  'hta-rachel': [.09, -.08, .12, .2, .08, .57, .64, 0],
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
export function portrait(model: THREE.Object3D, id: string, cache: Map<THREE.BufferGeometry, THREE.BufferGeometry>, mature=false, pilot=false) {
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
  const buzz=id.startsWith('look-hta-ofir-')
  const adult=id==='look-hta-pogi-adult' || id==='look-hero-adult', young=id==='look-hta-pogi-18'
  const batya=id==='look-hta-neighbour', kobi=id==='look-hta-kobi', rafi=id==='look-hta-kiosk'
  const jaw=baseJaw+(adult?.075:young?.035:0)
  const beard=id==='look-hero-adult'?.22:adult?.49:young?.125:kobi?.21:rafi?.16:baseBeard
  const smile=batya?.55:id==='look-hta-ofir'?.025:adult?.085:baseSmile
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
    const normals = new Float32Array(count * 3)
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
        const amp = cw ? 1.4 : 1  // the cast book's faces pushed further apart than the canon's (owner: "differentiate them")
        dx = x * amp * (jaw * chin * .57 + cheek * cheeks * .47 + nose * ridge)
        dz = amp * (jaw * chin * .68 + cheek * cheeks * .45 + nose * ridge)
        const socket = bell((u - 1) / .71) * bell((y - .08) / .46) * front
        if (cw || lead) {
          // width through the cheekbones and jaw, the chin's length, the eye's opening, the mouth's width, the lips' fullness
          dx += x * wide * .085 * bell((y + 1.3) / 1.7) * ramp(z, -2.6, -.2)
          dy -= chinL * .34 * bell((y + 2.8) / .75) * front
          const lidZone = bell((u - 1) / .55) * front
          dy += (y - .08) * eyeO * .22 * lidZone * bell((y - .08) / .38)
          dx += (x - Math.sign(x)) * eyeO * .09 * lidZone * bell((y - .08) / .38)
          const mouthZone = bell(x / 1.25) * bell((y + 2.02) / .4) * front
          dx += x * mouthW * .16 * mouthZone
          dz += lipsF * .2 * bell(x / .85) * bell((y + 2.02) / .3) * front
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
        const ageShade=tired+Math.max(crease,fold*front)+lines+(lid+nostril+philtrum)*front
        r = (shade - ageShade + blush * .36) * (1 - stubble)
        g = (shade - ageShade - blush - .34 * lip) * (1 - .78 * stubble)
        b = (shade - ageShade - .71 * blush - .16 * lip) * (1 - .57 * stubble)
        if(buzz){
          const line=1.96-.19*ramp(u,1,1.9)-1.48*ramp(u,1.89,2.52)-2.38*ramp(-z,.57,3.8)
          // the boy's near-black crop (hta-ofir), not a lighter brown: the grown man must read as the boy
          const hair=ramp(y,line-.06,line+.07)*(.9+.06*Math.sin(91*x+114*y+z*48))
          r*=1-hair;g*=1-hair*.97;b*=1-hair*.95
        }
      } else if(m.name==='Acc_cap_flat'){
        dy=rafi?.42*ramp(y,.45,2.1):0
      } else if (m.name === 'Brows') {
        dy = -.065 + brow * (.52 + .72 * bell((u - 1.32) / .46)) + x * .027 - slant * .16 * (1.45 - Math.min(u, 2.4))
        dz = .018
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
        const curls=lead ? lead.curl*(adult ? .8 : 1) : batya?.19:adult||id==='look-hta-efi'?.145:kobi||id==='look-hta-rachel'?.105:.035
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
    if (m.name.startsWith('Hair')) geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    cache.set(src, geo); m.geometry = geo
  })
  return {smile: cw ? Math.max(0, baseSmile * .4) : smile, brow, rest: cw ? MIEN[cw.mien] : undefined}
}

// The Worker reference portraits. Only canonical civilian garments get overrides.
const wardrobe: Record<string, Record<string,string>> = {
  'look-hta-kobi': {tint_top:'#385779',tint_trim:'#7893aa',tint_inner:'#e7d8c6'},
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
