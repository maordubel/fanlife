// Trusted repository GLBs only. Convert the bind pose in memory with the game's own loader.
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {Vector3} from 'three'
const src=readFileSync(process.argv[2])
if(src.toString('ascii',0,4)!=='glTF'||src.readUInt32LE(4)!==2)throw Error('Expected GLB v2')
const end=20+src.readUInt32LE(12)
const doc=JSON.parse(src.toString('utf8',20,end))
if(doc.buffers.some(b=>b.uri))throw Error('External buffers unsupported')
delete doc.images
delete doc.textures
delete doc.materials
delete doc.animations
for(const m of doc.meshes)for(const p of m.primitives)delete p.material
const meta=Buffer.from(JSON.stringify(doc))
const size=(meta.length+3)&~3
const glb=Buffer.alloc(20+size+src.length-end,32)
src.copy(glb,0,0,20)
glb.writeUInt32LE(glb.length,8)
glb.writeUInt32LE(size,12)
meta.copy(glb,20)
src.copy(glb,20+size,end)
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(glb.buffer,'')
scene.updateMatrixWorld(true)
const meshes=[]
scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry, vertices=[], faces=[], p=new Vector3()
  if(o.isSkinnedMesh)o.skeleton.update()
  for(let i=0;i<g.attributes.position.count;i++)vertices.push(o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).toArray())
  const n=g.index?.count??vertices.length
  for(let i=0;i<n;i+=3)faces.push(g.index?[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)]:[i,i+1,i+2])
  meshes.push({name:o.name,vertices,faces})
})
process.stdout.write(JSON.stringify(meshes))
