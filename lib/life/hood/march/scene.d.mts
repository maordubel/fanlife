type Appearance={primary:string;secondary:string;short:string;gate:string;name:string}
export function mountMarch(host:HTMLElement,options:{
 clubs:Appearance[]
 still:boolean
 cue:(key:string)=>void
 win:()=>void
 close:()=>void
}):()=>void
