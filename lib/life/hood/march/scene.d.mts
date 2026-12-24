type Appearance={primary:string;secondary:string;short:string;gate:string;name:string}
export function mountMarch(host:HTMLElement,options:{
 clubs:Appearance[]
 still:boolean
 /** the words of the march in his language, by key (`acts/crew-lines.ts`) */
 line:(key:string,vars?:Record<string,string|number>)=>string
 /** what the rules answered, in his language */
 said:(line:string)=>string
 dir:'ltr'|'rtl'
 cue:(key:string)=>void
 win:()=>void
 close:()=>void
}):()=>void
