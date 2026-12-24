/** Small surface paintings baked once. Coordinates are in canvas pixels.
 * No network fetches and no consumption of the level's random stream. */
import {headFont} from '../../type'
type Brush = CanvasRenderingContext2D
export function entrance(g: Brush) {
  const box = (c: string,x: number,y: number,w: number,h: number) => { g.fillStyle=c; g.fillRect(x,y,w,h) }
  box('#272a2b',0,0,192,288)
  const light = g.createRadialGradient(92,45,5,92,120,164)
  light.addColorStop(0,'#fff4d8'); light.addColorStop(.47,'#bd9573'); light.addColorStop(1,'#383433')
  g.fillStyle=light; g.fillRect(8,7,176,265)
  // Receding stair, handrail and bank of mailboxes behind the glass.
  for(let i=0;i<8;i++) {
    box('#554942',87,202-i*11,93-i*5,12)
    box('#a79380',87,202-i*11,93-i*5,2)
  }
  g.strokeStyle='#4b3b33'; g.lineWidth=4
  g.beginPath(); g.moveTo(90,202); g.lineTo(90,150); g.lineTo(148,78); g.stroke()
  for(let i=0;i<6;i++) {
    box('#564e46',10,89+13*i,41,12); box('#bcaa92',16,92+13*i,18,3)
  }
  box('#fff6de',70,18,52,5)
  for(const x of [9,90,178]) { box('#272c30',x,6,6,276); box('#988f82',x,6,1,276) }
  for(const y of [41,210,270]) box('#26292c',6,y,180,7)
  for(const x of [15,97]) { box('#414141',x,217,81,53); box('#363533',x+6,222,68,42) }
  g.save(); g.transform(1,0,-.35,1,0,0)
  box('rgba(192,225,249,.18)',91,50,22,157); box('rgba(192,225,249,.12)',119,50,6,157)
  g.restore()
  for(const x of [79,103]) {
    box('#292522',x-2,129,7,42); box('#c7b9a4',x,127,4,42); box('#f3e5cb',x,127,2,40)
  }
}

export function cover(g: Brush, variant: number, colour: string) {
  g.fillStyle='#eee6d4'; g.fillRect(0,0,96,128)
  g.fillStyle=colour; g.fillRect(3,5,90,18)
  g.fillStyle='#f6efdb'
  g.font = headFont(15)
  g.textAlign = 'center'
  g.fillText(['ΚΕΡΚΙΔΑ', 'ΣΕΝΤΡΑ', 'ΓΗΠΕΔΟ'][variant]!, 48, 20, 84)
  g.fillStyle='#27272b'
  for(let j=0;j<2;j++) g.fillRect(5,27+j*7,86-j*(variant+1)*6,5)
  // An anonymous pitch, match ball or floodlit stand in ink.
  g.fillStyle='#777b76'; g.fillRect(5,43,86,52)
  g.fillStyle='#343943'; g.fillRect(5,67,86,28)
  g.fillStyle='#cbc5b7'
  if (variant===0) {
    for(let i=0;i<9;i++) g.fillRect(9+i*9,56-i%3*3,6,3)
    for(let i=0;i<6;i++) g.fillRect(6,70+i*4,84,1)
  } else if (variant===1) {
    g.beginPath(); g.arc(49,69,21,0,Math.PI*2); g.fill()
    g.fillStyle='#292a2b'
    for(let i=0;i<6;i++){const a=i*2*Math.PI/5;g.beginPath();g.arc(49+(i?18:0)*Math.cos(a),69+(i?18:0)*Math.sin(a),5,0,Math.PI*2);g.fill()}
  } else {
    g.strokeStyle='#ece5d7';g.strokeRect(12,48,72,41);g.strokeRect(12,48,36,41)
    g.beginPath();g.arc(48,69,8,0,Math.PI*2);g.stroke()
  }
  g.fillStyle='#4a4442'
  for(let j=0;j<3;j++) for(let i=0;i<7;i++) g.fillRect(5+j*29,99+i*4,26-(i*j)%6,2)
}

export function leaf(g: Brush) {
  g.fillStyle='#ede3cb';g.beginPath();g.moveTo(4,27)
  g.bezierCurveTo(16,3,44,5,62,20);g.bezierCurveTo(47,44,23,43,4,27);g.fill()
  g.strokeStyle='#886851';g.lineWidth=2;g.beginPath();g.moveTo(0,29);g.lineTo(54,21);g.stroke()
}

export function ironwork(g: Brush, circular: boolean) {
  const arc=(r:number)=>{g.beginPath();g.arc(64,64,r,0,Math.PI*2);g.stroke()}
  g.fillStyle='#454747';g.fillRect(0,0,128,128)
  if (circular) {
    g.save();g.beginPath();g.arc(64,64,52,0,Math.PI*2);g.clip()
    g.translate(64,64);g.rotate(.75)
    for(let y=-60;y<60;y+=10) for(let x=-60;x<60;x+=12){
      g.fillStyle='#27292b';g.fillRect(x,y,8,7);g.fillStyle='#77736b';g.fillRect(x,y,8,2)
    }
    g.restore()
    g.lineWidth=4;g.strokeStyle='#232326';arc(54);arc(62)
    g.lineWidth=2;g.strokeStyle='#989287';arc(57)
    for(const x of [17,103]){g.fillStyle='#191919';g.fillRect(x,57,8,14)}
  } else {
    g.strokeStyle='#898478';g.lineWidth=3;g.strokeRect(4,4,120,120)
    for(let i=0;i<10;i++) for(const x of [11,68]) {
      g.fillStyle='#191b1d';g.fillRect(x,11+i*11,49,7)
      g.fillStyle='#8c8a83';g.fillRect(x,18+i*11,49,2)
    }
  }
}
