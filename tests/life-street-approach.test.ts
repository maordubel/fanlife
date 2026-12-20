import {expect, it} from 'vitest'
import {approachBand, approachCue} from '@/lib/life/hood/streetApproach'

it('signals approach and gate without repeating on a detour', () => {
  let band = 0
  const heard: string[] = []
  for (const distance of [80,46,45,47,26,12,16,8]) {
    const next = approachBand(distance)
    if (next > band) heard.push(approachCue('ground', next)!.sound)
    band = Math.max(band, next)
  }
  expect(heard).toEqual(['build','roar'])
  expect(approachCue('school',1)).toBeNull()
  expect(approachCue('pitch',2)?.hint).toContain('touchline')
  expect(approachCue('kiosk',2)?.hint).toContain('counter')
})
