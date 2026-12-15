import * as THREE from 'three'
import {painted} from './town'

type Part = [THREE.BufferGeometry, string]

/** Detail the existing +X-facing traffic meshes in metres. Shared once for all cars of the era. */
export function coachwork(boxy: boolean, lite: boolean) {
  const parts: Part[] = []
  const ink = '#191d21', chrome = '#bbbec0', steel = '#646b71', rubber = '#292a2e'
  const side = boxy ? .795 : .875
  const nose = boxy ? 2.24 : 2.37, tail = boxy ? -2.24 : -2.32
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, colour: string) =>
    parts.push([new THREE.BoxGeometry(a,b,c).translate(x,y,z), colour])
  // Swept blade and rubber seal sit on the same sloping plane as the windscreen.
  const wind = boxy ? .966 : 1.55
  for (const z of [-.32,.32]) {
    const blade = new THREE.BoxGeometry(.02,.023,.59)
    blade.rotateX(.075).translate(wind - (boxy ? .025 : .079),1.166,z)
    parts.push([blade,ink])
  }
  // Tinted windows with a sky band. Trim surrounds the glass rather than intersecting the roof.
  const window = (bottom: number, top: number, height: number, width: number) => {
    const dy = height - 1.07, dx = top - bottom, angle = -Math.atan2(dx,dy)
    const length = Math.hypot(dx,dy)
    const strip = (a: number, b: number, paint: string) => {
      const t = (a+b)/2
      parts.push([new THREE.BoxGeometry(.022, length*(b-a), width).rotateZ(angle).translate(bottom+dx*t,1.07+dy*t,0),paint])
    }
    strip(0,.1,ink); strip(.1,.68,'#304250'); strip(.68,.94,'#354b5b'); strip(.94,1,ink)
  }
  if (boxy) { window(.966,.685,1.46,1.4); window(-1.19,-1.01,1.46,1.4) }
  else { window(1.55,1.02,1.55,1.42); window(-1.41,-.92,1.54,1.42) }
  for (const sign of [-1,1]) {
    const z = sign*side
    box(-.13,1.27,z,.071,.395,.022,ink)
    box(-.06,1.055,z,boxy ? 2 : 2.35,.043,.027,chrome)
    box(-.06,.58,z,3.98,.058,.022,rubber)
    box(boxy ? .844 : 1.107,.822,z,.013,.427,.014,rubber)
    box(boxy ? -1.03 : -1.094,.894,z,.012,.28,.014,rubber)
    box(-.11,.82,z,.012,.43,.015,ink)
    for (const door of [-.88,.01]) {
      box(door,.94,z,.175,.05,.036,ink)
      box(door,.958,z,.15,.018,.048,chrome)
    }
    box(.73,1.11,sign*(side+.06),.099,.056,.17,rubber)
    box(.71,1.17,sign*(side+.175),.14,.135,.235,ink)
    box(.633,1.178,sign*(side+.175),.018,.092,.183,'#9bafb9')
    box(nose,.805,sign*.55,.048,.207,.4,ink)
    box(tail,.845,sign*.55,.052,.23,.418,ink)
    if (!lite) {
      // Ribbed glass, indicator lens and a recessed lower intake.
      for (let i = 0; i < 6; i++) box(nose+.083,.81,sign*(.425+i*.041),.009,.12,.007,'#bdbbb2')
      box(nose+.086,.82,sign*.678,.013,.124,.025,steel)
      box(nose+.084,.815,sign*.717,.012,.127,.05,'#c16b44')
      box(nose+.086,.846,sign*.717,.014,.016,.047,'#e1ac90')
      box(nose+.058,.482,sign*.52,.012,.063,.22,ink)
      box(nose+.066,.49,sign*.52,.009,.009,.19,steel)
      box(nose+.085,.858,sign*.54,.013,.012,.245,chrome)
      box(tail-.085,.845,sign*.54,.018,.016,.344,ink)
      box(tail-.086,.81,sign*.424,.018,.036,.072,chrome)
      box(nose+.038,.534,sign*.61,.02,.061,.16,chrome)
    }
  }
  box(nose,.8,0,.046,.265,.685,ink)
  for(let j=0;j<4;j++) box(nose+.028,.708+j*.057,0,.018,.014,.63,steel)
  if (!lite) {
    // Abstract enamel grille medallion.
    for (const [radius, offset, paint] of [[.072,.048,chrome],[.055,.055,ink]] as const) {
      parts.push([new THREE.CylinderGeometry(radius,radius,.012,12).rotateZ(Math.PI / 2).translate(nose+offset,.799,0),paint])
    }
    box(nose+.063,.8,0,.01,.015,.076,chrome)
  }
  for(const x of [nose,tail]) {
    const s = Math.sign(x)
    box(x,.49,0,.105,.15,1.54,rubber)
    box(x+.052*s,.55,0,.022,.021,1.49,boxy ? chrome : steel)
    box(x+.032*s,x>0?.616:.765,0,.03,.135,.5,ink)
    box(x+.05*s,x>0?.616:.765,0,.012,.101,.455,'#dcdad2')
    // Unreadable enamel dashes, no registration numbers.
    for(let i=0;i<7;i++) box(x+.059*s,(x>0?.616:.765),-.157+i*.052, .008,.043,i%3===0?.025:.014,ink)
  }
  return painted(parts)
}

/** The hub and tyre use the same axle and instance transform. */
export function roadWheel(lite: boolean) {
  const parts: Part[] = []
  const disc = (r: number, depth: number, colour: string) =>
    parts.push([new THREE.CylinderGeometry(r,r,depth,lite ? 14 : 22).rotateX(Math.PI/2), colour])
  disc(.34,.24,'#17191c'); disc(.249,.246,'#313235'); disc(.213,.254,'#9c9fa0')
  disc(.178,.26,'#34393e'); disc(.069,.28,'#bfc1c2')
  for(let j=0;j<5;j++) parts.push([new THREE.BoxGeometry(.039,.35,.271).rotateZ(j*Math.PI/5),'#999b9b'])
  return painted(parts)
}
// Analytic reflections for the existing dark glass. The view direction moves the
// sky and building reflections without a camera pass or an environment texture.
export function reflectStreet(material: THREE.MeshStandardMaterial, trim: boolean) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      ${trim ? 'if (diffuseColor.b > diffuseColor.r * 1.75 && diffuseColor.b > 0.045) {' : '{'}
        vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
        float sky = smoothstep(-.12,.66,ray.y);
        float band = abs(fract(ray.x*3.4 + ray.z*2.7 + ray.y*.72) - .5);
        float floorBand = abs(fract(ray.y*7.0) - .5);
        float pane = (1.0 - smoothstep(.31,.44,band)) * (1.0 - smoothstep(.24,.41,floorBand));
        vec3 block = mix(vec3(.048,.054,.061),vec3(.012,.019,.027),pane);
        vec3 reflection = mix(block, vec3(.32,.44,.53), sky);
        float facing = saturate(dot(normal,normalize(vViewPosition)));
        float lightLevel = clamp(dot(outgoingLight,vec3(3.,5.,2.)),0.,1.);
        outgoingLight += reflection * (.28 + .58 * (1. - facing)) * lightLevel;
      }
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => trim ? 'life-traffic-windshield-v1' : 'life-traffic-window-v1'
}
