export function chart(level:number){
 const notes=level===0?[0,0,1,0,0,0,1,0,0,1,0,1]:level===1?[0,0,1,0,0,1,1,0,1,0,0,1]:[1,0,1,1,0,1,1,0,1,1,0,1]
 return {notes,period:60/[76,96,116][level]!,window:[.39,.31,.24][level]!,goal:[6,8,10][level]!,marks:Array<boolean>(12).fill(false),last:-1,hits:0,finished:false}
}
export type Chart=ReturnType<typeof chart>
export function judge(s:Chart,beat:number,zone:number){
 const n=Math.round(beat)
 if(s.finished||n<4||n>=24||n%8<4||n<=s.last)return ''
 const gap=beat-n
 if(Math.abs(gap)>s.window)return gap<0?'Early':'Late'
 const index=Math.floor(n/8)*4+n%8-4
 s.last=n
 if(zone!==s.notes[index])return zone?'Move to the centre':'Catch the rim'
 s.marks[index]=true;s.hits++
 return Math.abs(gap)<.12?'Perfect!':'In time'
}