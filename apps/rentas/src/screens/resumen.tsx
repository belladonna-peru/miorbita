import { useState } from 'react'
import { motion } from 'motion/react'
import { Orbi } from '../components/Orbi'
import { Avatar, Boton, Chip, SelectorMes, Vacio } from '../components/ui'
import { HojaCobro, HojaDeudor } from '../components/cobro'
import { HojaInquilino, HojaNuevoContrato } from '../components/contrato'
import { HojaRecordarTodos, TarjetaAviso } from '../components/extra'
import { Icono } from '../components/iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { ir } from '../lib/ruta'
import { CONCEPTOS, diasEntre, fechaCorta, hoy, nombreMes, soles, solesCorto } from '../lib/formato'
import type { NombreIcono } from '../components/iconos'
import { enlaceWhatsApp, mensajeRecordatorio } from '../lib/whatsapp'
import { abrirAfuera } from '../lib/plataforma'

function saludo() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function Resumen({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const { datos: n } = useDatos(() => D.contar(), [])
  const { datos: r } = useDatos(() => D.resumen(periodo), [periodo])
  const { datos: deben } = useDatos(() => D.deudores(periodo), [periodo])
  const { datos: hist } = useDatos(() => D.historial(periodo), [periodo])
  const [deudor, setDeudor] = useState<NonNullable<typeof deben>[number] | null>(null)
  const [cobro, setCobro] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [todos, setTodos] = useState(false)
  const [inq, setInq] = useState<string | null>(null)
  const { datos: avisosL } = useDatos(() => D.avisos(), [])
  const { datos: semana } = useDatos(() => D.agenda(14), [])
  const importantes = (avisosL ?? []).filter((a) => a.nivel !== 'info')

  const firma = perfil?.firma || perfil?.nombre || 'tu arrendador'
  const avance = r && r.esperado ? Math.min(1, r.cobrado_periodo / r.esperado) : 0
  const todoCobrado = r && r.esperado > 0 && r.pendiente_periodo === 0

  if (n && n.unidades === 0) return <PrimerosPasos nombre={perfil?.nombre ?? ''} />

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Orbi size={58} animo={todoCobrado ? 'celebra' : r && r.vencido > 0 ? 'preocupado' : 'feliz'} />
          <div>
            <p className="text-[15px] text-muted">{saludo()}, {perfil?.nombre.split(' ')[0]}</p>
            <h1 className="font-display text-[clamp(26px,3.6vw,38px)] font-bold leading-tight tracking-[-.03em]">
              {todoCobrado ? '¡Todo cobrado este mes!' : r && r.vencido > 0 ? `Te deben ${solesCorto(r.vencido)}` : 'Tus alquileres'}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => ir('avisos')} className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white ring-1 ring-line hover:ring-ren" aria-label={`Avisos: ${avisosL?.length ?? 0}`}>
            <Icono n="campana" size={22} />
            {!!avisosL?.length && <span className={`absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold text-white ${importantes.length ? 'bg-bad' : 'bg-ren'}`}>{avisosL.length}</span>}
          </button>
          <SelectorMes periodo={periodo} cambiar={setPeriodo} />
        </div>
      </header>

      <nav aria-label="Acciones rápidas" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {([
          ['whatsapp', 'Recordar a todos', () => setTodos(true)],
          ['inquilinos', 'Nuevo inquilino', () => setNuevo(true)],
          ['medidor', 'Tomar lecturas', () => ir('lecturas')],
          ['herramienta', 'Anotar arreglo', () => ir('mantenimiento')],
          ['reportes', 'Reportes', () => ir('reportes')],
        ] as [NombreIcono, string, () => void][]).map(([i, t, f]) => (
          <button key={t} onClick={f} className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold ring-1 ring-line hover:ring-ren">
            <Icono n={i} size={18} className="text-ren" />{t}
          </button>
        ))}
      </nav>

      {importantes.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold">Necesita tu atención</h2>
            {(avisosL?.length ?? 0) > 3 && <Boton tam="sm" variante="fantasma" onClick={() => ir('avisos')}>Ver los {avisosL!.length}</Boton>}
          </div>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {importantes.slice(0, 3).map((a) => <li key={a.id}><TarjetaAviso a={a} accion={a.inquilinoId ? { texto: 'Ver ficha', onClick: () => setInq(a.inquilinoId!) } : { texto: 'Ver', onClick: () => ir('avisos') }} /></li>)}
          </ul>
        </section>
      )}

      {r && (
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-[1.3fr_1fr]">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="hero-ren relative overflow-hidden rounded-[30px] p-6 text-white shadow-[0_24px_60px_rgba(234,88,12,.28)]">
            <p className="text-[15px] font-semibold text-white/85">Cobrado de {nombreMes(periodo)}</p>
            <p className="num mt-1 font-display text-[clamp(36px,6vw,54px)] font-bold leading-none tracking-tight">{soles(r.cobrado_periodo)}</p>
            <p className="num mt-1 text-[15px] text-white/85">de {soles(r.esperado)} esperados</p>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuenow={Math.round(avance * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de cobro del mes">
              <motion.div className="h-full rounded-full bg-white" initial={{ width: 0 }} animate={{ width: `${avance * 100}%` }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
            </div>
            <p className="mt-3 text-[15px] font-semibold">{r.pendiente_periodo > 0 ? `Falta cobrar ${soles(r.pendiente_periodo)}` : r.esperado ? 'Nadie te debe este mes ✓' : 'Aún no hay cobros este mes'}</p>
          </motion.div>
          <div className="grid grid-cols-2 gap-3">
            <Dato titulo="Vencido" valor={soles(r.vencido)} tono={r.vencido > 0 ? 'bad' : 'ok'} nota={r.vencido > 0 ? 'Pagos atrasados' : 'Nadie atrasado'} />
            <Dato titulo="Ocupación" valor={`${r.ocupadas} de ${r.total}`} nota={r.total - r.ocupadas > 0 ? `${r.total - r.ocupadas} libre${r.total - r.ocupadas > 1 ? 's' : ''}` : 'Todo alquilado'} />
            <Dato titulo={`Gastos de ${nombreMes(periodo)}`} valor={soles(r.gastos_mes)} />
            <Dato titulo="Te queda" valor={soles(r.cobrado_mes - r.gastos_mes)} tono={r.cobrado_mes - r.gastos_mes >= 0 ? 'ok' : 'bad'} nota="Cobrado − gastos" />
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">Por cobrar</h2>
          <Boton tam="sm" variante="fantasma" onClick={() => ir('cobros')}>Ver todos los cobros</Boton>
        </div>
        {deben && deben.length === 0 ? (
          <div className="flex items-center gap-4 rounded-3xl bg-ok-tint p-5 text-ok">
            <Icono n="check" size={28} />
            <p className="text-[16px] font-semibold">Nadie te debe hasta {nombreMes(periodo)}. ¡Así da gusto!</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {deben?.map((d, i) => {
              const atraso = diasEntre(d.masAntiguo, hoy())
              return (
                <motion.li key={d.inquilinoId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                  className="flex flex-col gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
                  <button className="flex items-center gap-3 text-left" onClick={() => setDeudor(d)}>
                    <Avatar nombre={d.inquilino} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[16px]">{d.inquilino}</b>
                      <span className="block truncate text-sm text-muted">{[...d.espacios].join(' · ')}</span>
                    </span>
                    <span className="text-right">
                      <b className="num block text-lg">{soles(d.total)}</b>
                      {atraso > 0 ? <Chip tono="bad">{atraso} {atraso === 1 ? 'día' : 'días'} de atraso</Chip> : atraso === 0 ? <Chip tono="warn">Vence hoy</Chip> : <Chip tono="neutro">Vence en {-atraso} d</Chip>}
                    </span>
                  </button>
                  <div className="flex gap-2">
                    <Boton tam="sm" variante="suave" icono="whatsapp" className="flex-1" onClick={() => abrirAfuera(enlaceWhatsApp(d.celular,
                      mensajeRecordatorio(d.inquilino, firma, d.cargos.map((c) => ({ concepto: c.concepto, periodo: c.periodo, saldo: c.saldo, vence: c.vence })), hoy())))}>Recordar</Boton>
                    <Boton tam="sm" variante="primario" icono="check" className="flex-1" onClick={() => d.cargos.length === 1 ? setCobro(d.cargos[0].id) : setDeudor(d)}>Cobrar</Boton>
                  </div>
                </motion.li>
              )
            })}
          </ul>
        )}
      </section>

      {!!semana?.length && (
        <section className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold"><Icono n="calendario" size={22} className="text-ren" />Próximos 14 días</h2>
          <ul className="flex flex-col divide-y divide-line">
            {semana.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2.5">
                <span className="w-14 shrink-0 rounded-xl bg-ren-tint py-1 text-center text-sm font-bold text-ren-ink">{c.vence === hoy() ? 'Hoy' : fechaCorta(c.vence)}</span>
                <span className="min-w-0 flex-1"><b className="block truncate">{c.inquilino}</b><span className="block truncate text-sm text-muted">{CONCEPTOS[c.concepto]} de {nombreMes(c.periodo)} · {c.unidad}</span></span>
                <b className="num">{soles(c.saldo)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hist && hist.some((h) => h.cobrado || h.gastos) && <Grafico datos={hist} />}

      <HojaDeudor deudor={deudor} cerrar={() => setDeudor(null)} abrirCobro={(id) => setCobro(id)} />
      <HojaCobro cargoId={cobro} cerrar={() => setCobro(null)} />
      <HojaNuevoContrato abierta={nuevo} cerrar={() => setNuevo(false)} />
      <HojaRecordarTodos abierta={todos} cerrar={() => setTodos(false)} periodo={periodo} />
      <HojaInquilino id={inq} cerrar={() => setInq(null)} />
    </div>
  )
}

function Dato({ titulo, valor, nota, tono }: { titulo: string; valor: string; nota?: string; tono?: 'ok' | 'bad' }) {
  return (
    <div className="flex flex-col justify-between gap-2 rounded-3xl bg-white p-4 ring-1 ring-line">
      <span className="text-sm font-semibold text-muted">{titulo}</span>
      <b className={`num font-display text-xl leading-tight sm:text-2xl ${tono === 'bad' ? 'text-bad' : tono === 'ok' ? 'text-ok' : ''}`}>{valor}</b>
      {nota && <span className="text-[13px] text-muted">{nota}</span>}
    </div>
  )
}

/** Barras de los últimos 6 meses: cobrado vs. gastos. */
function Grafico({ datos }: { datos: { periodo: string; cobrado: number; gastos: number }[] }) {
  const max = Math.max(1, ...datos.flatMap((d) => [d.cobrado, d.gastos]))
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-line">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold">Últimos 6 meses</h2>
        <div className="flex gap-4 text-sm text-muted">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-ren" />Cobrado</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#d6cfc8]" />Gastos</span>
        </div>
      </div>
      <div className="flex h-44 items-end gap-2 sm:gap-4">
        {datos.map((d) => (
          <div key={d.periodo} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div className="flex w-full flex-1 items-end justify-center gap-1">
              {[['cobrado', d.cobrado, 'bg-ren'], ['gastos', d.gastos, 'bg-[#d6cfc8]']].map(([k, v, c]) => (
                <motion.div key={k as string} title={`${k === 'cobrado' ? 'Cobrado' : 'Gastos'}: ${soles(v as number)}`} className={`w-full max-w-7 rounded-t-lg ${c}`}
                  initial={{ height: 0 }} animate={{ height: `${((v as number) / max) * 100}%` }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} style={{ minHeight: (v as number) ? 4 : 0 }} />
              ))}
            </div>
            <span className="text-[13px] font-semibold capitalize text-muted">{nombreMes(d.periodo).slice(0, 3)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function PrimerosPasos({ nombre }: { nombre: string }) {
  const pasos = [
    { t: 'Agrega tu casa o edificio', d: 'Y dentro, cada cuarto, departamento o local que alquilas.', ir: () => ir('espacios'), b: 'Agregar mi propiedad' },
    { t: 'Registra a tus inquilinos', d: 'Con su celular, cuánto pagan y qué día. Orbi crea los cobros de cada mes solo.' },
    { t: 'Cobra y recuerda', d: 'Marca los pagos y envía recordatorios amables por WhatsApp en un toque.' },
  ]
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Orbi size={84} animo="celebra" />
        <div>
          <p className="text-muted">Bienvenido, {nombre.split(' ')[0]}</p>
          <h1 className="font-display text-[clamp(28px,4vw,42px)] font-bold leading-tight tracking-[-.03em]">Armemos tus alquileres en 3 pasos</h1>
        </div>
      </div>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {pasos.map((p, i) => (
          <li key={p.t} className={`flex flex-col gap-3 rounded-3xl p-5 ring-1 ${i === 0 ? 'bg-white ring-ren shadow-[0_20px_50px_rgba(234,88,12,.12)]' : 'bg-white/60 ring-line'}`}>
            <span className={`grid h-10 w-10 place-items-center rounded-full font-display text-lg font-bold ${i === 0 ? 'bg-ren text-white' : 'bg-black/5 text-muted'}`}>{i + 1}</span>
            <b className="font-display text-xl">{p.t}</b>
            <p className="text-[15px] text-muted">{p.d}</p>
            {p.ir && <Boton variante="secundario" className="mt-auto" icono="mas2" onClick={p.ir}>{p.b}</Boton>}
          </li>
        ))}
      </ol>
      <Vacio icono="candado" titulo="Tus datos se quedan contigo" texto="Orbi Rentas guarda todo en este equipo y funciona sin internet. Desde «Más» puedes descargar una copia de seguridad cuando quieras." />
    </div>
  )
}
