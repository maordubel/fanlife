import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/master/store', () => ({
  readState: async () => ({clubs: [
    {id:'zrinjski-mostar',status:'live'},
    {id:'maccabi-haifa',status:'paused'},
    {id:'al-ahly',status:'research'},
  ]}),
}))
vi.mock('@/lib/home/hub-model', () => ({
  hubModels: async () => ({strict: [{id:'zrinjski-mostar',open:true}, {id:'al-ahly',open:false}]}),
}))
vi.mock('@/lib/home/hub-open', () => ({isOpenClub: (club: {open:boolean}|undefined) => club?.open===true}))
vi.mock('@/lib/fanlife/catalog', () => ({
  fanSlug: (sub:string, id:string) => sub+'--'+id,
  fanShirts: async () => [{
    slug:'existing-closet-key', club:'zrinjski-mostar', clubName:'Zrinjski Mostar',
    archiveId:'zrinjski-mostar:home', src:'', seasonLabel:'2024/25',
    variant:'home', kit:{id:'zrinjski-mostar:home'},
  }],
}))
vi.mock('@/lib/clubs/resolver', () => ({loadClub: async () => ({data:{}})}))
vi.mock('@/lib/clubs/kit-index', async importOriginal => {
  const original = await importOriginal<typeof import('@/lib/clubs/kit-index')>()
  return {...original, clubKitIndex: () => {
    const row = {id:'zrinjski-mostar:home',assets:[
      {kind:'svg-reconstruction',url:'/club-kits/zrinjski-mostar/svg/home.svg',approximate:false},
    ]}
    return {records:[row],byId:new Map([[row.id,row]]),supplements:[
      {id:'zrinjski-mostar:svg-reconstruction:extra',season:'2025/26',type:'away',
        asset:{kind:'svg-reconstruction',url:'/extra.svg'}},
      {id:'zrinjski-mostar:indexed-photo:extra',season:'2025-26',type:'away',
        asset:{kind:'garment-photo',url:'/extra.webp'}},
    ]}
  }}
})

import {albumShirts,openAlbumClubIds} from '@/lib/fanlife/shirt-archive'
import {KIT_ART_VERSION} from '@/lib/clubs/kit-art-version'

describe('All Shirts uses the public club list and the canonical archive', () => {
  it('uses the sourced SVG without changing the existing closet key', async () => {
    const clubs = await openAlbumClubIds()
    expect(clubs).toEqual(['zrinjski-mostar'])
    const shirts = await albumShirts(clubs)
    expect(shirts[0]).toMatchObject({
      slug:'existing-closet-key',archiveId:'zrinjski-mostar:home',
      media:{url:'/club-kits/zrinjski-mostar/svg/home.svg?v='+KIT_ART_VERSION},
    })
    expect(shirts).toHaveLength(2)
    expect(shirts[1]).toMatchObject({
      archiveId:'zrinjski-mostar:artwork:extra',sourceOnly:true,media:{url:'/extra.webp'},
    })
  })
})
