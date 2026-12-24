/** The game's own GLB bodies and clips read from `public/` under Node: geometry, bones and clips; no pictures (there is no canvas). */
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type {GLTF, GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const PUB = path.join(process.cwd(), 'public')
export const publicFile = (url: string) => path.join(PUB, url.replace(/[?#].*$/, ''))

/** a GLB without its textures: what is left is what moves */
function bare(b: Buffer): ArrayBuffer {
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString()) as Record<string, unknown>, bin = b.subarray(20 + jl + 8), kept = (l: unknown) => ((l as string[] | undefined) ?? []).filter(e => !/texture/.test(e))
  delete j.textures; delete j.images; delete j.samplers
  j.materials = ((j.materials as {name: string}[] | undefined) ?? []).map(m => ({name: m.name})); j.extensionsRequired = kept(j.extensionsRequired); j.extensionsUsed = kept(j.extensionsUsed)
  let s = JSON.stringify(j); while (Buffer.byteLength(s) % 4) s += ' '
  const js = Buffer.from(s), out = Buffer.alloc(28 + js.length + bin.length)
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(js.length, 12); out.writeUInt32LE(0x4e4f534a, 16); js.copy(out, 20)
  out.writeUInt32LE(bin.length, 20 + js.length); out.writeUInt32LE(0x004e4942, 24 + js.length); bin.copy(out, 28 + js.length)
  return out.buffer.slice(out.byteOffset, out.byteOffset + out.length) as ArrayBuffer
}

/** `vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))` */
export function diskLoader<M extends {GLTFLoader: typeof GLTFLoader}>(real: M): M {
  class Disk extends real.GLTFLoader {
    override async loadAsync(url: string): Promise<GLTF> { await MeshoptDecoder.ready; return this.setMeshoptDecoder(MeshoptDecoder).parseAsync(bare(readFileSync(publicFile(url))), '') }
    override load(url: string, ok: (g: GLTF) => void, _p?: unknown, bad?: (e: unknown) => void): void { this.loadAsync(url).then(ok, e => bad?.(e)) }
  }
  return {...real, GLTFLoader: Disk}
}
/** `fetch` for the kit's manifest */
export const diskFetch = async (url: string) => new Response(readFileSync(publicFile(String(url))))
