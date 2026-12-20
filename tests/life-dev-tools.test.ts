/**
 * The owner's four free dev tools (20.12.2026): fast-check, Spector.js, the GIS city audit and Knip. They stay tools:
 * devDependencies only, Spector only on the owner's QA stand behind its flag, and Knip only reports.
 */
import {describe, expect, it} from 'vitest'
import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync} from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {dependencies: Record<string, string>; devDependencies: Record<string, string>; scripts: Record<string, string>}

describe('LIFE dev tools', () => {
  it('fast-check and knip are devDependencies, Spector is no package at all', () => {
    for (const d of ['fast-check', 'knip']) { expect(pkg.devDependencies[d], d).toBeTruthy(); expect(pkg.dependencies[d], d).toBeUndefined() }
    expect(pkg.dependencies.spectorjs).toBeUndefined(); expect(pkg.devDependencies.spectorjs).toBeUndefined()
  })
  it('Spector loads only on the QA stand, behind ?spector=1, from a pinned file checked by SRI', () => {
    const users = execFileSync('git', ['grep', '-l', '-e', 'SpectorProbe', '-e', 'spectorjs', '--', 'app', 'components', 'lib', 'middleware.ts'], {encoding: 'utf8'}).trim().split('\n').sort()
    expect(users).toEqual(['app/qa/life-world/SpectorProbe.tsx', 'app/qa/life-world/page.tsx'])
    const page = readFileSync('app/qa/life-world/page.tsx', 'utf8')
    expect(page).toMatch(/searchParams\.spector === '1' \? <SpectorProbe>/)
    expect(page).toMatch(/if \(!qaAllowed\(\) && !isOwner\(\)\) notFound\(\)/)
    const probe = readFileSync('app/qa/life-world/SpectorProbe.tsx', 'utf8')
    expect(probe).toMatch(/SPECTOR_SRC = 'https:\/\/cdn\.jsdelivr\.net\/npm\/spectorjs@\d+\.\d+\.\d+\/dist\/spector\.bundle\.js'/)
    expect(probe).toMatch(/SPECTOR_SRI = 'sha384-[A-Za-z0-9+/=]{64}'/)
    expect(probe).toMatch(/s\.integrity = SPECTOR_SRI/)
  })
  it('Knip only reports: scripts, workflows and tests are entries, and nothing runs --fix', () => {
    const k = JSON.parse(readFileSync('knip.json', 'utf8')) as {entry: string[]; 'github-actions': boolean}
    expect(k.entry.some(e => e.startsWith('scripts/**'))).toBe(true)
    expect(k.entry.some(e => e.startsWith('tests/**'))).toBe(true)
    expect(k['github-actions']).toBe(true)
    expect(pkg.scripts['knip:report']).toMatch(/^knip --no-exit-code/)
    expect(Object.values(pkg.scripts).join(' ')).not.toMatch(/knip[^&|;]*--fix/)
    expect(existsSync('docs/life/knip-report.md')).toBe(true)
  })
  it('the GIS audit ships its script, report and QGIS project; the GeoPackage stays out of the repository', () => {
    for (const f of ['scripts/life/city/gis-audit.py', 'scripts/life/city/gis-layers.ts', 'docs/life/gis-audit.md', 'docs/life/gis/life-city-audit.qgz']) expect(existsSync(f), f).toBe(true)
    expect(execFileSync('git', ['ls-files', 'docs/life/gis'], {encoding: 'utf8'})).not.toMatch(/\.gpkg/)
  })
})
