import {expect, it} from 'vitest'
import {roomFloors} from '@/lib/life/hood/places/roomFloor'
it('LIFE · a room’s floor carries him whether or not its picture is built yet', () => {
  const f = roomFloors({home: {y: 0.16, rooms: {hall: {x0: 0, x1: 2, z0: 0, z1: 2}}}, venues: {cafe: {y: 0.2, rooms: [{x0: 10, x1: 14, z0: 0, z1: 5}]}}})
  expect(f(1, 1)).toBe(0.16); expect(f(12, 3)).toBe(0.2); expect(f(5, 5)).toBe(0)
})
