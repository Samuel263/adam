import { useEffect, useRef, useState } from 'react'
import type { Tables } from '@/integrations/supabase/types'
import Svg from './Svg'
import { usePrefs } from './prefs'

type Message = Tables<'messages'>

const ic = (p: string, vb = '0 0 24 24') => `<svg width="16" height="16" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
const SM = '-2 -2 28 28' // viewBox ampliado: dibuja el icono un poco más pequeño
const I = {
  copy: ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  speaker: ic('<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  up: ic('<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.3a2 2 0 0 0 2-1.7l1.4-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>', SM),
  down: ic('<path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.7a2 2 0 0 0-2 1.7l-1.4 9a2 2 0 0 0 2 2.3zM17 2h2.7A2.3 2.3 0 0 1 22 4v7a2.3 2.3 0 0 1-2.3 2H17"/>', SM),
  regen: ic('<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>', SM),
}

const VOICE = { es: 'es-ES', en: 'en-US', pt: 'pt-BR', fr: 'fr-FR' }

export default function Answer({ m, last, onRegen }: { m: Message; last: boolean; onRegen: () => void }) {
  const [vote, setVote] = useState(0)
  const [copied, setCopied] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const speakingRef = useRef(false)
  const { t, lang } = usePrefs()

  useEffect(() => () => { if (speakingRef.current) window.speechSynthesis?.cancel() }, [])

  const copy = () => {
    navigator.clipboard?.writeText(m.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const speak = () => {
    const s = window.speechSynthesis
    if (!s) return
    const stop = () => { speakingRef.current = false; setSpeaking(false) }
    if (speakingRef.current) { s.cancel(); stop(); return }
    s.cancel()
    const u = new SpeechSynthesisUtterance(m.content)
    u.lang = VOICE[lang] || 'es-ES'
    u.onend = u.onerror = stop
    speakingRef.current = true; setSpeaking(true)
    s.speak(u)
  }

  return (
    <section className="ans">
      <p className="at">{m.content}</p>
      <div className="acts">
        <button aria-label={t('copy')} onClick={copy}><Svg h={copied ? I.check : I.copy} /></button>
        <button aria-label={t('readAloud')} className={speaking ? 'on' : ''} onClick={speak}><Svg h={I.speaker} /></button>
        <button aria-label={t('like')} aria-pressed={vote === 1} className={'vote' + (vote === 1 ? ' on' : '')} onClick={() => setVote(vote === 1 ? 0 : 1)}><Svg h={I.up} /></button>
        <button aria-label={t('dislike')} aria-pressed={vote === -1} className={'vote' + (vote === -1 ? ' on' : '')} onClick={() => setVote(vote === -1 ? 0 : -1)}><Svg h={I.down} /></button>
        {last && <button aria-label={t('regen')} onClick={onRegen}><Svg h={I.regen} /></button>}
      </div>
    </section>
  )
}
