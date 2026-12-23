// the jerseys, packed: welded, quantized, meshopt; named by the body they were hung on
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {weld,dedup,prune,meshopt} from '@gltf-transform/functions'
import {readdirSync,mkdirSync,statSync} from 'node:fs'
await MeshoptDecoder.ready;await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const [IN,OUT]=process.argv.slice(2);mkdirSync(OUT,{recursive:true});const N={'look-hero-6':'6','look-hta-pogi-8':'8','look-hero-12':'12','look-fan-teen-20s':'teen','look-fan-man-20s':'man'}
let sum=0
for(const f of readdirSync(IN).filter(f=>f.endsWith('.glb')).sort()){const k=Object.keys(N).find(k=>f.startsWith(k+'-'));const d=await io.read(IN+'/'+f)
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())for(const s of p.listSemantics())if(!['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'].includes(s))p.setAttribute(s,null)
await d.transform(weld(),dedup(),prune({keepAttributes:true}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:14}))
const o=OUT+'/'+f.replace(k+'-',N[k]+'-');await io.write(o,d);sum+=statSync(o).size;console.log(o.split('/').pop(),statSync(o).size,d.getRoot().listMeshes().map(m=>m.getName()+':'+m.listPrimitives()[0].getAttribute('POSITION').getCount()).join(' '))}
console.log(sum)
