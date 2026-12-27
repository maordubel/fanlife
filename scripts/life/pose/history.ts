/** Hapoel Tel Aviv archive stills only. Not a source of street actors, dialogue or club variants. */
import * as T from 'three'
import {fitCast} from '@/lib/life/rush-render/human/fitCast'
import {humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {mountPortrait,type Plate} from '@/lib/life/rush-render/human/yosefR5'
import type {TopCut,BottomCut} from '@/lib/life/wardrobe/types'

type Subject = Plate & {height:number; heavy:boolean; shirt:TopCut; top:string; pants:string; bottom:BottomCut; no?:number; long:boolean}
function still(id:string,height:number,width:number,jaw:number,length:number,nose:number,neck:number,hairline:number,hair:string,shirt:TopCut,top:string,collar:string,bottom:BottomCut,pants:string,extra:Partial<Subject>={}):Subject {
 return {id,height,width,jaw,length,nose,neck,hairline,hair,shirt,top,collar,bottom,pants,long:false,heavy:false,...extra}
}
const light='#efece5', dark='#222326'
export const archive = [
 still('moshe-sinai',1.76,1,.97,.99,1.08,1,69,'#29211d','shirt','#385472','#263e55','jeans','#252939'),
 still('shalom-tikva',1.78,.975,.955,1,1.04,.95,126,'#211613','polo','#b71425',light,'shorts','#bd1624',{curls:true,no:14}),
 still('shavit-elimelech',1.9,.975,.925,1.025,1.16,1.03,115,'#151314','training','#18191d','#44454b','joggers','#1c1e23',{long:true}),
 still('shaul-eisenberg',1.77,1.1,1.14,1,.88,1.13,94,'#423b36','shirt',light,'#dcdad4','trousers','#363639',{heavy:true}),
 still('eli-tabib',1.79,.96,.93,1.02,1.075,.96,119,'#302a25','shirt','#17181a',dark,'jeans','#343744'),
 still('ofer-yannay',1.81,1.085,1.07,.965,.89,1.09,112,'#474443','tee','#595b61','#38393e','trousers','#22252b',{heavy:true})
]
export function dressStill(opt:HumanOptions, id:string,club?:string){
 const a=archive.find(p=>p.id===id)
 if(!a||club!=='hapoel-tel-aviv')throw Error('Unknown archive portrait for club: '+id)
 opt.skin=a.heavy?'#e1b696':'#cb906d'
 opt.height=a.height;opt.face=id;opt.top=a.top;opt.pants=a.pants;opt.hair=a.hair
 opt.outfit={id,key:id,top:{cut:a.shirt,a:a.top,b:a.collar,c:a.collar,no:a.no,long:a.long},
  bottom:{cut:a.bottom,a:a.pants,b:a.collar},kit:null,shoes:dark,pieces:[],hat:false,scarf:false}
 return a.heavy?'father_heavy' as const:'father' as const
}
export function attachStill(fig:T.Group,id:string,keep:<D extends {dispose():void}>(d:D)=>D){
 const a=archive.find(p=>p.id===id), h=humanOf(fig)
 if(!a||!h?.model)throw Error('Missing model for '+id)
 const cache=new Map<T.BufferGeometry,T.BufferGeometry>()
 fitCast(h.model,'cast:'+id,cache)
 for(const g of cache.values())keep(g)
 h.updateYosef=mountPortrait(h.model,h.fine,keep,false,a)
 if(!h.updateYosef)throw Error('Missing portrait anchors for '+id)
 if(a.no)h.model.traverse(obj=>{
  const m=obj as T.Mesh
  if(!m.isMesh||!(m.material instanceof T.MeshStandardMaterial))return
  const src=m.material, mat=keep(src.clone())
  mat.customProgramCacheKey=()=>src.customProgramCacheKey()+'-archive-'+a.no
  mat.onBeforeCompile=(sh,r)=>{
   src.onBeforeCompile.call(mat,sh,r)
   if(!sh.uniforms.coP)return
   sh.fragmentShader=sh.fragmentShader.replace('float hipF = front',`
    o=mix(o,B,front*coNum(x-.097,y-.64,${a.no}.,.047));
    float hipF = front`).replace('o = mix(o, o * .52',`
    o=mix(o,B,(1.-sleeve)*coNum(front>.5?x:-x,y-neck+.26,${a.no}.,front>.5?.062:.095));
    o = mix(o, o * .52`)
  }
  m.material=mat
 })
}
