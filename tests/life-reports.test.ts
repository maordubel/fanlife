import {describe,it,expect,vi} from 'vitest'
vi.mock('server-only',()=>({}))
import {shapeReport} from '../lib/life/admin/reports'

describe('LIFE owner reports (rule life-admin-desk)',()=>{
  it('keeps only what it can trust',()=>{
    const r=shapeReport({club:'hapoel-tel-aviv',note:'x'.repeat(5000),mark:{u:0.5,v:2},shot:'data:image/png;base64,AAAA',viewport:[390,844],year:1990,stats:{calls:12}},new Date('2026-12-18T12:00:00Z'))
    expect(r.club).toBe('hapoel-tel-aviv');expect(r.note.length).toBe(2000);expect(r.mark).toBeNull();expect(r.shotData).toBeNull();expect(r.shot).toBe(false)
    expect(r.id).toMatch(/^20261218120000-[0-9a-f]{6}$/);expect(r.status).toBe('open');expect(r.viewport).toEqual([390,844])
  })
  it('accepts a small JPEG and a mark inside the picture',()=>{
    const r=shapeReport({club:'panathinaikos',mark:{u:0.25,v:0.75},shot:'data:image/jpeg;base64,/9j/AAAA'})
    expect(r.shot).toBe(true);expect(r.mark).toEqual({u:0.25,v:0.75})
  })
  it('refuses a club id with odd characters',()=>{expect(shapeReport({club:'../../x'}).club).toBe('x')})
})
