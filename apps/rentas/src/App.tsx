import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Avisos } from './components/ui'
import { Icono, type NombreIcono } from './components/iconos'
import { Orbi } from './components/Orbi'
import { Bienvenida, Bloqueo } from './screens/entrada'
import { Resumen } from './screens/resumen'
import { Cobros, Espacios, Gastos, Inquilinos } from './screens/listas'
import { Mas } from './screens/mas'
import { Avisos as PantallaAvisos, Lecturas, Mantenimiento, Reportes } from './screens/gestion'
import * as D from './db/datos'
import { abrirBase } from './db/client'
import { useDatos } from './lib/usar'
import { ir, useRuta, type Ruta } from './lib/ruta'
import { periodoActual } from './lib/formato'
import { URL_MIORBITA, enAndroid, enEscritorio } from './lib/plataforma'

const MENU: { ruta: Ruta; texto: string; icono: NombreIcono; movil?: boolean }[] = [
  { ruta: 'resumen', texto: 'Inicio', icono: 'inicio', movil: true },
  { ruta: 'avisos', texto: 'Avisos', icono: 'campana' },
  { ruta: 'cobros', texto: 'Cobros', icono: 'cobros', movil: true },
  { ruta: 'espacios', texto: 'Espacios', icono: 'espacios', movil: true },
  { ruta: 'inquilinos', texto: 'Inquilinos', icono: 'inquilinos', movil: true },
  { ruta: 'lecturas', texto: 'Lecturas de medidor', icono: 'medidor' },
  { ruta: 'mantenimiento', texto: 'Mantenimiento', icono: 'herramienta' },
  { ruta: 'gastos', texto: 'Gastos', icono: 'gastos' },
  { ruta: 'reportes', texto: 'Reportes', icono: 'reportes' },
  { ruta: 'mas', texto: 'Más', icono: 'mas', movil: true },
]
const EN_MAS: Ruta[] = ['mas', 'avisos', 'lecturas', 'mantenimiento', 'gastos', 'reportes']

export default function App() {
  const [lista, setLista] = useState<'cargando' | 'ok' | Error>('cargando')
  useEffect(() => {
    abrirBase().then(() => D.alDia()).then(() => setLista('ok')).catch((e) => { console.error(e); setLista(e) })
  }, [])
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

/** Bienvenida la primera vez, PIN si lo tiene, y luego la app. */
function Puerta() {
  const { datos: perfil, cargando } = useDatos(() => D.obtenerPerfil(), [])
  const [abierta, setAbierta] = useState(false)
  if (cargando) return null
  if (!perfil) return <Bienvenida />
  if (perfil.pinHash && !abierta) return <Bloqueo nombre={perfil.nombre} abrir={() => setAbierta(true)} />
  return <Marco />
}

function Marco() {
  const ruta = useRuta()
  const [periodo, setPeriodo] = useState(periodoActual())
  const { datos: lista } = useDatos(() => D.avisos(), [])
  const nAvisos = (lista ?? []).filter((a) => a.nivel !== 'info').length
  // Si la app queda abierta de un día para otro (o de un mes a otro), crea las rentas nuevas.
  useEffect(() => {
    const t = setInterval(() => { D.alDia() }, 60 * 60 * 1000)
    const vis = () => document.visibilityState === 'visible' && D.alDia()
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [])

  const pantalla = {
    resumen: <Resumen periodo={periodo} setPeriodo={setPeriodo} />,
    cobros: <Cobros periodo={periodo} setPeriodo={setPeriodo} />,
    espacios: <Espacios />,
    inquilinos: <Inquilinos />,
    gastos: <Gastos periodo={periodo} setPeriodo={setPeriodo} />,
    mas: <Mas />,
    avisos: <PantallaAvisos />,
    lecturas: <Lecturas periodo={periodo} setPeriodo={setPeriodo} />,
    mantenimiento: <Mantenimiento />,
    reportes: <Reportes />,
  }[ruta]

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Saltar al contenido</a>

      {/* Barra lateral (PC) */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line bg-white/60 p-4 backdrop-blur lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2 pt-2">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-ren text-white"><Icono n="espacios" size={22} /></span>
          <div><b className="block font-display text-lg leading-none">Orbi Rentas</b><span className="text-xs text-muted">de MiÓrbita</span></div>
        </div>
        {MENU.filter((m) => m.ruta !== 'mas').map((m) => (
          <button key={m.ruta} onClick={() => ir(m.ruta)} aria-current={ruta === m.ruta ? 'page' : undefined}
            className={`flex h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors ${ruta === m.ruta ? 'bg-ren-tint text-ren-ink' : 'text-muted hover:bg-black/5 hover:text-ink'}`}>
            <Icono n={m.icono} /><span className="flex-1 text-left">{m.texto}</span>
            {m.ruta === 'avisos' && !!nAvisos && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-bad px-1.5 text-xs font-bold text-white">{nAvisos}</span>}
          </button>
        ))}
        <button onClick={() => ir('mas')} aria-current={ruta === 'mas' ? 'page' : undefined}
          className={`flex h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors ${ruta === 'mas' ? 'bg-ren-tint text-ren-ink' : 'text-muted hover:bg-black/5 hover:text-ink'}`}>
          <Icono n="candado" />Ajustes y respaldo
        </button>
        <div className="mt-auto flex flex-col gap-2">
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

      {/* Barra inferior (celular) */}
      <nav className="barra-inferior fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur lg:hidden" aria-label="Secciones">
        <ul className="mx-auto flex max-w-lg">
          {MENU.filter((m) => m.movil).map((m) => {
            const activo = ruta === m.ruta || (m.ruta === 'mas' && EN_MAS.includes(ruta))
            return (
              <li key={m.ruta} className="flex-1">
                <button onClick={() => ir(m.ruta)} aria-current={activo ? 'page' : undefined}
                  className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold ${activo ? 'text-ren-ink' : 'text-muted'}`}>
                  <span className={`relative grid h-8 w-14 place-items-center rounded-full transition-colors ${activo ? 'bg-ren-tint' : ''}`}><Icono n={m.icono} size={22} />
                    {m.ruta === 'mas' && !!nAvisos && <span className="absolute right-2 top-0 h-2.5 w-2.5 rounded-full bg-bad ring-2 ring-white" aria-label={`${nAvisos} avisos`} />}</span>
                  {m.texto}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
