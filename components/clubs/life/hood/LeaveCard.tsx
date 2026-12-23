'use client'
/**
 * LIFE · the hood — leaving the game for the real shop (GOLD bible U24). The life is checkpointed first; the button is
 * live only when that save really happened. Stay is always one tap. (`lib/life/hood/realShop.ts`)
 */
import {CardBtn, LgCard} from './card/Card'
import c from './card/card.module.css'
import {leaveReady, type Leave} from '@/lib/life/hood/realShop'

export function LeaveCard({w, leave, onStay}: {w: (k: string) => string; leave: Leave; onStay: () => void}) {
  const ready = leaveReady(leave), arch = leave.kind === 'archive'
  const title = w(arch ? 'hood.shop.leave.archive' : 'hood.shop.leave.title'), go = w(arch ? 'hood.shop.leave.web' : 'hood.shop.leave.secure')
  return (
    <LgCard kind="dialog" className="z-[60]" label={title} kicker={w('hood.brand')} title={title} onClose={onStay} closeLabel={w('hood.shop.leave.stay')} life="hood-leave"
      actions={<>
        <CardBtn quiet onClick={onStay} life="hood-leave-stay">{w('hood.shop.leave.stay')}</CardBtn>
        {ready
          ? <a className={c.btn + ' min-h-tap'} data-primary="true" href={leave.href} {...(arch ? {} : {target: '_blank', onClick: () => window.setTimeout(onStay, 0)})} rel="noopener noreferrer" data-life="hood-leave-go"><span>{go}</span></a>
          : <CardBtn disabled life="hood-leave-go">{go}</CardBtn>}
      </>}>
      <p>{leave.saved === false ? w('hood.shop.leave.unsaved') : w(arch ? 'hood.shop.leave.archive.sub' : 'hood.shop.leave.sub')}</p>
    </LgCard>
  )
}
