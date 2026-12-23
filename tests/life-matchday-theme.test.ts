import {it,expect} from 'vitest'
import {matchdayTheme,tintStand} from '../components/clubs/life/hood/acts/matchdayTheme'
it('keeps venue and shirt colour independent and chooses readable text',()=>{
 expect(matchdayTheme('#008349','atlas').label).toBe('TEL AVIV')
 expect(matchdayTheme('#a00','athens').primary).toBe('#aa0000')
 expect(matchdayTheme('#ff0').ink).toBe('#000000')
 expect(matchdayTheme('#002255').ink).toBe('#ffffff')
})
it('transfers shirt dye and leaves the field, skin and paper untouched',()=>{
 const pixels=new Uint8ClampedArray([190,20,28,255,60,130,50,255,200,138,88,255,231,231,231,255])
 const rest=pixels.slice(4)
 tintStand(pixels,[0,128,64])
 expect(pixels[1]).toBe(190)
 expect(pixels.slice(4)).toEqual(rest)
})
