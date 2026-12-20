import {redirect} from 'next/navigation'
import {adminSession} from '@/lib/master/admin'
import {LIFE_SOON_PATH} from '@/lib/life/lock/paths'
export const dynamic = 'force-dynamic'
export default function Page() {
  redirect(adminSession() ? '/life' : LIFE_SOON_PATH)
}
