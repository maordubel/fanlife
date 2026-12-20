/**
 * LIFE · every GLB under public/life through the Khronos glTF Validator (Apache-2.0, offline; rule import-first).
 * Fails on a validation error in a file not listed in content/manual/glb-known-issues.json; warnings are reported, not fatal. `npm run life:glb-check` (CI: the doctor's test job).
 */
import validator from 'gltf-validator'
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const walk = d => readdirSync(d).flatMap(n => { const f = path.join(d, n); return statSync(f).isDirectory() ? walk(f) : f.endsWith('.glb') ? [f] : [] })
const files = walk(path.join(root, 'public', 'life'))
const known = new Set(JSON.parse(readFileSync(path.join(root, 'content/manual/glb-known-issues.json'), 'utf8')).files)
let errors = 0, warnings = 0, fresh = 0
const bad = []
for (const f of files) {
  const rel = path.relative(root, f).split(path.sep).join("/")
  const r = await validator.validateBytes(new Uint8Array(readFileSync(f)), {uri: rel, maxIssues: 50,
    // external resources are not loaded: every LIFE GLB must be self-contained
    externalResourceFunction: () => Promise.reject(new Error('external resource'))})
  errors += r.issues.numErrors; warnings += r.issues.numWarnings
  if (r.issues.numErrors && !known.has(rel)) fresh++
  if (r.issues.numErrors) bad.push({known: known.has(rel), file: rel, errors: r.issues.messages.filter(m => m.severity === 0).slice(0, 5).map(m => `${m.code} ${m.pointer ?? ''} ${m.message}`)})
}
console.log(`glb-check: ${files.length} files · ${errors} errors (${fresh} in files not on the known list) · ${warnings} warnings`)
for (const b of bad) console.log(`${b.known ? '○ known' : '✗ NEW'} ${b.file}\n  ${b.errors.join('\n  ')}`)
if (fresh) process.exitCode = 1
