import {expect,it} from 'vitest'
import {carriageway} from './carriageway'

it('allows a kerb to host a car but keeps the bumper out of a side street across a cell boundary',()=>{
  const kerb={p:[{x:0,z:0},{x:90,z:0}],road:12}
  const branch={p:[{x:36,z:0},{x:36,z:50}],road:6}
  const roads=[kerb,branch]
  const onRoad=carriageway(roads)
  expect(carriageway(roads)).toBe(onRoad)
  expect(onRoad({x:30,z:5})).toBe(true)
  expect(onRoad({x:30,z:5},.9,kerb)).toBe(false)
  expect(onRoad({x:32.2,z:5},.9,kerb)).toBe(true)
  expect(onRoad({x:31.95,z:5},.9,kerb)).toBe(false)
  expect(onRoad({x:36,z:5},.9,kerb)).toBe(true)
})
