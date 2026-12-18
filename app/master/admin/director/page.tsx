import {redirect} from 'next/navigation'
import {requireAdmin} from '@/lib/master/admin'
export const dynamic='force-dynamic'
/** The mission jump lives in the admin's LIFE desk (rule life-admin-desk); old links land there. */
export default function Director({searchParams:q}:{searchParams:{club?:string;q?:string;kind?:string}}){
  requireAdmin('/master/admin/director')
  const p=new URLSearchParams({section:'life',view:'director'});for(const k of ['club','q','kind'] as const){const v=q[k];if(v)p.set(k,v)}
  redirect('/master/admin?'+p.toString())
}
