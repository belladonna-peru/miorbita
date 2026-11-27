import { APPS } from '../data/content'
import { SOON } from '../data/catalog'
import { go, ROUTE_OF_APP } from '../lib/router'

export function Footer() {
  return (
    <footer className="bg-space text-white/60">
      <div className="mx-auto grid w-[min(1180px,calc(100%-40px))] gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <span className="flex items-center gap-2.5 text-white">
            <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden><circle cx="17" cy="17" r="8" fill="#6366F1" /><ellipse cx="17" cy="17" rx="15" ry="6" fill="none" stroke="#FBBF24" strokeWidth="1.8" transform="rotate(-20 17 17)" /></svg>
            <b className="font-display text-xl">MiÓrbita</b>
          </span>
          <p className="max-w-xs text-sm">Muchas apps que te ayudan, en una sola cuenta. Si una se cae, las demás siguen.</p>
        </div>
        <nav aria-label="Apps" className="flex flex-col gap-2 text-sm">
          <b className="mb-1 text-white">Disponibles</b>
          {APPS.map((a) => <button key={a.id} onClick={() => go(ROUTE_OF_APP[a.id])} className="self-start hover:text-white">{a.name}</button>)}
        </nav>
        <div className="flex flex-col gap-2 text-sm">
          <b className="mb-1 text-white">En camino</b>
          {SOON.slice(0, 6).map((a) => <span key={a.id}>Orbi {a.name}</span>)}
        </div>
        <nav aria-label="Más" className="flex flex-col gap-2 text-sm">
          <b className="mb-1 text-white">MiÓrbita</b>
          <button onClick={() => go('inicio')} className="self-start hover:text-white">Inicio</button>
          <button onClick={() => go('planes')} className="self-start hover:text-white">Planes y precios</button>
        </nav>
      </div>
      <div className="mx-auto flex w-[min(1180px,calc(100%-40px))] flex-wrap justify-between gap-3 border-t border-white/10 py-6 text-xs">
        <span>© 2026 MiÓrbita · Lima, Perú</span><span>Precios en soles con IGV</span>
      </div>
    </footer>
  )
}
