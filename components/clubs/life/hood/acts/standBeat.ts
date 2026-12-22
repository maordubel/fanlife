export function chart(level:number,variation=0){
 const notes=level===0?[0,0,1,0,0,0,1,0,0,1,0,1]:level===1?[0,0,1,0,0,1,1,0,1,0,0,1]:[1,0,1,1,0,1,1,0,1,1,0,1]
 // Rotate each phrase independently. Keep the very first call familiar.
 for(let bar=0;bar<3;bar++){
   const shift=(variation*(bar===1?3:1)+Math.floor(variation/4)*bar)%4
   const phrase=notes.slice(bar*4,bar*4+4)
   for(let i=0;i<4;i++)notes[bar*4+i]=phrase[(i+shift)%4]!
 }
 return {notes,period:60/[76,96,116][level]!,window:[.39,.31,.24][level]!,goal:[6,8,10][level]!,marks:Array<boolean>(12).fill(false),last:-1,hits:0,finished:false,combo:0,best:0,points:0,perfect:0,previous:-2,missed:Array<boolean>(12).fill(false)}
}
export type Chart=ReturnType<typeof chart>
export function expire(s:Chart,beat:number){
 for(let j=0;j<12;j++){
   const due=j+4+4*Math.floor(j/4)
   if(beat<=due+s.window)break
   if(!s.marks[j]&&!s.missed[j]){
     s.missed[j]=true;s.combo=0
     if(due>s.last){s.last=due;return true}
   }
 }
 return false
}
export function judge(s:Chart,beat:number,zone:number){
 const n=Math.round(beat)
 if(s.finished||n<4||n>=24||n%8<4||n<=s.last)return ''
 const gap=beat-n
 if(Math.abs(gap)>s.window)return gap<0?'Early':'Late'
 const index=Math.floor(n/8)*4+n%8-4
 s.last=n
 if(zone!==s.notes[index]){s.combo=0;s.missed[index]=true;return zone?'Hit Boom':'Hit Rim'}
 const precise=Math.abs(gap)<.12
 s.combo=index===s.previous+1?s.combo+1:1
 s.previous=index;s.best=Math.max(s.best,s.combo)
 if(precise)s.perfect++
 s.points+=(precise?100:60)+10*(s.combo-1)
 s.marks[index]=true;s.hits++
 return precise?'Perfect!':'In time'
}
export function record(slots:number[],beat:number,zone:number){
 const slot=Math.round(beat)
 if(slot<0||slot>=4||slots[slot]!==-1)return false
 slots[slot]=zone
 return true
}
