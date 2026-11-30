import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Avisos, Icono, Orbi, enAndroid, enEscritorio, periodoActual, type NombreIcono } from '@miorbita/ui'
import * as D from './db/datos'
import { abrirBase } from './db/client'
import { URL_MIORBITA, ir, useDatos, useRuta, type Ruta } from './lib/app'
import { ProveedorAnotar, useAnotar } from './components/anotar'
import { Bienvenida, Bloqueo } from './screens/entrada'
import { Inicio } from './screens/inicio'
import { Movimientos } from './screens/movimientos'
import { Cuentas } from './screens/cuentas'
import { Prestamos } from './screens/prestamos'
import { Fijos, Metas, Presupuesto } from './screens/planes'
import { Reportes } from './screens/reportes'
import { Mas } from './screens/mas'

const MENU: { ruta: Ruta; texto: string; icono: NombreIcono }[] = [
  { ruta: 'inicio', texto: 'Inicio', icono: 'inicio' },
  { ruta: 'movimientos', texto: 'Movimientos', icono: 'cobros' },
  { ruta: 'cuentas', texto: 'Cuentas y tarjetas', icono: 'tarjeta' },
  { ruta: 'prestamos', texto: 'Préstamos', icono: 'prestamo' },
  { ruta: 'metas', texto: 'Metas de ahorro', icono: 'meta' },
  { ruta: 'presupuesto', texto: 'Presupuesto', icono: 'categorias' },
  { ruta: 'fijos', texto: 'Pagos fijos', icono: 'repetir' },
  { ruta: 'reportes', texto: '¿Cómo te fue?', icono: 'reportes' },
]
const MOVIL: { ruta: Ruta; texto: string; icono: NombreIcono }[] = [
  { ruta: 'inicio', texto: 'Inicio', icono: 'inicio' },
  { ruta: 'movimientos', texto: 'Movimientos', icono: 'cobros' },
  { ruta: 'cuentas', texto: 'Cuentas', icono: 'tarjeta' },
  { ruta: 'mas', texto: 'Más', icono: 'mas' },
]
const EN_MAS: Ruta[] = ['mas', 'prestamos', 'metas', 'presupuesto', 'fijos', 'reportes']

export default function App() {
  const [lista, setLista] = useState<'cargando' | 'ok' | Error>('cargando')
  useEffect(() => { abrirBase().then(() => setLista('ok')).catch((e) => { console.error(e); setLista(e) }) }, [])
  if (lista === 'cargando') return <Pantalla><Orbi size={90} animo="guino" /><p className="text-muted">Abriendo tus datos…</p></Pantalla>
  if (lista instanceof Error) return (
    <Pantalla>
      <Orbi size={90} animo="preocupado" />
      <h1 className="font-display text-2xl font-bold">No pudimos abrir tus datos</h1>
      <p className="max-w-md text-center text-muted">Cierra la app y vuelve a abrirla. Si sigue igual, revisa que el equipo tenga espacio libre. Detalle: {lista.message}</p>
    </Pantalla>
  )
  return <Avisos><Puerta /></Avisos>
}

function Pantalla({ children }: { children: React.ReactNode }) {
  return <div className="calido flex min-h-dvh flex-col items-center justify-center gap-4 p-6">{children}</div>
}

function Puerta() {
  const { datos: perfil, cargando } = useDatos(() => D.obtenerPerfil(), [])
  const [abierta, setAbierta] = useState(false)
  if (cargando && perfil === undefined) return null
  if (!perfil) return <Bienvenida />
  if (perfil.pinHash && !abierta) return <Bloqueo nombre={perfil.nombre} abrir={() => setAbierta(true)} />
  return <ProveedorAnotar><Marco /></ProveedorAnotar>
}

function Marco() {
  const ruta = useRuta()
  const anotar = useAnotar()
  const [periodo, setPeriodo] = useState(periodoActual())
  const { datos: avisos } = useDatos(() => D.avisos(), [])
  const nAvisos = (avisos ?? []).filter((a) => a.nivel === 'urgente').length

  // Atajo en la PC: tecla N para anotar.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !document.querySelector('[role=dialog]')) { e.preventDefault(); anotar() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [anotar])

  const pantalla = {
    inicio: <Inicio periodo={periodo} setPeriodo={setPeriodo} />,
    movimientos: <Movimientos periodo={periodo} setPeriodo={setPeriodo} />,
    cuentas: <Cuentas />,
    prestamos: <Prestamos />,
    metas: <Metas />,
    presupuesto: <Presupuesto periodo={periodo} setPeriodo={setPeriodo} />,
    fijos: <Fijos periodo={periodo} setPeriodo={setPeriodo} />,
    reportes: <Reportes periodo={periodo} setPeriodo={setPeriodo} />,
    mas: <Mas />,
  }[ruta]

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_1fr]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Saltar al contenido</a>

      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto border-r border-line bg-white/60 p-4 backdrop-blur lg:flex">
        <div className="mb-4 flex items-center gap-3 px-2 pt-2">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-app text-white"><Icono n="billetera" size={22} /></span>
          <div><b className="block font-display text-lg leading-none">Orbi Finanzas</b><span className="text-xs text-muted">de MiÓrbita</span></div>
        </div>
        <button onClick={() => anotar()} className="mb-3 flex h-12 items-center justify-center gap-2 rounded-2xl bg-app font-bold text-white shadow-[0_10px_24px_rgba(16,185,129,.35)] hover:bg-app-deep" aria-keyshortcuts="N">
          <Icono n="mas2" size={20} />Anotar<kbd className="ml-1 rounded-md bg-white/20 px-1.5 text-[11px] font-bold">N</kbd>
        </button>
        {MENU.map((m) => (
          <button key={m.ruta} onClick={() => ir(m.ruta)} aria-current={ruta === m.ruta ? 'page' : undefined}
            className={`flex h-11 shrink-0 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors ${ruta === m.ruta ? 'bg-app-tint text-app-ink' : 'text-muted hover:bg-black/5 hover:text-ink'}`}>
            <Icono n={m.icono} /><span className="flex-1 text-left">{m.texto}</span>
            {m.ruta === 'inicio' && !!nAvisos && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-bad px-1.5 text-xs font-bold text-white" aria-label={`${nAvisos} avisos urgentes`}>{nAvisos}</span>}
          </button>
        ))}
        <button onClick={() => ir('mas')} aria-current={ruta === 'mas' ? 'page' : undefined}
          className={`flex h-11 shrink-0 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors ${ruta === 'mas' ? 'bg-app-tint text-app-ink' : 'text-muted hover:bg-black/5 hover:text-ink'}`}>
          <Icono n="candado" />Ajustes y respaldo
        </button>
        <div className="mt-auto flex flex-col gap-2 pt-4">
          {!enEscritorio() && !enAndroid() && (
            <a href={URL_MIORBITA} className="flex h-11 items-center gap-3 rounded-2xl px-3 text-sm font-semibold text-muted hover:bg-black/5"><Icono n="orbita" size={20} />Volver a MiÓrbita</a>
          )}
          <div className="flex items-center gap-2 rounded-2xl bg-ok-tint px-3 py-2.5 text-[13px] font-semibold text-ok"><span className="h-2 w-2 rounded-full bg-ok" />Funciona sin internet</div>
        </div>
      </aside>

      <main id="contenido" className="pb-barra mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-10 lg:pt-10">
        <AnimatePresence mode="wait">
          <motion.div key={ruta} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
            {pantalla}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="barra-inferior fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur lg:hidden" aria-label="Secciones">
        <ul className="mx-auto flex max-w-lg items-stretch">
          {MOVIL.map((m, i) => {
            const activo = ruta === m.ruta || (m.ruta === 'mas' && EN_MAS.includes(ruta))
            const boton = (
              <li key={m.ruta} className="flex-1">
                <button onClick={() => ir(m.ruta)} aria-current={activo ? 'page' : undefined}
                  className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold ${activo ? 'text-app-ink' : 'text-muted'}`}>
                  <span className={`relative grid h-8 w-14 place-items-center rounded-full transition-colors ${activo ? 'bg-app-tint' : ''}`}><Icono n={m.icono} size={22} />
                    {m.ruta === 'inicio' && !!nAvisos && <span className="absolute right-2 top-0 h-2.5 w-2.5 rounded-full bg-bad ring-2 ring-white" aria-label={`${nAvisos} avisos`} />}</span>
                  {m.texto}
                </button>
              </li>
            )
            if (i !== 2) return boton
            return [
              <li key="anotar" className="flex flex-1 justify-center">
                <button onClick={() => anotar()} aria-label="Anotar gasto o ingreso"
                  className="-mt-5 grid h-16 w-16 place-items-center rounded-full bg-app text-white shadow-[0_10px_24px_rgba(16,185,129,.45)] ring-4 ring-paper active:scale-95">
                  <Icono n="mas2" size={30} />
                </button>
              </li>,
              boton,
            ]
          })}
        </ul>
      </nav>
    </div>
  )
}
