'use client'
import {AlbumApp,type AlbumProps} from './AlbumApp'
import {signInWithGoogle} from '@/lib/portal/sync'
import {facts,bag,bagDrop,bagTakeBack,crossOut,redeemCode,claimDaily,markOpened,refresh,setWing,startAlbum,stick,tradeIn,usePick} from '@/app/album/actions'

/** binds the live server actions to THE ALBUM (the QA harness binds fixtures instead) */
export function AlbumClient(props:Omit<AlbumProps,'actions'>){
 return <AlbumApp {...props} actions={{start:startAlbum,wing:setWing,daily:claimDaily,opened:markOpened,stick,pick:usePick,trade:tradeIn,refresh,bag,bagDrop,bagTakeBack,redeem:redeemCode,cross:crossOut,facts,signIn:()=>void signInWithGoogle('/album')}}/>
}
