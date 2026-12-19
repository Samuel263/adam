import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { useMutation } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import { generateModelResponse } from '@/lib/model-providers.functions'
import { supabase } from '@/integrations/supabase/client'
import type { Tables } from '@/integrations/supabase/types'
import Svg from './Svg'
import { IC } from './icons'
import { MENU } from './menuData'
import Answer from './Answer'
import { pick } from './replies'
import ProfileMenu from './ProfileMenu'
import { usePrefs } from './prefs'
import { greet } from './greetings'
import { ChatListSkeleton, ThreadSkeleton, AnswerSkeleton } from './Skeleton'
import ModelSelector from './ModelSelector'
import type { ModelConnection } from './providers'
import { runsInBrowser } from './providers'
import { requestBrowserChat } from './localModelRuntime'

const ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'
const PANEL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M14.5 4v16"/></svg>'

const ITEMS = MENU.filter((item) => item !== 'sep')
type Message = Tables<'messages'>
type ChatSummary = Pick<Tables<'chats'>, 'id' | 'title'>

export default function Home({ user }: { user: User }) {
  const { t, lang } = usePrefs()
  const [open, setOpen] = useState(false)
  const [cur, setCur] = useState(0)
  const [mode, setMode] = useState<'search' | 'computer'>('search')
  const [text, setText] = useState('')
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [chat, setChat] = useState<string | null>(null)
  const [msgs, setMsgs] = useState<Message[]>([])
  const [hist, setHist] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(false)
  const [side, setSide] = useState(() => window.innerWidth > 800)
  const [q, setQ] = useState('')
  const [showQ, setShowQ] = useState(false)
  const [seed, setSeed] = useState(() => Math.random())
  const [loadingChats, setLoadingChats] = useState(true)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [activeModel, setActiveModel] = useState<ModelConnection | null>(null)
  const handleModelChange = useCallback((connection: ModelConnection | null) => setActiveModel(connection), [])
  const generate = useServerFn(generateModelResponse)
  const generateMutation = useMutation({ mutationFn: generate })
  const req = useRef(0)
  const sc = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null), ta = useRef<HTMLTextAreaElement>(null), file = useRef<HTMLInputElement>(null), hl = useRef<HTMLDivElement>(null), els = useRef<(HTMLDivElement | null)[]>([]), seg = useRef<HTMLDivElement>(null)

  const loadChats = async () => {
    const { data } = await supabase.from('chats').select('id,title').order('updated_at', { ascending: false })
    setChats(data || [])
    setLoadingChats(false)
  }
  useEffect(() => { loadChats() }, [])
  useEffect(() => { if (sc.current) sc.current.scrollTop = sc.current.scrollHeight }, [msgs, pending])

  useLayoutEffect(() => {
    const current = els.current[cur]
    if (!open || !current || !hl.current) return
    hl.current.style.transform = `translateY(${current.offsetTop}px)`
  }, [open, cur])

  // Ajusta el alto del menú "+" al espacio libre (abajo en home, arriba en chat) para que no se corte
  const fit = () => {
    const w = wrap.current
    if (!w) return
    const r = w.getBoundingClientRect()
    const room = chatMode ? r.top : window.innerHeight - r.bottom
    w.style.setProperty('--mx', Math.max(130, Math.min(282, room - 7)) + 'px')
  }
  const toggle = () => {
    if (!open) {
      fit()
      setCur(0)
      const highlight = hl.current
      if (highlight) { highlight.style.transition = 'none'; requestAnimationFrame(() => (highlight.style.transition = '')) }
      ta.current?.focus({ preventScroll: true })
    }
    setOpen(!open)
  }
  const choose = (i: number) => { if (i === 0) file.current?.click(); setOpen(false); ta.current?.focus() }

  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => { if (event.target instanceof Node && !wrap.current?.contains(event.target)) setOpen(false) }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); ta.current?.focus() }
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const n = (cur + (event.key === 'ArrowDown' ? 1 : -1) + ITEMS.length) % ITEMS.length
        setCur(n); els.current[n]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      } else if (event.key === 'Enter') { event.preventDefault(); choose(cur) }
      else if (event.key === 'Tab') setOpen(false)
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open, cur])

  async function replyFromModel(messages: Message[]) {
    if (!activeModel) throw new Error('not_connected')
    const history = messages.filter((message) => message.role === 'user' || message.role === 'assistant')
      .map((message) => ({ role: message.role as 'user' | 'assistant', content: message.content }))
    const result = runsInBrowser(activeModel)
      ? await requestBrowserChat(activeModel, history)
      : await generateMutation.mutateAsync({ data: { connectionId: activeModel.id, messages: history } })
    if (result.error || !result.content) throw new Error(result.error ?? 'unavailable')
    return result.content
  }
  function showModelError(error: unknown) {
    const code = error instanceof Error ? error.message : 'unavailable'
    const key = `modelErr_${code}`
    alert(t(key) === key ? t('modelErr_unavailable') : t(key))
  }
  async function send(txt?: unknown) {
    const content = (typeof txt === 'string' ? txt : text).trim()
    if (!content || busy || loadingMsgs) return
    setBusy(true); setText('')
    let id = chat
    if (!id) {
      const { data, error } = await supabase.from('chats').insert({ title: content.slice(0, 60) }).select('id').single()
      if (error) { setBusy(false); setText(content); return alert(error.message) }
      if (!data) { setBusy(false); setText(content); return }
      id = data.id; setChat(id)
    }
    const { data, error } = await supabase.from('messages').insert({ chat_id: id, role: 'user', content }).select().single()
    if (error) { alert(error.message); setBusy(false); return }
    if (!data) { setBusy(false); return }
    setMsgs((m) => [...m, data]); setPending(true); loadChats()
    try {
      const answer = activeModel ? await replyFromModel([...msgs, data]) : await new Promise<string>((resolve) => setTimeout(() => resolve(pick(content, lang)), 1100))
      const { data: a, error: answerError } = await supabase.from('messages').insert({ chat_id: id, role: 'assistant', content: answer }).select().single()
      if (answerError) alert(answerError.message)
      if (a) setMsgs((m) => [...m, a])
    } catch (error) {
      showModelError(error)
    } finally {
      setPending(false); setBusy(false); loadChats()
    }
  }
  async function regen(m: Message) {
    const prev = msgs[msgs.findIndex((x) => x.id === m.id) - 1]
    if (!chat || !prev || busy || pending || loadingMsgs) return
    setBusy(true)
    const history = msgs.slice(0, msgs.findIndex(x => x.id === m.id))
    setPending(true)
    try {
      const answer = activeModel ? await replyFromModel(history) : await new Promise<string>((resolve) => setTimeout(() => resolve(pick(prev.content, lang, m.content)), 1100))
      const { data: updated, error: answerError } = await supabase.from('messages').update({ content: answer }).eq('id', m.id).select().single()
      if (answerError) alert(answerError.message)
      if (updated) setMsgs(ms => ms.map(item => item.id === m.id ? updated : item))
    } catch (error) {
      showModelError(error)
    } finally {
      setPending(false); setBusy(false); loadChats()
    }
  }
  async function openChat(id: string) {
    const n = ++req.current
    setChat(id); setMsgs([]); setLoadingMsgs(true); setHist(false)
    const { data } = await supabase.from('messages').select('*').eq('chat_id', id).order('created_at')
    if (n !== req.current) return // se abrió otro chat (o uno nuevo) mientras cargaba
    setMsgs(data || []); setLoadingMsgs(false)
  }
  const newChat = () => { req.current++; setLoadingMsgs(false); setChat(null); setMsgs([]); setHist(false); setSeed(Math.random()) }
  async function delChat(e: ReactMouseEvent<HTMLElement>, id: string) {
    e.stopPropagation()
    await supabase.from('chats').delete().eq('id', id)
    if (id === chat) newChat()
    loadChats()
  }

  const chatMode = msgs.length > 0 || pending || loadingMsgs
  useEffect(() => { ta.current?.focus({ preventScroll: true }) }, [chatMode])
  // Indicador deslizante del switch Búsqueda/Computer: mide el botón activo (y lo sigue si cambia de ancho).
  useLayoutEffect(() => {
    const s = seg.current
    if (!s) return
    const place = () => {
      const b = s.querySelector<HTMLButtonElement>('button.on')
      if (!b) return
      s.style.setProperty('--tx', b.offsetLeft + 'px')
      s.style.setProperty('--tw', b.offsetWidth + 'px')
    }
    place()
    const ro = new ResizeObserver(place)
    s.querySelectorAll('button').forEach((b) => ro.observe(b))
    // la animación se activa después del primer pintado para que no "viaje" desde 0 al montar
    const id = requestAnimationFrame(() => requestAnimationFrame(() => s.setAttribute('data-ready', '')))
    return () => { ro.disconnect(); cancelAnimationFrame(id) }
  }, [mode, chatMode, lang])
  // Dimensiona el menú "+" desde el inicio (no solo al abrirlo): aunque esté oculto, ocupa espacio y podía crear un scrollbar en el home.
  useLayoutEffect(() => {
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [chatMode, side])
  const lastA = [...msgs].reverse().find((m) => m.role === 'assistant')
  const metadataName = user.user_metadata?.['name']
  const name = typeof metadataName === 'string' && metadataName.trim() ? metadataName : (user.email?.split('@')[0] || 'there')
  const activeItem = ITEMS[cur] ?? ITEMS[0]!
  const shown = chats.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()))

  const composer = (
        <div className={'wrap' + (open ? ' open' : '') + (chatMode ? ' chat up' : '')} ref={wrap}>
          <div className="menu" role="menu" aria-hidden={!open} inert={!open}>
            <div className="list"><div className="inner">
              <div className="hl" ref={hl} />
              {MENU.map((r, k) => {
                if (r === 'sep') return <div key={k} className="sep" />
                const i = ITEMS.indexOf(r)
                return (
                  <div key={r.id} ref={(el) => { els.current[i] = el }} className="item" role="menuitem" style={{ '--i': i } as CSSProperties}
                    onPointerEnter={() => open && setCur(i)} onClick={() => choose(i)}>
                    <Svg h={r.icon} />
                    <span className="lbl" style={r.k === 'p' ? { maxWidth: 150 } : undefined}>{t('m_' + r.id + '_t')}</span>
                    {r.k === 'c' && <Svg h={IC.chev} />}
                    {r.k === 'p' && <span className="pro">{t('inPro')}</span>}
                  </div>
                )
              })}
            </div></div>
            <div className="vdiv" />
            <div className="pane swap" key={cur}>
              <div className="ptitle"><Svg h={activeItem.icon} /><span>{t('m_' + activeItem.id + '_t')}</span></div>
              <p className="pdesc">{t('m_' + activeItem.id + '_d')}</p>
            </div>
          </div>
          <div className="box">
            <textarea ref={ta} value={text} onChange={(e) => setText(e.target.value)} placeholder={chatMode ? t('followup') : t('ask')} aria-label={t('askAria')}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !open) { e.preventDefault(); send() } }} />
            <div className="bar">
              <button className="plus" aria-label={t('add')} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Svg h={IC.plus} /></button>
              <div className="seg" ref={seg}>
                <span className="thumb" aria-hidden="true" />
                <button className={mode === 'search' ? 'on' : ''} onClick={() => setMode('search')}><Svg h={IC.search} /><span>{t('search')}</span></button>
                <button className={mode === 'computer' ? 'on' : ''} onClick={() => setMode('computer')}><Svg h={IC.computer} /><span>{t('computer')}</span></button>
              </div>
              <div className="sp" />
              <ModelSelector onActiveChange={handleModelChange} />
              <button className="mic" aria-label={t('dictate')}><Svg h={IC.mic} /></button>
              <button className={'go' + (chatMode && !text.trim() ? ' off' : '')} aria-label={t('send')} onClick={() => send()}><Svg h={chatMode ? ARROW : IC.wave} /></button>
            </div>
          </div>
        </div>
  )

  return (
    <div className={'app' + (side ? '' : ' collapsed')}>
      <aside className="sidebar" aria-hidden={!side}>
        <div className="sb-head">
          <button aria-label={t('hideSide')} onClick={() => setSide(false)}><Svg h={PANEL} /></button>
          <span className="brand">Adam</span>
        </div>
        <button className="nav" onClick={newChat}><Svg h={IC.plus} />{t('newChat')}</button>
        <button className="nav" aria-label={t('searchChats')} onClick={() => { setShowQ(!showQ); setQ('') }}><Svg h={IC.search} />{t('find')}</button>
        <div className="sb-label">{t('chats')}</div>
        {showQ && <input className="sq" autoFocus placeholder={t('searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />}
        <div className="sb-list">
          {loadingChats ? <ChatListSkeleton /> : shown.length ? shown.map((c) => (
            <div key={c.id} className={'sb-row' + (c.id === chat ? ' active' : '')} onClick={() => openChat(c.id)}>
              <span>{c.title}</span><i title={t('del')} onClick={(e) => delChat(e, c.id)}>×</i>
            </div>
          )) : <div className="empty">{chats.length ? t('noResults') : t('noChats')}</div>}
        </div>
        <ProfileMenu user={user} name={name} />
      </aside>
      {!side && <button className="reopen" aria-label={t('showSide')} onClick={() => setSide(true)}><Svg h={PANEL} /></button>}
      <div className="content">
        {chatMode ? (
          <>
            <div className="scroll" ref={sc}>
              <div className="thread2">
                {loadingMsgs ? <ThreadSkeleton /> : msgs.map((m) => m.role === 'user'
                  ? <div key={m.id} className="ub">{m.content}</div>
                  : <Answer key={m.id} m={m} last={m === lastA && !pending} onRegen={() => regen(m)} />)}
                {pending && <><div className="status shimmer">{t('thinking')}</div><AnswerSkeleton /></>}
              </div>
            </div>
            <div className="fade" />
            <div className="composer">{composer}</div>
          </>
        ) : (
          <>
          <div className="plan">
            <span>{t('planFree')}</span>
            <i aria-hidden="true" />
            <button type="button">{t('planUpgrade')}</button>
          </div>
          <main>
            <div className="hero">
              <Svg h={IC.logo} />
              <h1>{greet(lang, name, seed)}</h1>
            </div>
            {composer}
          </main>
          </>
        )}
        <input type="file" ref={file} multiple hidden />
      </div>
    </div>
  )
}
