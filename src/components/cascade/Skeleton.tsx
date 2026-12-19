import type { CSSProperties } from 'react'
import { usePrefs } from './prefs'

// Bloque base: un rectángulo gris con un brillo que lo recorre (ver `.sk` en styles.css).
const S = ({ w, h = 12, r, style }: { w: string | number; h?: string | number; r?: string | number; style?: CSSProperties }) => (
  <span className="sk" style={{ width: w, height: h, borderRadius: r, ...style }} />
)

const ROWS = [78, 62, 88, 54, 72, 66]

// Lista de chats del sidebar (mismo círculo + título que `.sb-row`).
export function ChatListSkeleton() {
  return (
    <div aria-hidden="true">
      {ROWS.map((w, i) => (
        <div className="sk-row" key={i}>
          <S w={6} h={6} r="50%" style={{ margin: '0 14px 0 2px' }} />
          <S w={`${w}%`} h={12} />
        </div>
      ))}
    </div>
  )
}

// Respuesta del asistente: tres líneas de texto y, opcionalmente, la fila de acciones.
export function AnswerSkeleton({ acts = false }) {
  return (
    <div className="sk-ans" aria-hidden="true">
      <S w="100%" h={14} />
      <S w="94%" h={14} />
      <S w="62%" h={14} />
      {acts && (
        <div className="sk-acts">
          {[0, 1, 2, 3].map((i) => <S key={i} w={24} h={24} r={8} />)}
        </div>
      )}
    </div>
  )
}

// Conversación completa mientras se abre un chat guardado.
export function ThreadSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1].map((i) => (
        <div key={i}>
          <div className="sk-ub"><S w="min(320px, 60%)" h={46} r={16} /></div>
          <AnswerSkeleton acts />
        </div>
      ))}
    </div>
  )
}

// Página completa mientras se comprueba la sesión: sidebar + home.
export function AppSkeleton() {
  const { t } = usePrefs()
  return (
    <div className="app skel" role="status" aria-busy="true" aria-label={t('loading')}>
      <aside className="sidebar" aria-hidden="true">
        <div className="sb-head"><S w={28} h={28} r={8} /><S w={86} h={16} /></div>
        {[84, 60].map((w, i) => (
          <div className="nav" key={i}><S w={16} h={16} r={5} /><S w={w} h={12} /></div>
        ))}
        <div className="sb-label"><S w={42} h={11} /></div>
        <div className="sb-list"><ChatListSkeleton /></div>
        <div className="sb-foot"><S w={30} h={30} r="50%" /><S w={100} h={12} /><span style={{ flex: 1 }} /><S w={66} h={28} r={14} /></div>
      </aside>
      <div className="content" aria-hidden="true">
        <main>
          <div className="hero">
            <S w={48} h={48} r="50%" />
            <S w="min(260px, 55vw)" h={28} r={10} />
          </div>
          <div className="wrap">
            <div className="box">
              <S w="46%" h={14} style={{ position: 'absolute', left: 20, top: 22 }} />
              <div className="bar">
                <S w={34} h={34} r="50%" />
                <S w={150} h={34} r={17} style={{ marginLeft: 8 }} />
                <span style={{ flex: 1 }} />
                <S w={34} h={34} r="50%" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
