import {Shell} from '@/components/master/Shell'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import {adminSession} from '@/lib/master/admin'
import {LIFE_SOON_PATH} from '@/lib/life/lock/paths'
export const dynamic = 'force-dynamic'
export default function Page() {
  if (!adminSession()) redirect(LIFE_SOON_PATH)
  // The middleware normally redirects straight to /life. Keep a single admin door for direct rendering.
  return <Shell><main id="main" className="section"><h1>LIFE</h1><Link className="gate" href="/life">Open LIFE</Link></main></Shell>
}
