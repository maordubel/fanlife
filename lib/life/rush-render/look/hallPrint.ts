import {headFont} from '../../type'
import {S1_WORDS} from '../../hood/places/hall'

/** Hand-painted court in metre space. Keep the varnish, scuffs and spill in a single map on mobile. */
export type HallKit = {ink: string; paper: string; name: string; initials: string; crest?: string | null}
export function cloth(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const c = canvas.getContext('2d')!
  paint(c)
  return canvas
}

export function printFloor(kit: HallKit, year: number, lite: boolean, rnd: () => number, match = false) {
  const scale = lite ? 32 : 64
  const canvas = cloth(32 * scale, 20 * scale, c => {
    c.scale(scale, scale); c.translate(16, 10)
    // the honey-orange varnished maple of the 2003-05 footage (B 00:00, C 04:00), not a dark brown
    c.fillStyle = '#8a5a38'; c.fillRect(-16, -10, 32, 20)
    const col = (a: number) => 'rgb(' + [194+a,112+a,60+a].join(',') + ')'
    for (let z = -10; z < 10; z += 0.119) {
      for (let x = -17 - rnd(); x < 16;) {
        const w = 0.8 + rnd() * 1.8, a = Math.round(rnd() * 38 - 18)
        c.fillStyle = col(a); c.fillRect(x, z, w - 0.009, 0.114)
        for (let i = 0; i < 6; i++) {
          c.fillStyle = col(a + Math.round(32*rnd()-16)); c.fillRect(x + rnd()*0.22, z + rnd()*0.11, w * 0.7, 0.014)
        }
        x += w
      }
    }
    const circle = (x: number, y: number, r: number, fill = false) => {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); if (fill) c.fill(); c.stroke()
    }
    c.lineWidth = 0.068; c.strokeStyle = '#fff6db'; c.fillStyle = kit.ink
    c.globalAlpha = 0.79
    // the advertising strips along both sidelines and four panels inside the court (A 03:27-03:57, B 00:00); their posters come with the sheet (hallAdPrint.ts)
    c.save(); c.globalAlpha = .8; c.fillStyle = '#dfe2e4'; c.fillRect(-14, -8.95, 28, .95); c.fillRect(-9, 6.3, 17, 1.12)
    c.fillStyle = '#93a9c2'; for (let k = 0; k < 9; k++) { c.fillRect(-13 + 3*k, -8.75, 1.8, .55); if (k > 1 && k < 7) c.fillRect(-13 + 3*k, 6.55, 1.8, .6) }
    c.fillStyle = '#eef0ee'; c.font = headFont(.42); c.textAlign = 'center'; c.textBaseline = 'middle'
    for (let k = 0; k < 9; k++) { c.fillText('FAN LIFE', -12.1 + 3*k, -8.46, 1.6); if (k > 1 && k < 7) c.fillText('FAN LIFE', -12.1 + 3*k, 6.87, 1.6) }
    c.fillStyle = '#e4e2dc'; for (const x of [-5.8, 2.1]) for (const y of [-5.6, 4]) c.fillRect(x, y, 3.7, 1.6)
    c.restore()
    for (const dir of [-1, 1]) {
      c.save(); c.scale(dir, 1)
      const width = year < 2010 ? 3 : 2.45
      const end = year < 2010 ? 1.8 : 2.45
      c.beginPath(); c.moveTo(14, -width); c.lineTo(8.2, -end); c.lineTo(8.2, end); c.lineTo(14, width); c.closePath(); c.save(); c.globalAlpha = match ? .86 : .74; c.fill(); c.globalAlpha = .9; c.fillStyle = '#2e3654'; c.beginPath(); c.arc(8.2, 0, 1.8, 0, Math.PI*2); c.fill(); c.restore()
      c.beginPath(); c.moveTo(14, -width); c.lineTo(8.2, -end); c.lineTo(8.2, end); c.lineTo(14, width); c.closePath(); c.stroke()
      c.beginPath(); c.arc(8.2, 0, 1.8, Math.PI/2, Math.PI*1.5); c.stroke()
      c.setLineDash([0.24,0.18]); c.beginPath(); c.arc(8.2, 0, 1.8, -Math.PI/2, Math.PI/2); c.stroke(); c.setLineDash([])
      for (let j = 0; j < 5; j++) for (const side of [-1,1]) {
        c.fillStyle = '#fff6db'; c.fillRect(8.9 + j*0.88, side*(end + (width-end)*(.7+j*.88)/5.8), 0.075, side*.24)
      }
      if (year >= 1984) {
        const r = year < 2010 ? 6.25 : 6.75, v = year < 2010 ? 6.25 : 6.6, a = Math.asin(v/r)
        c.beginPath(); c.moveTo(14,-v); c.arc(12.425,0,r,Math.PI+a,Math.PI-a,true); c.lineTo(14,v); c.stroke()
      }
      if (year >= 2010) { c.beginPath(); c.arc(12.425,0,1.25,Math.PI/2,1.5*Math.PI); c.stroke() }
      c.restore()
    }
    c.strokeRect(-14, -7.5, 28, 15)
    c.fillStyle = '#fff8ec'; c.fillRect(-0.034,-7.75,0.068,15.5)
    circle(0,0,1.8,true); c.strokeStyle = kit.ink; c.lineWidth = 0.105; circle(0,0,1.65)
    c.fillStyle = kit.ink; c.font = headFont(1.05); c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(kit.initials,0,0.04,2.52)
    // the club's name on the strip along the pale bank, to be read from the deep one
    c.fillStyle = '#dfe2e4'; c.fillRect(-5.6, -8.95, 11.2, .95)
    c.fillStyle = kit.ink; c.font = headFont(0.62); c.fillText(kit.name.toUpperCase().split('').join(' '), 0, -8.45, 10)
    c.globalAlpha = 1
    for(let i=0;i<5500;i++) {
      const x=rnd()*30-15,z=rnd()*16-8
      c.strokeStyle = rnd()>.5 ? '#fff8da2b' : '#27192221'; c.lineWidth = rnd()*.02
      c.beginPath(); c.moveTo(x,z); c.lineTo(x+rnd()*.32,z+.02-rnd()*.04); c.stroke()
    }
    // Broad pools of light, dark perimeter and broken lines of specular reflection.
    const shade = c.createRadialGradient(0,0,2,0,0,17)
    shade.addColorStop(0,'#ffdeb620'); shade.addColorStop(.7,'#6a271413'); shade.addColorStop(1,'#29140ec9')
    c.fillStyle=shade; c.fillRect(-16,-10,32,20)
    for (const side of [-1,1]) {
      const g = c.createLinearGradient(0,5*side,0,9.3*side)
      g.addColorStop(0,'#30151c00'); g.addColorStop(1,'#210f19cc')
      c.fillStyle=g; c.fillRect(-16,5*side,32,5*side)
    }
    for (const x of [-15.44,15.44]) {
      const g=c.createRadialGradient(x,0,.1,x,0,3.8)
      g.addColorStop(0,'#2b1013aa');g.addColorStop(1,'#29130c00')
      c.fillStyle=g;c.fillRect(x-4,-4,8,8)
    }
    for(let j=0;j<1750;j++) {
      const x=rnd()*29-14.5, z=rnd()*15-7.5
      c.lineWidth=.019; c.strokeStyle=j%2?'#24171926':'#ffeeeb21'
      c.beginPath();c.arc(x,z,.1+rnd()*.23,rnd()*Math.PI*2,rnd()*Math.PI*2*.63);c.stroke()
    }
  })
  return canvas
}

/** one panel of S1's low boards: pale between two rails, with the club's own words (A 03:45-03:51); any other club, its initials */
export function courtBoard(kit: HallKit, historic: boolean) {
  return cloth(560, 236, c => {
    const rail = historic ? '#3a6ea8' : '#8d9096', words = historic ? S1_WORDS : [kit.initials]
    c.fillStyle = '#ece8e0'; c.fillRect(0, 0, 560, 236); c.fillStyle = rail; c.fillRect(0, 0, 560, 14); c.fillRect(0, 226, 560, 10)
    c.fillStyle = historic ? '#c9474d' : kit.ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    words.forEach((w, i) => { c.font = headFont(words.length > 1 ? (i ? 50 : 62) : 118); c.fillText(w, words.length > 1 ? 310 : 280, words.length > 1 ? 78 + i * 84 : 124, 470) })
  })
}

export function banner(kit: HallKit, legend: string, inverse: boolean, rnd: () => number) {
  return cloth(1024,128,c=>{
    c.fillStyle=inverse ? kit.paper : kit.ink; c.fillRect(0,0,1024,128)
    c.fillStyle=inverse ? kit.ink : kit.paper
    c.fillRect(0,5,1024,4); c.fillRect(0,119,1024,4)
    c.font=headFont(91); c.textAlign='center'
    c.translate(512,0); c.transform(1,0,-.08,1,6,0)
    c.fillText(legend,0,96,927)
    for (let i=-540;i<550;i+=17+rnd()*62) {
      const grad=c.createLinearGradient(i,0,i+45,0)
      grad.addColorStop(0,'#14080b00'); grad.addColorStop(.34,'#1c0d174a'); grad.addColorStop(.58,'#fff6e822'); grad.addColorStop(1,'#ffffff00')
      c.fillStyle=grad;c.fillRect(i,0,45,128)
    }
  })
}
