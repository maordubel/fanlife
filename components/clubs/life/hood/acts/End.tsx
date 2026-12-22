import {useEffect,useRef} from 'react'
import faces from './terrace.json'
import {lit} from './crewGame'

/** Project Blender's static faces and the moving supporters together without a second WebGL context. */
export function End({mask,colour,paper,still,club,wall=false}:{
  mask:number; colour:string; paper:boolean; still:boolean; club:string; wall?:boolean
}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current, g=canvas?.getContext('2d')
    if(!canvas || !g) return
    const cream='#fff4d9', dark='#141721'
    const inks:Record<string,string>={step:'#484953',edge:'#aea994',bar:'#949597',post:'#272936',cloth:colour,lamp:cream,wall:'#615052'}
    function frame(t:number){
      if(!g)return
      const sky=g.createLinearGradient(0,0,0,340)
      sky.addColorStop(0,'#1c2438');sky.addColorStop(1,'#a36758')
      g.fillStyle=sky;g.fillRect(0,0,640,340)
      const yaw=.12+.042*Math.sin(t*.001)
      const x=(a:number,b:number)=>320+45*(a+yaw*(b-2))
      const y=(a:number,b:number,c:number)=>307-34*(c+.29*(b-yaw*a))
      if(wall){
        for(let r=0;r<14;r++)for(let c=-1;c<10;c++){
          g.fillStyle=['#896659','#92695c','#75544f'][(r*7+c+2)%3]!
          g.fillRect(71*c+(r%2)*35,r*25,69,23)
        }
        g.shadowBlur=9;g.shadowColor=dark
        for(let i=0;i<16;i++){
          g.fillStyle=lit(mask,i)?colour:cream
          g.fillRect(196+i%4*62,33+Math.floor(i/4)*62,63,63)
          if(i>=12) g.fillRect(208+i%4*62,280,4,8+i*7%23)
        }
        g.shadowBlur=0;return
      }
      for(const front of [false,true]){
        for(const row of faces){
          const [k,light,...points]=row as [string,number,...number[]]
          if((points[1]!<-.51)!==front)continue
          g.beginPath()
          for(let i=0;i<points.length;i+=3){
            const a=points[i]!,b=points[i+1]!,c=points[i+2]!
            g.lineTo(x(a,b),y(a,b,c))
          }
          g.closePath()
          if(k==='lamp'){g.shadowColor=cream;g.shadowBlur=18}
          g.fillStyle=inks[k]!;g.fill();g.shadowBlur=0
          if(light){g.fillStyle='rgba(255,255,255,'+light+')';g.fill()}
        }
        if(front)break
        for(let r=5;r>=0;r--)for(let i=0;i<20;i++){
          const a=(i-9.5)*.54, u=x(a,r), v=y(a,r,r*.48+1.15)-3*Math.sin(t*.004+r+i*.55)
          g.fillStyle=(i+r)%3?dark:colour;g.fillRect(u-10,v,20,34)
          g.fillStyle=['#c58b69','#905942','#e7ba95'][(i*7+r)%3]!
          g.beginPath();g.arc(u,v-3,7,0,Math.PI*2);g.fill()
          g.fillStyle=dark;g.beginPath();g.arc(u,v-5,7,Math.PI,2*Math.PI);g.fill()
          if(r>0 && r<5){
            g.save();g.translate(u,v-14);g.rotate(.06*Math.sin(i+r+t*.003))
            g.fillStyle=lit(mask,(4-r)*4+Math.floor(i/5))?colour:cream
            g.fillRect(-12,-12,24,24);g.fillStyle='#0002';g.fillRect(-12,9,24,3);g.restore()
          }
        }
      }
      g.save();g.translate(313,302);g.rotate(yaw*.214);g.textAlign='center';g.fillStyle=cream
      g.font='900 22px system-ui';g.shadowBlur=4;g.shadowColor=dark;g.fillText(club.toUpperCase(),0,0,460);g.restore()
      if(paper)for(let i=0;i<95;i++){
        g.fillStyle=i%2?colour:cream
        g.fillRect((i*71+Math.sin(t*.003+i)*22+640)%640,(i*113+t*(.054+i%4*.015))%340,4,7)
      }
    }
    frame(0)
    if(still||wall)return
    const id=window.setInterval(()=>{if(!document.hidden)frame(performance.now())},66)
    return ()=>window.clearInterval(id)
  },[mask,colour,paper,still,club,wall])
  return <canvas ref={ref} width={640} height={340} style={{width:'100%',height:'auto',display:'block'}} aria-label={club}/>
}
