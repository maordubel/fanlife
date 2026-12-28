import {ownerRoute} from '@/lib/life/lock/pilots'
import {NextRequest,NextResponse} from 'next/server'
import {uiLocale} from '@/lib/clubs/locale'
import {evaluationMode} from '@/lib/master/mode'
import {clubFromHost,DEFAULT_CLUB} from '@/lib/master/registry'
import {friendQuery,isLifePath,LIFE_SOON_PATH} from '@/lib/life/lock/paths'
import {ADMIN_COOKIE,ownerFromCookie} from '@/lib/master/admin-edge'
/** LIFE is closed (owner, 24.11.2026): every LIFE page shows Coming soon; only the owner's verified cookie enters. */
export function middleware(r:NextRequest){if(!isLifePath(r.nextUrl.pathname)&&!/^\/master\/life\/?$/.test(r.nextUrl.pathname))return inner(r);return lifeGate(r,inner(r))}
/** LIFE is closed (owner, 24.11.2026): every LIFE page shows Coming soon; only the owner's verified cookie enters. */
async function lifeGate(r:NextRequest,open:NextResponse):Promise<NextResponse>{
const owner=await ownerFromCookie({FAN_LIFE_ADMIN_KEY:process.env.FAN_LIFE_ADMIN_KEY,NODE_ENV:process.env.NODE_ENV},r.cookies.get(ADMIN_COOKIE)?.value).catch(()=>false)
if(owner && ownerRoute(r.nextUrl.pathname,r.nextUrl.searchParams.get("launch"),r.nextUrl.searchParams.has("take"))){open.headers.set("Cache-Control","private, no-store");return open}
// behind Cloudflare and Cloud Run nextUrl reads https://localhost:3000 (a rewrite there 500'd) and a relative Location is an Invalid URL here: redirect to the public host the request came in on (24.11.2026)
const host=(r.headers.get('x-forwarded-host')||r.headers.get('host')||r.nextUrl.host).split(',')[0]!.trim().toLowerCase();const safe=/^([a-z0-9-]+\.)*dubelteam\.com$|^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)?host:'fanlife.dubelteam.com';const proto=/^(localhost|127\.0\.0\.1)(:|$)/.test(safe)?'http':'https';const res=NextResponse.redirect(`${proto}://${safe}${owner?'/life':LIFE_SOON_PATH+friendQuery(r.nextUrl.searchParams.get('f'))}`,307);res.headers.set('X-Robots-Tag','noindex, nofollow');res.headers.set('Cache-Control','private, no-store');return res}
function inner(r:NextRequest){let fresh:string|undefined;if(evaluationMode()&&!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.cookies.get('fan-life-tester')?.value||'')){fresh=crypto.randomUUID();r.cookies.set('fan-life-tester',fresh)}const headers=new Headers(r.headers);headers.set('x-fan-life-path',r.nextUrl.pathname);headers.delete('x-fan-life-locale');headers.set('x-fan-life-locale',r.nextUrl.pathname.startsWith('/clubs/')?uiLocale(r.nextUrl.searchParams.get('lang')||undefined):'en');headers.delete('x-fan-life-club');const hostClub=clubFromHost(r.headers.get('host'));if(hostClub)headers.set('x-fan-life-club',hostClub);headers.delete('x-fan-life-tester');if(evaluationMode())headers.set('x-fan-life-tester',r.cookies.get('fan-life-tester')?.value||'');// Redirect before the legacy layout can replace the page with its closed-gate UI.
const sharedPaths:Record<string,string>={'/timeline':'timeline','/timeline/order':'timeline','/trivia':'trivia','/memory':'memory','/xi':'xi','/archive':'archive','/polls':'polls','/blind-cow':'blind-cow'}
const sharedTimeline=hostClub&&hostClub!==DEFAULT_CLUB&&['GET','HEAD'].includes(r.method)&&Object.hasOwn(sharedPaths,r.nextUrl.pathname)
const destination=r.nextUrl.clone()
if(sharedTimeline)destination.pathname=`/clubs/${hostClub}/${sharedPaths[r.nextUrl.pathname]}`
const response=sharedTimeline?NextResponse.redirect(destination):NextResponse.next({request:{headers}});if(fresh)response.cookies.set('fan-life-tester',fresh,{httpOnly:true,sameSite:'lax',path:'/',maxAge:31536000});response.headers.set('X-Content-Type-Options','nosniff');response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');response.headers.set('Content-Security-Policy',"frame-ancestors 'self' https://web.telegram.org https://*.telegram.org");response.headers.set('Strict-Transport-Security','max-age=31536000');response.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');if(r.nextUrl.pathname.startsWith('/master')||r.nextUrl.pathname.startsWith('/api/master'))response.headers.set('X-Robots-Tag','noindex, nofollow');return response}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)','/life/:path*.html','/life/:path*.htm']}
