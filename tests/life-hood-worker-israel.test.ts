import {describe, expect, it} from 'vitest'
import {isIsraeliStreet, isTelAviv, workerBridge, workerDoc, workerPlate} from '@/lib/life/hood/workerArt'

describe('THE WORKER\'s Tel Aviv street stills in Haifa and Petah Tikva (owner, 30.11.2026)', () => {
  it('Haifa and Petah Tikva take the street plates and films; nobody else does', () => {
    for (const t of ['Tel Aviv', 'Haifa', 'Petah Tikva', 'Petach Tikva']) { expect(isIsraeliStreet(t), t).toBe(true); expect(workerPlate('first-noise', t)).toBe('/life/worker/tlv/introBeacon.webp'); expect(workerBridge(3, t)).toMatch(/^\/life\/worker\/tlv\/film\//) }
    for (const t of ['Athens', 'Glasgow', 'Istanbul', null]) { expect(isIsraeliStreet(t), String(t)).toBe(false); expect(workerBridge(3, t)).toBeNull() }
  })
  it('the documents (the bus ticket, the coupon) and the Tel Aviv check stay Tel Aviv\'s alone', () => {
    expect(isTelAviv('Haifa')).toBe(false); expect(isTelAviv('Petah Tikva')).toBe(false)
    expect(workerDoc('papers', 'Haifa')).toBeNull(); expect(workerDoc('papers', 'Tel Aviv')).not.toBeNull()
  })
})
