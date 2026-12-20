import type {Shape, Mien} from './castWear'

// Keep kinship in the cheek line and brow, even when a different rig takes over.
// Shape: width, chin, eyelid opening, mouth width, lip volume and brow angle.
type Lead = {shape:Shape; iris:string; curl:number; part:number; mien:Mien; crease:number}
const face=(shape:Shape,iris:string,curl:number,part:number,mien:Mien,crease=0):Lead=>
  ({shape,iris,curl,part,mien,crease})
export const leads:Record<string,Lead>={
  pogi:face([.19,-.12,.18,.17,.12,-.18],'#57341f',.184,-.055,'eager'),
  kobi:face([-.24,.28,-.16,.27,-.11,-.19],'#51321f',.119,.09,'wry',.09),
  rachel:face([.13,-.09,.12,-.13,.14,-.27],'#452e20',.135,-.12,'kind',.052),
  kiosk:face([.38,-.16,-.21,.34,.12,.08],'#573e2b',.046,.01,'warm',.16),
  ofir:face([.14,.21,-.13,.08,-.08,.31],'#39271c',.024,0,'dry'),
  amit:face([-.22,.13,.23,-.16,.09,-.32],'#4e2e16',.083,.12,'shy'),
  keren:face([-.09,-.14,.26,.23,.19,-.17],'#543925',.162,-.05,'eager'),
  efi:face([.29,.17,-.16,.18,-.12,.24],'#34251c',.173,.03,'busy'),
  barry:face([-.35,.39,-.28,-.18,-.23,-.34],'#655442',.041,.19,'tired',.19),
  ilan:face([.26,.19,-.18,.14,-.14,.16],'#7a4a26',.06,-.12,'proud',.125),
  yonatan:face([-.14,-.16,.15,.25,.12,-.11],'#56402d',.142,.1,'dreamy'),
  hero:face([-.05,.06,.16,.13,.08,-.14],'#4d3724',.145,.07,'eager'),
  father:face([.21,.23,-.12,.13,-.15,-.14],'#543d29',.07,.15,'kind',.094),
  mother:face([-.12,.15,.14,.21,.08,-.18],'#4e3527',.103,-.16,'warm',.055),
  friend:face([.14,-.13,.11,.31,.09,.19],'#45372a',.121,-.07,'wry'),
  rival:face([.11,.25,-.13,-.08,-.16,.35],'#392716',.063,.08,'stern'),
  wild:face([-.14,.13,.2,.24,.13,.08],'#674831',.19,-.03,'sly'),
  'ath-kiosk':face([.27,.14,-.17,.23,.06,-.12],'#534334',.09,.07,'warm',.13),
  'ath-neighbour':face([.16,-.11,.13,.12,.14,-.23],'#584534',.148,-.08,'kind',.1),
}

export function leadKey(id:string){
  if(!id.startsWith('look-'))return ''
  const base=id.replace(/^look-/,'').replace(/-(00|10|20|90)s$/,'')
  if(base==='hta-neighbour')return '' // Batya keeps the original sculpt.
  if(base==='kiosk'||base==='neighbour')return 'ath-'+base
  return base.replace(/^hta-/,'').replace(/-(adult|teen|6|8|12|15|18)$/,'')
}
