/** LIFE · the film kit: page.ts as one script, for a page that already plays the game. */
import {build} from 'esbuild'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..')
export const bundle = async () => (await build({entryPoints: [path.join(here, 'page.ts')], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022', alias: {'@': root}, nodePaths: [path.join(root, 'node_modules')], logLevel: 'error', tsconfig: path.join(root, 'tsconfig.json'), define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}})).outputFiles[0].text
