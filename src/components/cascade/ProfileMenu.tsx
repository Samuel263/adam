import { useEffect, useRef, useState } from 'react'
import { Presence } from '@radix-ui/react-presence'
import type { ButtonHTMLAttributes, PointerEvent as ReactPointerEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/integrations/supabase/client'
import Svg from './Svg'
import { IC } from './icons'
import { LANGS, usePrefs } from './prefs'
import type { LangSetting } from './prefs'

const ic = (p: string, cls = '') => `<svg ${cls ? `class="${cls}" ` : ''}width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
const I = {
  gear: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  up: ic('<circle cx="12" cy="12" r="9"/><path d="M12 16V8M8.5 11.5L12 8l3.5 3.5"/>'),
  sun: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
  moon: ic('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
  monitor: ic('<rect x="3" y="4" width="18" height="12.5" rx="2.5"/><path d="M8 20.5h8M12 16.5v4"/>'),
  lang: ic('<path d="M4 5h9M8.5 3v2M6 5c.5 3.5 3 6 6 7M12 5c-.7 3.5-3.2 6.2-7 7.5"/><path d="M12.5 20l4.5-10 4.5 10M14 16.5h6"/>'),
  help: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>'),
  dl: ic('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19h16"/>'),
  out: ic('<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"/>'),
  check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'ck'),
}

type RowProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: string
  label: string
  sub?: string
  kbd?: string
  chev?: boolean
}

function Row({ icon, label, sub, kbd, chev, onClick, children, ...rest }: RowProps) {
  return (
    <button className={'pi' + (icon ? '' : ' flat')} role="menuitem" onClick={onClick} {...rest}>
      {icon && <Svg h={icon} />}
      <span className="pt"><span>{label}</span>{sub && <small>{sub}</small>}</span>
      {kbd && <kbd>{kbd}</kbd>}
      {children}
      {chev && <Svg h={IC.chev} />}
    </button>
  )
}

type Submenu = 'theme' | 'lang' | null

export default function ProfileMenu({ user, name }: { user: User; name: string }) {
  const { t, theme, setTheme, resolvedTheme, langSetting, setLang } = usePrefs()
  const [open, setOpen] = useState(false)
  const [sub, setSub] = useState<Submenu>(null)
  const [incog, setIncog] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const close = () => {
    clearTimeout(timer.current)
    setOpen(false)
    setSub(null)
  }

  // Submenús: se abren al pasar el cursor y se cierran con un pequeño retardo, para poder cruzar en diagonal hacia ellos.
  const openSub = (value: Submenu) => { clearTimeout(timer.current); setSub(value) }
  const closeSub = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setSub(null), 200) }
  const hover = (value: Submenu) => (event: ReactPointerEvent<HTMLDivElement>) => { if (event.pointerType === 'mouse') openSub(value) } // en táctil abre con el toque
  const away = (event: ReactPointerEvent<HTMLElement>) => { if (event.pointerType === 'mouse') closeSub() }
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) close() }
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (sub) setSub(null); else close()
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open, sub])

  const initial = ([...name.trim()][0] || '?').toUpperCase()
  const themeLabel = theme === 'system' ? `${t('system')} (${t(resolvedTheme)})` : t(theme)
  const langLabel = langSetting === 'auto' ? t('default') : LANGS[langSetting]
  // las filas normales cierran el submenú abierto (con el mismo retardo)
  const plain = { onPointerEnter: away }

  return (
    <div className="sb-foot" ref={root}>
      <Presence present={open}>
        <div className="pm" role="menu" data-state={open ? 'open' : 'closed'}>
          <div className="pv" key="main">
            <button className="ph" role="menuitem" onClick={close} {...plain}>
              <span className="av">{initial}</span>
              <span className="pt"><span>{name}</span><small>{user.email}</small></span>
              <Svg h={IC.chev} />
            </button>
            <div className="ps" />
            <Row icon={I.gear} label={t('allSettings')} kbd="Shift+Ctrl+," onClick={close} {...plain} />
            <Row icon={I.up} label={t('upgradePlan')} onClick={close} {...plain} />
            <div className="ps" />
            <Row icon={IC.incog} label={t('incognito')} kbd="Ctrl+;" onClick={() => setIncog(!incog)} {...plain}>
              <i className={'tg' + (incog ? ' on' : '')} />
            </Row>

            <div className="pw" onPointerEnter={hover('theme')} onPointerLeave={away}>
              <Row icon={I.sun} label={t('appearance')} sub={themeLabel} chev aria-haspopup="menu" aria-expanded={sub === 'theme'}
                onClick={() => openSub('theme')} />
              <Presence present={sub === 'theme'}>
                <div className="psub" role="menu" data-state={sub === 'theme' ? 'open' : 'closed'}>
                  {([['system', I.monitor], ['light', I.sun], ['dark', I.moon]] as const).map(([v, icon]) => (
                    <Row key={v} icon={icon} label={t(v)} onClick={() => setTheme(v)}>
                      {theme === v && <Svg h={I.check} />}
                    </Row>
                  ))}
                </div>
              </Presence>
            </div>

            <div className="pw" onPointerEnter={hover('lang')} onPointerLeave={away}>
              <Row icon={I.lang} label={t('language')} sub={langLabel} chev aria-haspopup="menu" aria-expanded={sub === 'lang'}
                onClick={() => openSub('lang')} />
              <Presence present={sub === 'lang'}>
                <div className="psub up" role="menu" data-state={sub === 'lang' ? 'open' : 'closed'}>
                  {(['auto', ...Object.keys(LANGS)] as LangSetting[]).map((v) => (
                    <Row key={v} label={v === 'auto' ? t('default') : LANGS[v]} onClick={() => setLang(v)}>
                      {langSetting === v && <Svg h={I.check} />}
                    </Row>
                  ))}
                </div>
              </Presence>
            </div>

            <div className="ps" />
            <Row icon={I.help} label={t('help')} chev onClick={close} {...plain} />
            <Row icon={I.dl} label={t('installApps')} onClick={close} {...plain} />
            <div className="ps" />
            <Row icon={I.out} label={t('logout')} onClick={() => supabase.auth.signOut()} {...plain} />
          </div>
        </div>
      </Presence>
      <button className="who" aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <span className="av">{initial}</span>
        <span className="un">{name}</span>
      </button>
      <button className="pill">{t('upgradeBtn')}</button>
    </div>
  )
}
