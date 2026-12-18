import {it,expect} from 'vitest'
import {spawnSync} from 'node:child_process'

it('every LIFE GLB passes the Khronos glTF Validator (known issues listed in content/manual/glb-known-issues.json)',()=>{
  const r=spawnSync(process.execPath,['scripts/life/assets/validate-glb.mjs'],{encoding:'utf8',timeout:120000})
  expect(r.stdout).toMatch(/glb-check: \d+ files/)
  expect(r.status,r.stdout.slice(0,4000)).toBe(0)
},130000)
