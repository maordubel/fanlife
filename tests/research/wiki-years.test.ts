import {describe,expect,it} from 'vitest'
import {readInfobox} from '@/scripts/research/wiki-years'

const club={re:/Testers FC/i,native:[]}
const page=(rows:string)=>`{{Infobox football biography\n| name = Jon Doe\n| youthyears1 = 1990–1994 | youthclubs1 = [[Testers FC]]\n${rows}\n}}\nJon Doe is a footballer.`
describe('years from a footballer infobox',()=>{
 it('reads the senior rows naming the club, never the youth row',()=>{
  expect(readInfobox(page('| years1 = 1995–1998 | clubs1 = [[Other FC]]\n| years2 = 1999–2003 | clubs2 = [[Testers FC]]\n| years3 = 2005 | clubs3 = [[Testers FC]] (loan)'),club)).toEqual({from:1999,to:2005})
 })
 it('keeps nothing when only the youth row names the club, or on a disambiguation page',()=>{
  expect(readInfobox(page('| years1 = 1995–1998 | clubs1 = [[Other FC]]'),club)).toBeNull()
  expect(readInfobox('Jon Doe may refer to:\n* Jon Doe (footballer)',club)).toBeNull()
 })
 it('reads two-digit end years and the club\'s B side stays out',()=>{
  expect(readInfobox(page('| years1 = 1999–03 | clubs1 = Testers FC\n| years2 = 2004–2006 | clubs2 = Testers FC B'),club)).toEqual({from:1999,to:2003})
 })
})

describe('a search result is the man only when its title carries his name',()=>{
 it('matches by family name in either order and either script, never a stranger',async()=>{
  const {sameMan}=await import('@/scripts/research/wiki-years')
  expect(sameMan('Vasilis Siokos',['Vasilis Siokos','Σιώκος Βασίλης'])).toBe(true)
  expect(sameMan('Βασίλης Σιώκος',['Vasilis Siokos','Σιώκος Βασίλης'])).toBe(true)
  expect(sameMan('Olympiacos F.C.',['Vasilis Siokos'])).toBe(false)
 })
})
