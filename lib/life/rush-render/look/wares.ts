/** Printed labels, crimped edges and reflected light, baked into the existing kiosk atlas. */
export function label(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, variant: number, bottle = false) {
  g.save()
  g.translate(x, y); g.scale(w, h)
  const shine = g.createLinearGradient(0, 0, 1, 0)
  shine.addColorStop(0, 'rgba(20,12,10,.4)')
  shine.addColorStop(.24, 'rgba(255,255,255,.32)')
  shine.addColorStop(.64, 'rgba(255,255,255,0)')
  shine.addColorStop(1, 'rgba(14,12,20,.48)')
  g.fillStyle = 'rgba(245,239,222,.86)'
  const style = variant % 3
  if (bottle) {
    g.fillRect(0, .35, 1, .4)
    g.fillRect(.08, .08, .84, .06)
    g.fillRect(.06, .82, .88, .025)
  } else {
    g.fillRect(.04, .05, .92, .04); g.fillRect(.04, .91, .92, .04)
    if (style === 0) {
      g.beginPath(); g.moveTo(0, .27); g.lineTo(1, .14); g.lineTo(1, .43); g.lineTo(0, .56); g.fill()
    } else if (style === 1) {
      g.beginPath(); g.ellipse(.5, .42, .42, .26, 0, 0, Math.PI * 2); g.fill()
    } else {
      g.fillRect(.1, .15, .8, .57); g.fillRect(.1, .76, .8, .045)
    }
  }
  g.fillStyle = 'rgba(22,28,37,.8)'
  const top = bottle ? .46 : style === 0 ? .31 : .36
  g.fillRect(.18, top, .64, .07); g.fillRect(.26, top + .1, .48, .035)
  if (style === 0 && !bottle) {
    g.beginPath(); g.arc(.5, .71, .14, 0, Math.PI * 2); g.fill()
  } else if (style === 2) {
    for (let i = 0; i < 6; i++) g.fillRect(.24 + i * .09, top + .18, .055, .074)
  }
  g.fillStyle = shine; g.fillRect(0, 0, 1, 1)
  g.restore()
}

export function shelfShade(g: CanvasRenderingContext2D, y: number, width: number, height: number) {
  const fall = g.createLinearGradient(0, y, 0, y + height)
  fall.addColorStop(0, 'rgba(24,16,16,.68)')
  fall.addColorStop(.48, 'rgba(24,16,16,0)')
  fall.addColorStop(.93, 'rgba(24,16,16,.26)')
  fall.addColorStop(1, 'rgba(24,16,16,.65)')
  g.fillStyle = fall; g.fillRect(0, y, width, height)
  g.fillStyle = 'rgba(235,226,210,.7)'; g.fillRect(0, y + height - 1, width, 1)
}
