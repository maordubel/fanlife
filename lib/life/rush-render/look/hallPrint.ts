/** Hand-painted court in metre space. Keep the varnish, scuffs and spill in a single map on mobile. */
export type HallKit = {ink: string; paper: string; name: string; initials: string; crest?: string | null}
export function cloth(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const c = canvas.getContext('2d')!
  paint(c)
  return canvas
}

export function printFloor(kit: HallKit, year: number, lite: boolean, rnd: () => number) {
  const scale = lite ? 32 : 64
  const canvas = cloth(32 * scale, 20 * scale, c => {
    c.scale(scale, scale); c.translate(16, 10)
    c.fillStyle = '#724936'; c.fillRect(-16, -10, 32, 20)
    const col = (a: number) => 'rgb(' + [199+a,132+a,77+a].join(',') + ')'
    for (let z = -10; z < 10; z += 0.145) {
      for (let x = -17 - rnd(); x < 16;) {
        const w = 0.8 + rnd() * 1.8, a = Math.round(rnd() * 38 - 18)
        c.fillStyle = col(a); c.fillRect(x, z, w - 0.009, 0.14)
        for (let i = 0; i < 6; i++) {
          c.fillStyle = col(a + Math.round(32*rnd()-16)); c.fillRect(x + rnd()*0.22, z + rnd()*0.13, w * 0.7, 0.014)
        }
        x += w
      }
    }
    const circle = (x: number, y: number, r: number, fill = false) => {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); if (fill) c.fill(); c.stroke()
    }
    c.lineWidth = 0.068; c.strokeStyle = '#fff6db'; c.fillStyle = kit.ink
    c.globalAlpha = 0.94
    for (const dir of [-1, 1]) {
      c.save(); c.scale(dir, 1)
      const width = year < 2010 ? 3 : 2.45
      const end = year < 2010 ? 1.8 : 2.45
      c.beginPath(); c.moveTo(14, -width); c.lineTo(8.2, -end); c.lineTo(8.2, end); c.lineTo(14, width); c.closePath(); c.fill(); c.stroke()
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
    c.fillStyle = kit.ink; c.font = '900 1.05px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(kit.initials,0,0.04,2.52)
    for (const sign of [-1,1]) {
      c.save(); if (sign < 0) c.rotate(Math.PI)
      c.fillStyle = kit.ink; c.fillRect(-14,7.63,28,1.35)
      c.fillStyle = kit.paper; c.font = '900 0.85px Arial'; c.fillText(kit.name.toUpperCase().split('').join(' '),0,8.29,17)
      c.restore()
    }
    c.globalAlpha = 1
    for(let i=0;i<5500;i++) {
      const x=rnd()*30-15,z=rnd()*16-8
      c.strokeStyle = rnd()>.5 ? '#fff8da2b' : '#27192221'; c.lineWidth = rnd()*.02
      c.beginPath(); c.moveTo(x,z); c.lineTo(x+rnd()*.32,z+.02-rnd()*.04); c.stroke()
    }
    // Broad pools of light, dark perimeter and broken lines of specular reflection.
    const shade = c.createRadialGradient(0,0,2,0,0,17)
    shade.addColorStop(0,'#ffe7b030'); shade.addColorStop(.7,'#6a271413'); shade.addColorStop(1,'#29140ec9')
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
    c.globalCompositeOperation = 'screen'
    for (let i=-3;i<=3;i++) {
      const x = i * 4.65 - 1
      const g=c.createLinearGradient(x-1,0,x+1,0)
      g.addColorStop(0,'#fff6db00');g.addColorStop(.5,'#fff5cf48');g.addColorStop(1,'#fff6db00')
      c.fillStyle=g;c.fillRect(x-1,-7.43,2,14.86)
      for (let j=0;j<320;j++) {
        const d=rnd()*16-8, w=rnd()**3*1.6+.12
        c.fillStyle='rgba(255,244,218,'+(.055+.27*(1-w/2)*Math.pow(Math.cos(d*0.56),8))+')'
        c.fillRect(x-w*.5 + (rnd()-.5)*.48,d,w,.028)
      }
    }
  })
  return canvas
}

export function banner(kit: HallKit, legend: string, inverse: boolean, rnd: () => number) {
  return cloth(1024,128,c=>{
    c.fillStyle=inverse ? kit.paper : kit.ink; c.fillRect(0,0,1024,128)
    c.fillStyle=inverse ? kit.ink : kit.paper
    c.fillRect(0,5,1024,4); c.fillRect(0,119,1024,4)
    c.font='900 91px Impact, Arial Black, Arial'; c.textAlign='center'
    c.translate(512,0); c.transform(1,0,-.08,1,6,0)
    c.fillText(legend,0,96,927)
    for (let i=-540;i<550;i+=17+rnd()*62) {
      const grad=c.createLinearGradient(i,0,i+45,0)
      grad.addColorStop(0,'#14080b00'); grad.addColorStop(.34,'#1c0d174a'); grad.addColorStop(.58,'#fff6e822'); grad.addColorStop(1,'#ffffff00')
      c.fillStyle=grad;c.fillRect(i,0,45,128)
    }
  })
}