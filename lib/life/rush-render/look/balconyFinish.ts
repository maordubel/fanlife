import * as THREE from 'three'

type Parts = [THREE.BufferGeometry, string][]

// The rim, soil and leaves are baked into the same instanced mesh as the pot.
export function planter(lite: boolean, port: boolean): Parts {
  const clay = port ? '#897061' : '#a95d43'
  const parts: Parts = [
    [new THREE.CylinderGeometry(.165, .114, .28, 9), clay],
    [new THREE.CylinderGeometry(.182, .182, .048, 9).translate(0, .13, 0), port ? '#cdc3ae' : '#d58a68'],
    [new THREE.CylinderGeometry(.157, .157, .012, 9).translate(0, .156, 0), '#443a31']
  ]
  const colours = port ? ['#425646', '#74846a', '#90997a'] : ['#374835', '#536538', '#78804c']
  for (let j = 0; j < (lite ? 8 : 17); j++) {
    const angle = j * 2.4, tilt = .25 + (j % 5) * .28
    const h = .22 + .06 * Math.sin(j * 7)
    const blade = new THREE.OctahedronGeometry(1).scale(.068, h, .023)
      .translate(0, h, 0).rotateX(tilt).rotateY(angle).translate(0, .145, 0)
    parts.push([blade, colours[j % 3]!])
  }
  return parts
}

// Sewn edge of the retractable shade. Top vertices stay on the roller.
export function hem() {
  const mesh = new THREE.PlaneGeometry(1, 1, 40, 1)
  const p = mesh.attributes.position!
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0) p.setY(i, -.27 - .23 * Math.abs(Math.sin(i * Math.PI / 4)))
  }
  return mesh
}

export function fittings(lite: boolean): Parts {
  const parts: Parts = [
    [new THREE.BoxGeometry(.8, .52, .32), '#d2d3cf'],
    [new THREE.CylinderGeometry(.193, .193, .018, 20).rotateX(Math.PI / 2).translate(.12, 0, .17), '#464b4f'],
    [new THREE.CylinderGeometry(.047, .047, .025, 10).rotateX(Math.PI / 2).translate(.12, 0, .186), '#adafae']
  ]
  for (const x of [-.29, .29]) {
    parts.push([new THREE.BoxGeometry(.045, .05, .49).translate(x, -.28, -.086), '#606365'])
    parts.push([new THREE.BoxGeometry(.045, .32, .04).translate(x, -.15, -.31), '#606365'])
  }
  for (let j = -4; j <= 4; j++) {
    const y = j * .04
    parts.push([new THREE.BoxGeometry(2 * Math.sqrt(.036 - y * y), .012, .012).translate(.12, y, .207), '#afb0ad'])
    if (!lite) parts.push([new THREE.BoxGeometry(.16, .014, .012).translate(-.236, y, .163), '#858987'])
  }
  return parts
}

// A cut cloth silhouette with seams and a gathered collar. The original wind shader still moves it.
export function shirt(c: CanvasRenderingContext2D) {
  c.beginPath()
  c.moveTo(37, 1); c.lineTo(49, 1); c.quadraticCurveTo(64, 21, 79, 1)
  c.lineTo(91, 1); c.lineTo(127, 23); c.lineTo(115, 53); c.lineTo(99, 46)
  c.lineTo(103, 140); c.quadraticCurveTo(62, 149, 24, 140)
  c.lineTo(29, 46); c.lineTo(13, 53); c.lineTo(1, 23); c.closePath()
  const wash = c.createLinearGradient(0, 0, 128, 9)
  for (let j = 0; j <= 20; j++) {
    const v = Math.round(220 + 22 * Math.sin(j * 1.67) + 10 * Math.cos(j * .85))
    wash.addColorStop(j / 20, 'rgb(' + v + ',' + v + ',' + v + ')')
  }
  c.fillStyle = wash; c.fill(); c.clip()
  c.strokeStyle = '#aaa9a4'; c.lineWidth = 3
  c.beginPath(); c.moveTo(44, 0); c.quadraticCurveTo(64, 31, 84, 0)
  c.moveTo(23, 133); c.quadraticCurveTo(62, 142, 104, 133); c.stroke()
}

export function louvres(c: CanvasRenderingContext2D) {
  c.fillStyle = '#eceae6'; c.fillRect(0, 0, 96, 256)
  for (let y = 10; y < 246; y += 9) {
    c.fillStyle = '#787b7b'; c.fillRect(8, y, 80, 8)
    c.fillStyle = '#d5d4ce'; c.fillRect(8, y + 3, 80, 5)
    c.fillStyle = '#ffffff'; c.fillRect(8, y + 7, 80, 1)
  }
  c.fillStyle = '#60656a'
  for (const y of [26, 219]) c.fillRect(0, y, 15, 7)
}

export function towel(c: CanvasRenderingContext2D) {
  const cotton = c.createLinearGradient(0, 0, 128, -7)
  for (let j = 0; j <= 12; j++) cotton.addColorStop(j / 12, ['#dadada','#fcfcfc','#c8c8c8'][j % 3]!)
  c.fillStyle = cotton; c.fillRect(18, 0, 92, 147)
  c.fillStyle = 'rgba(25,27,29,.46)'
  for (const y of [8, 13, 128, 133]) c.fillRect(18, y, 92, 3)
}

// Tinted by the existing TV flicker. Keep the light inside a small CRT behind curtains.
export function matchNight(c: CanvasRenderingContext2D) {
  const glow = c.createRadialGradient(91, 131, 12, 91, 131, 103)
  glow.addColorStop(0, '#f0efff'); glow.addColorStop(.52, '#626782'); glow.addColorStop(1, '#252837')
  c.fillStyle = glow; c.fillRect(0, 0, 192, 224)
  c.fillStyle = '#171a26'; c.fillRect(42, 96, 101, 80); c.fillRect(30, 176, 128, 48)
  c.fillStyle = '#bbc8cb'; c.fillRect(48, 102, 82, 65)
  c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.strokeRect(51, 107, 76, 55)
  c.beginPath(); c.arc(89, 134, 11, 0, 2 * Math.PI); c.moveTo(89, 107); c.lineTo(89, 162); c.stroke()
  for (let k = 0; k < 10; k++) {
    c.fillStyle = k % 2 ? '#373753' : '#ffffff'
    c.fillRect(54 + (k * 19) % 70, 111 + (k * 13) % 44, 4, 6)
  }
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i % 2 ? '#898e9f' : '#656877'
    for (const side of [0, 1]) {
      const x = side ? 192 - i * 4 : i * 4
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 5, 0); c.lineTo(x + (side ? 14 : -4), 224)
      c.lineTo(x + (side ? 9 : -9), 224); c.fill()
    }
  }
  c.strokeStyle = '#222431'; c.lineWidth = 14; c.strokeRect(0, 0, 192, 224)
  c.fillStyle = '#242634'; c.fillRect(0, 42, 192, 7)
}

/** Open centre keeps the room light visible through the existing window. */
export function drapes(c: CanvasRenderingContext2D) {
  for (const side of [0, 1]) {
    c.save()
    if (side) { c.translate(160, 0); c.scale(-1, 1) }
    const width = side ? 44 : 55
    c.beginPath(); c.moveTo(0, 0); c.lineTo(width, 0)
    c.quadraticCurveTo(width - 1, 72, 22, 126); c.lineTo(37, 197)
    c.lineTo(0, 197); c.closePath(); c.clip()
    c.fillStyle = '#d7cdbb'; c.fillRect(0, 0, 64, 200)
    for (let j = 0; j < 6; j++) {
      const t = j / 6
      c.beginPath(); c.moveTo(width * t, 0); c.quadraticCurveTo(width * t, 72, 22 * t, 126)
      c.lineTo(37 * t, 197); c.lineTo(37 * t + 3, 197); c.lineTo(22 * t + 2, 126)
      c.quadraticCurveTo(width * t + 4, 72, width * t + 4, 0)
      c.fillStyle = '#a69887'; c.fill()
    }
    c.fillStyle = '#716154'; c.fillRect(0, 123, 32, 6)
    c.fillStyle = '#8a7b6e'; c.fillRect(0, 0, 64, 7)
    c.restore()
  }
}
