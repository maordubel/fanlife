import type {ActState} from './acts'
import type {Ink} from './registry'
import {nextGust,isBlocked,type Counter,type Witness,type Mosaic,type Steps} from './paths'
import {SPOTS,LOST,type Lost,type Crest,type Combo,type Ledger,type Exhibit} from './arcs'
import type {Crates,Rebuild,Give} from './bible'
import {boardWord as bw} from './board-words'

export const tallBoards=new Set(['tifo-mosaic','late-shift','who-was-there','four-sightlines','lost-child','exhibition','crest-kit'])
/** Touch layouts share the same 0…1 game coordinates as the mission. */
export function details(g:CanvasRenderingContext2D,W:number,H:number,state:ActState,ink:Ink){
  const {cream:paper,bg:ink0,b2,b3,accent:red,dim}=ink
  const label=(txt:string,x:number,y:number,size=.044,color=paper,width=.9)=>{
    g.font='700 '+Math.round(W*size)+'px Archivo, sans-serif';g.textAlign='center';g.textBaseline='middle'
    g.fillStyle=color;g.fillText(txt,x*W,y*H,width*W)
  }
  const box=(x:number,y:number,w:number,h:number,fill:string,r=.018)=>{
    g.fillStyle=fill;g.beginPath();g.roundRect((x-w/2)*W,(y-h/2)*H,w*W,h*H,W*r);g.fill()
  }
  const ticket=(x:number,y:number,w:number,h:number,c=paper)=>{
    box(x,y+.008,w,h,ink0);box(x,y,w,h,c);box(x,y-h*.5+.005,w*.88,.009,red)
  }
  const back=(title:string,meta:string)=>{
    const l=g.createLinearGradient(0,0,W,H)
    l.addColorStop(0,b3);l.addColorStop(.58,b2);l.addColorStop(1,ink0)
    g.fillStyle=l;g.fillRect(0,0,W,H)
    g.save();g.globalAlpha=.085;g.fillStyle=paper
    for(let i=0;i<32;i++)g.fillRect(W*i/32,0,1.3,H)
    g.restore()
    box(.5,.057,.92,.085,ink0)
    box(.064,.057,.012,.048,red)
    label(title,.345,.057,.043,paper,.50)
    label(meta,.78,.057,.038,dim,.31)
  }
  const icon=(k:number,x:number,y:number,r:number,color:string)=>{
    g.save();g.translate(W*x,H*y);g.fillStyle=color
    g.beginPath()
    if(k===0)g.arc(0,0,r*W,0,Math.PI*2)
    else if(k===1)g.rect(-r*W,-r*W,r*W*2,r*W*2)
    else if(k===2){g.moveTo(0,-r*W*1.16);g.lineTo(-r*W,r*W);g.lineTo(r*W,r*W)}
    else for(let j=0;j<10;j++){const a=j*Math.PI/5,d=r*W*(j%2?.54:1.24);g.lineTo(Math.sin(a)*d,-Math.cos(a)*d)}
    g.fill();g.restore()
  }
  const shirt=(x:number,y:number,size:number,c:string,n:string)=>{
    g.save();g.translate(W*x,H*y);g.scale(W*size,W*size);g.beginPath()
    for(const [a,b] of [[-.21,-.5],[-.44,-.4],[-.62,-.09],[-.37,.05],[-.31,-.06],[-.32,.52],[.32,.52],[.31,-.06],[.37,.05],[.62,-.09],[.44,-.4],[.21,-.5],[.12,-.38],[-.12,-.38]] as const)g.lineTo(a,b)
    g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=ink0;g.lineWidth=.024;g.stroke();g.restore()
    label(n,x,y+.012,size*.39,c===paper?ink0:paper,size*.6)
  }
  const id=state.act
  if(id==='late-shift'){
    const s=state as Counter
    back(bw('story.act.board.shift.title'),bw('story.act.board.shift.order',{n:Math.min(s.at+1,s.slips.length),all:s.slips.length}))
    const p=s.held??{x:.5,y:.22}
    for(const [i,x] of [.2,.5,.8].entries()){
      box(x,.765,.275,.246,ink0);box(x,.783,.25,.19,b3);box(x,.683,.228,.018,dim)
      icon(i,x,.777,.054,paper);label(bw('story.act.board.shift.'+['left','centre','right'][i]!),x,.853,.032,dim,.22)
    }
    label(bw('story.act.board.shift.match'),.5,.51,.049,paper)
    label(bw('story.act.board.shift.tally',{filed:s.matched,missed:s.wrong}),.5,.572,.043,dim)
    if(!s.done){ticket(p.x,p.y+.043,.438,.28);label(bw('story.act.board.shift.slip',{n:String(s.at+1).padStart(2,'0')}),p.x,p.y-.042,.04,ink0);icon(s.slips[s.at]!,p.x,p.y+.045,.063,red);for(let i=0;i<18;i++)box(p.x-.15+i*.017,p.y+.135,i%3?.006:.012,.032,ink0,.001)}
  }else if(id==='tifo-mosaic'){
    const s=state as Mosaic,secs=Math.ceil(nextGust(s)-s.t)
    back(bw('story.act.board.tifo.title'),bw(secs<3?'story.act.board.tifo.gust':'story.act.board.tifo.wind',{n:secs}))
    label(bw('story.act.board.tifo.copy'),.194,.221,.053);label(bw('story.act.board.tifo.plan'),.194,.266,.042,dim)
    for(let j=0;j<16;j++){
      const c=j%4,r=Math.floor(j/4)
      box(.432+c*.066,.153+r*.05,.058,.044,s.plan[j]?red:paper,.006)
      const x=.185+c*.21,y=.435+r*.155
      box(x,y+.009,.199,.146,ink0)
      box(x,y,.198,.145,s.now[j]?red:paper)
      g.save();g.globalAlpha=.12;g.beginPath();g.moveTo((x-.099)*W,(y+.07)*H);g.lineTo((x+.099)*W,(y-.07)*H);g.lineTo((x+.099)*W,(y+.07)*H);g.fillStyle=ink0;g.fill();g.restore()
      if(s.now[j])icon(3,x,y,.041,paper)
      if(s.plan[j])icon(3,.432+c*.066,.153+r*.05,.015,paper)
      if(s.gusted===j&&s.t-s.gustAt<1){g.strokeStyle=ink0;g.lineWidth=7;g.strokeRect((x-.079)*W,(y-.061)*H,.158*W,.122*H)}
    }
    label(String(s.flips),.817,.213,.079);label(bw('story.act.board.tifo.flips'),.817,.267,.036,dim)
  }else if(id==='lost-child'){
    const s=state as Lost
    back(bw('story.act.board.lost.title'),bw('story.act.board.lost.meta'))
    SPOTS.forEach((v,i)=>{
      const {x,y}=LOST.at[v]
      box(x,y,.426,.246,ink0);box(x,y,.414,.232,s.pick===v?red:b3)
      icon(i,x,y-.031,.055,paper);label(bw('story.act.board.spot.'+v),x,y+.055,.057,paper,.385)
    })
    for(const [k,list] of [s.a,s.b].entries()){
      const x=.26+k*.48
      ticket(x,.875,.439,.192);label(bw(k?'story.act.board.lost.friend':'story.act.board.lost.vendor'),x,.816,.039,ink0)
      list.forEach((v,n)=>{icon(SPOTS.indexOf(v),x-.135,.868+n*.059,.02,red);label(bw('story.act.board.spot.'+v),x+.036,.868+n*.059,.044,ink0,.276)})
    }
  }else if(id==='four-sightlines'){
    const s=state as Steps
    back(bw('story.act.board.end.title'),bw('story.act.board.end.swaps',{n:s.moves}))
    for(let i=0;i<3;i++){box(.5,.35+i*.2,.96,.045,ink0);box(.5,.333+i*.2,.94,.005,dim)}
    s.h.forEach((n,i)=>{
      const p=s.held===i&&s.at?s.at:{x:.2+i%3*.3,y:.72-Math.floor(i/3)*.2}
      const blocked=isBlocked(s.h,i)
      shirt(p.x,p.y-.027,.075+.036*n,blocked?red:paper,String(n))
      if(blocked)label(bw('story.act.board.end.blocked'),p.x,p.y+.068,.032,paper,.23)
    })
    box(.5,.925,.94,.12,ink0);label('↓   '+bw('story.act.board.end.pitch')+'   ↓',.5,.925,.052)
  }else if(id==='who-was-there'){
    const s=state as Witness,show=s.t<5-s.lv
    back(bw('story.act.board.row.title'),bw(show?'story.act.board.row.look':'story.act.board.row.recall'))
    label(bw(show?'story.act.board.row.remember':'story.act.board.row.who'),.5,.217,.063)
    s.places.forEach(q=>{
      const hit=s.cards.some(c=>c.placed&&c.clue===q.clue)
      box(q.p.x,q.p.y,.18,.151,hit?red:ink0)
      if(show||hit||s.t-q.shown<1.4)icon(q.clue,q.p.x,q.p.y,.049,paper)
      else label('?',q.p.x,q.p.y,.076,dim)
    })
    s.cards.forEach((q,i)=>{if(q.placed)return
      const p=s.held===i&&s.at?s.at:{x:.14+i*.24,y:.86}
      ticket(p.x,p.y,.197,.167);icon(q.clue,p.x,p.y,.05,ink0)})
  }else if(id==='crest-kit'){
    const s=state as Crest
    back(bw('story.act.board.kit.title'),s.phase==='rack'?s.picked.filter(Boolean).length+' / 16':bw('story.act.board.kit.'+s.phase))
    if(s.phase==='rack'){
      for(let j=0;j<24;j++)shirt(.14+(j%6)*.145,.25+Math.floor(j/6)*.16,.114,s.picked[j]?red:paper,String(j+1))
      label(bw('story.act.board.kit.squad'),.5,.89,.053)
    }else{
      shirt(.5,.337,.44,red,'')
      if(s.crest)icon(['wheel','star','hands'].indexOf(s.crest)===1?3:s.crest==='wheel'?0:2,.557,.285,.031,paper)
      if(s.phase==='radio'){ticket(.5,.735,.81,.19);label(bw('story.act.board.kit.silence'),.5,.725,.061,ink0);box(.5,.789,.65*Math.max(0,1-s.pt/4),.012,red)}
      else ['wheel','star','hands'].forEach((v,k)=>{const p=s.held===v&&s.at?s.at:{x:.2+k*.3,y:.8};ticket(p.x,p.y,.25,.18);icon([0,3,2][k]!,p.x,p.y-.022,.049,red);label(bw('story.act.board.crest.'+v),p.x,p.y+.05,.037,ink0,.22)})
    }
  }else if(id==='exhibition'){
    const s=state as Exhibit
    back(bw('story.act.board.museum.title'),s.items.filter(q=>q.slot!==null).length+' / 5')
    for(let j=0;j<5;j++){const x=.14+j%3*.36,y=j<3?.26:.5;box(x,y,.26,.22,ink0);box(x,y+.097,.26,.012,dim);label(String(j+1),x,y,.06,b3)}
    label(bw('story.act.board.museum.home'),.5,.664,.047)
    s.items.forEach(q=>{
      const {x,y}=q.p
      ticket(x,y,.175,.146)
      if(q.k==='shirt')shirt(x,y-.018,.076,red,'')
      else {box(x,y-.018,.11,q.k==='scarf'?.025:.063,red);icon(q.k==='badge'?3:1,x,y-.018,.016,paper)}
      label(bw('story.act.board.thing.'+q.k),x,y+.044,.035,ink0,.161)
    })
  }else if(id==='combo-two'){
    const s=state as Combo
    ;['←','↑','→'].forEach((a,i)=>{const x=.23+i*.28;box(x,.26,.24,.14,i===s.k?red:ink0);label(i<s.k?'✓':a,x,.26,.094);label(bw('story.act.board.combo.'+['pass','return','shoot'][i]!),x,.375,.038)})
  }else if(id==='leaflet-ledger'){
    const s=state as Ledger
    if(s.phase==='log'){ticket(.5,.45,.76,.24);label(bw(s.obs[s.ob]?.answered?'story.act.board.ledger.sent':'story.act.board.ledger.none'),.5,.45,.069,ink0)}
    if(s.phase==='confirm')label(bw('story.act.board.ledger.confirm'),.5,.34,.058)
  }else if(id==='crate-shift'){
    const s=state as Crates
    if(s.phase==='stack'&&s.kinds[s.at])label(bw('story.act.board.crate.'+s.kinds[s.at]!),.5,.208,.065)
    else if(s.phase==='split') ['debt','shirt','pocket'].forEach((a,i)=>label(bw('story.act.board.crate.'+a),.2+i*.3,.69,.038))
  }else if(id==='chalk-goal'||id==='cup-table'){
    const s=state as Rebuild
    if(s.phase!=='toast')for(const q of s.pieces){const p=s.phase==='look'?q.home:q.p;box(p.x,p.y-.071,.19,.05,ink0);label(bw('story.act.board.piece.'+q.k),p.x,p.y-.071,.033,paper,.18)}
  }else if(id==='keepsake-give'){
    const s=state as Give
    for(const q of s.items){box(q.p.x,q.p.y+.099,.26,.066,ink0);label(bw('story.act.board.thing.'+q.k),q.p.x,q.p.y+.099,.037)}
  }
}

