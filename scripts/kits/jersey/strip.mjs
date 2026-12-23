import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import {dequantize,prune} from '@gltf-transform/functions'
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const R=new URL('../../../public/life/assets/cast/',import.meta.url).pathname
for(const id of process.argv.slice(2)){const d=await io.read(R+id+'.glb');for(const m of d.getRoot().listMaterials()){m.setBaseColorTexture(null).setNormalTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null)}
for(const n of d.getRoot().listNodes())if(n.getMesh()&&!/^(Body|Clothes|Head)$/.test(n.getName()))n.dispose()
for(const a of d.getRoot().listAnimations())a.dispose()
await d.transform(dequantize(),prune({keepAttributes:true}));for(const e of d.getRoot().listExtensionsUsed())e.dispose();await io.write(process.env.O+'/'+id+'.glb',d);console.log(id)}
