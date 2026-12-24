import type {SpotCopy} from '@/components/album/AlbumSpot'
type M={albumSpotK:string;albumSpotTitle:string;albumSpotLine:string;albumSpotHave:string;albumSpotCta:string;albumSpotSealed:string;albumSpotHeld:string}
/** the words of an album spot from a club surface's messages; `title` replaces the club's own title where the place has its own */
export const spotCopy=(m:M,club:string,title?:string):SpotCopy=>({k:m.albumSpotK,title:title??m.albumSpotTitle.replace('{club}',club),line:m.albumSpotLine,have:m.albumSpotHave,cta:m.albumSpotCta,sealed:m.albumSpotSealed,held:m.albumSpotHeld})
