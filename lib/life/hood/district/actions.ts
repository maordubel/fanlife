import type {TalkChoice} from '../talk'
const objects:Record<string,string>={
  'open-radio':'Radio','open-wall':'Ball','f02-colour':'Scarf','f06-envelope':'Packet'
}
// Never construct an effect or hide an unavailable alternative.
export function actionFor(options:readonly TalkChoice[]){
  const actions=options.map((c,index)=>({index,parts:c.effect?.split(':')??[]}))
    .filter(x=>x.parts[0]==='story'&&x.parts[1]==='accept')
  const id=actions[0]?.parts[2]
  if(!id||!objects[id]||actions.length<2||actions.length>3||actions.some(a=>a.parts[2]!==id)) return null
  return {object:objects[id]!,indices:actions.map(a=>a.index)}
}
