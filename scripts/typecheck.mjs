#!/usr/bin/env node
/**
 * The type-check, with the archive's data read as data (1.12.2026).
 *
 * `tsc -p tsconfig.all.json` used to type every JSON file the code imports, down to the last
 * literal. About 93 MB of club packs, research waves and generated tables reached the checker
 * that way, and on 30.11.2026 it filled a 6 GB heap (CI run 46497944295). The data waves grow
 * every day, so a bigger heap only moves the day it breaks again.
 *
 * A JSON file larger than LIMIT is a data file, not a shape the code is written against: it
 * is typed here as `any` through a `paths` entry, so the checker never builds its literal
 * types. Measured on the app's own code: 5.66 GB → 2.39 GB, 160 s → 68 s, zero new errors.
 * Small JSON (messages, manifests, settings) keeps its full types, and so does any JSON that
 * sits beside the code in `lib/`, `components/` or `app/`: content the code is written against.
 *
 * The generated config and the stub live in `.next/`, which the repository never carries.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'

const ROOT = process.cwd()
const LIMIT = 300_000
const OUT = join(ROOT, '.next', 'typecheck')

const tracked = execFileSync('git', ['ls-files', '-z', '*.json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\0').filter(Boolean)
const CODE = /^(lib|components|app)\//
const big = tracked.filter(f => { if (CODE.test(f)) return false; try { return statSync(join(ROOT, f)).size > LIMIT } catch { return false } })

const ts = createRequire(import.meta.url)('typescript')
const base = ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile).config ?? {}
const alias = base.compilerOptions?.paths ?? { '@/*': ['./*'] }

mkdirSync(OUT, { recursive: true })
writeFileSync(join(OUT, 'json-data.d.ts'), 'declare const value: any\nexport default value\n')
const paths = {}
for (const f of big) paths[`@/${f}`] = ['./.next/typecheck/json-data.d.ts']
for (const [k, v] of Object.entries(alias)) paths[k] = v
writeFileSync(join(OUT, 'tsconfig.json'), JSON.stringify({
  extends: '../../tsconfig.all.json',
  compilerOptions: { baseUrl: '../..', paths },
}, null, 2))

console.log(`typecheck: ${big.length} JSON files over ${LIMIT / 1000} kB read as data`)
const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
const run = spawnSync(process.execPath, [tsc, '--noEmit', '-p', join(OUT, 'tsconfig.json'), ...process.argv.slice(2)], { stdio: 'inherit' })
process.exit(run.status ?? 1)
