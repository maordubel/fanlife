'use client'
/**
 * LIFE · the one head of every screen that is his: the bag, the wardrobe, the album, the notebook (and the way to the map).
 * The title on a strip torn off a terrace poster (the owner's own boards in the Drive library: black, cream paper, one
 * colour), the way out always in the same corner, and one row that goes from any of them to any other.
 */
import {Icon, type IconName} from './Icons'
import css from './head.module.css'

export type KitTab = 'map' | 'bag' | 'cupboard' | 'album' | 'notebook'
export const KIT_TABS: readonly {id: KitTab; key: string; icon: IconName}[] = [
  {id: 'map', key: 'hood.tab.map', icon: 'map'}, {id: 'bag', key: 'hood.tab.bag', icon: 'bag'}, {id: 'cupboard', key: 'hood.cup.tab', icon: 'shirt'},
  {id: 'album', key: 'hood.tab.album', icon: 'album'}, {id: 'notebook', key: 'hood.tab.note', icon: 'note'},
]

/** a screen's name, on its strip */
export const Strip = ({children}: {children: React.ReactNode}) => <h1 className={css.strip}><span>{children}</span></h1>

export function ScreenHead({w, title, kicker, at, onTab, onClose, back = false, without = [], children}: {/** one step back, to the screen it was opened from, not out to the street */ back?: boolean; w: (k: string) => string; title: string; kicker?: string; at?: KitTab; onTab?: (to: KitTab) => void; onClose: () => void; /** a tab this life has nothing behind */ without?: readonly KitTab[]; /** beside the title: what the screen counts */ children?: React.ReactNode}) {
  return (
    <header className={css.head}>
      <div className={css.row}>
        <div className={css.name}>{kicker && <p>{kicker}</p>}<Strip>{title}</Strip></div>
        <button type="button" className={css.out + ' min-h-tap'} data-back={back || undefined} aria-label={w(back ? 'hood.back' : 'hood.close')} onClick={onClose}><Icon n={back ? 'back' : 'close'} /></button>
      </div>
      {onTab && <nav className={css.tabs} aria-label={w('hood.tab.all')}>
        {KIT_TABS.filter(t => !without.includes(t.id)).map(t => <button key={t.id} type="button" className="min-h-tap" aria-current={t.id === at || undefined} data-life={`hood-tab-${t.id}`} onClick={() => { if (t.id !== at) onTab(t.id) }}><Icon n={t.icon} /><span>{w(t.key)}</span></button>)}
      </nav>}
      {children && <div className={css.count}>{children}</div>}
    </header>
  )
}
