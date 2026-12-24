/** a sticker's name in two lines, the particle with the surname (VAN DIJK, BEN SHIMOL, EL SOLIA) — the same list as the press (scripts/album/stickers.py → split_name) */
const PARTICLES=new Set(['ben','bar','van','von','der','den','de','da','do','dos','das','di','del','della','dal','la','le','el','al','abu','ibn','bin','ter','ten','du','ait','aït'])
export function splitName(name:string):[first:string,last:string]{
 const p=name.split(' ');let i=p.length-1
 while(i>1&&PARTICLES.has(p[i-1]!.toLowerCase()))i--
 return [p.slice(0,i).join(' '),p.slice(i).join(' ')]
}
