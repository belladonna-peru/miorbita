import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { AreaTexto, Boton, Campo, Chip, Entrada, Hoja, Monto, Pastillas, Seleccion, SelectorMes, Titulo, Vacio, useAccion, useConfirmar } from '../components/ui'
import { HojaAnuncio, TarjetaAviso } from '../components/extra'
import { HojaInquilino } from '../components/contrato'
import { Icono } from '../components/iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { ir } from '../lib/ruta'
import { Mayus, fechaCorta, hoy, nombreMes, periodoDe, soles } from '../lib/formato'
import { guardarArchivo } from '../lib/plataforma'

// ══ AVISOS ═════════════════════════════════════════════════════════════════
export function Avisos() {
  const { datos: lista } = useDatos(() => D.avisos(), [])
  const { datos: props } = useDatos(() => D.propiedadesConUnidades(), [])
  const [inq, setInq] = useState<string | null>(null)
  const [anuncio, setAnuncio] = useState<Parameters<typeof HojaAnuncio>[0]['unidad']>(null)

  const accion = (a: D.Aviso) => {
    switch (a.tipo) {
      case 'deuda': case 'contrato': case 'garantia': return { texto: a.tipo === 'garantia' ? 'Registrar devolución' : 'Ver ficha', onClick: () => setInq(a.inquilinoId!) }
      case 'libre': return { texto: 'Compartir anuncio', onClick: () => {
        for (const p of props ?? []) { const u = p.unidades.find((x) => x.id === a.unidadId); if (u) setAnuncio({ ...u, propiedad: p.nombre, direccion: p.direccion }) }
      } }
      case 'lectura': return { texto: 'Tomar lecturas', onClick: () => ir('lecturas') }
      case 'mantenimiento': return { texto: 'Ver arreglos', onClick: () => ir('mantenimiento') }
      case 'impuesto': return { texto: 'Ver detalle', onClick: () => ir('reportes') }
      case 'datos': return { texto: 'Ir a inquilinos', onClick: () => ir('inquilinos') }
    }
  }
  return (
    <div>
      <Titulo titulo="Avisos" sub="Lo que necesita tu atención, de lo más urgente a lo menos." />
      {lista && !lista.length ? (
        <Vacio icono="check" titulo="Todo en orden" texto="No hay nada pendiente. Orbi te avisará aquí de deudas, contratos por vencer, lecturas, arreglos y más." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {lista?.map((a, i) => (
            <motion.li key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03 } }}>
              <TarjetaAviso a={a} accion={accion(a)} />
            </motion.li>
          ))}
        </ul>
      )}
      <HojaInquilino id={inq} cerrar={() => setInq(null)} />
      <HojaAnuncio unidad={anuncio} cerrar={() => setAnuncio(null)} />
    </div>
  )
}

// ══ LECTURAS DE MEDIDOR ════════════════════════════════════════════════════
export function Lecturas({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: filas } = useDatos(() => D.medidoresDelPeriodo(periodo), [periodo])
  const { datos: aj } = useDatos(() => D.leerAjustes(), [])
  const { datos: props } = useDatos(() => D.propiedadesConUnidades(), [])
  const [valores, setValores] = useState<Record<string, string>>({})
  const [tarifas, setTarifas] = useState({ luz: '', agua: '' })
  const [nuevo, setNuevo] = useState(false)
  const [m, setM] = useState({ unidadId: '', servicio: 'luz' as 'luz' | 'agua', lectura: '', fecha: hoy() })
  const [hist, setHist] = useState<D.FilaLectura | null>(null)
  const { correr, ocupado } = useAccion()

  useEffect(() => { if (aj) setTarifas({ luz: aj.tarifaLuz?.toString() ?? '', agua: aj.tarifaAgua?.toString() ?? '' }) }, [aj])
  useEffect(() => setValores({}), [periodo])
  const clave = (f: D.FilaLectura) => `${f.unidad_id}:${f.servicio}`
  const tarifa = (s: 'luz' | 'agua') => Number(tarifas[s].replace(',', '.')) || 0
  const listas = (filas ?? []).filter((f) => f.actual == null && f.anterior != null && valores[clave(f)]?.trim())
  const fechaLectura = periodo === periodoDe(hoy()) ? hoy() : `${periodo}-28`

  const guardarTodo = () => correr(async () => {
    for (const f of listas) {
      const n = Number(valores[clave(f)].replace(',', '.'))
      if (!Number.isFinite(n)) throw new Error(`Revisa la lectura de ${f.unidad}.`)
      await D.registrarLectura({ unidadId: f.unidad_id, servicio: f.servicio, lectura: n, fecha: fechaLectura, tarifa: tarifa(f.servicio) })
    }
    setValores({})
  }, `${listas.length} ${listas.length === 1 ? 'lectura guardada' : 'lecturas guardadas'}`)

  const unidades = (props ?? []).flatMap((p) => p.unidades.map((u) => ({ id: u.id, nombre: `${u.nombre} · ${p.nombre}` })))
  return (
    <div>
      <Titulo titulo="Lecturas de medidor" sub="Anota lo que marca cada medidor y Orbi calcula cuánto cobrar de luz o agua."
        accion={<div className="flex flex-wrap gap-2"><SelectorMes periodo={periodo} cambiar={setPeriodo} /><Boton variante="secundario" icono="mas2" onClick={() => { setM({ unidadId: unidades[0]?.id ?? '', servicio: 'luz', lectura: '', fecha: hoy() }); setNuevo(true) }}>Agregar medidor</Boton></div>} />

      <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(['luz', 'agua'] as const).map((s) => (
          <label key={s} className="flex items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ren-tint text-ren"><Icono n={s} size={21} /></span>
            <span className="flex-1"><b className="block">Precio de la {s}</b><span className="text-sm text-muted">Soles por {s === 'luz' ? 'kWh' : 'm³'} (míralo en tu recibo)</span></span>
            <span className="relative w-28">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">S/</span>
              <input inputMode="decimal" value={tarifas[s]} onChange={(e) => setTarifas({ ...tarifas, [s]: e.target.value })} aria-label={`Precio por ${s === 'luz' ? 'kWh' : 'm³'}`}
                onBlur={() => D.guardarAjuste(`tarifa_${s}`, tarifas[s].replace(',', '.') || null)} placeholder="0.00"
                className="num h-12 w-full rounded-2xl border-2 border-line pl-9 pr-2 font-bold outline-none focus:border-ren" />
            </span>
          </label>
        ))}
      </section>

      {filas && !filas.length ? (
        <Vacio icono="medidor" titulo="Aún no tienes medidores" texto="Si cada cuarto tiene su medidor de luz o agua, agrégalo con su lectura de hoy. Cada mes anotas la nueva lectura y Orbi calcula el cobro." accion={<Boton variante="secundario" icono="mas2" onClick={() => setNuevo(true)} disabled={!unidades.length}>Agregar medidor</Boton>} />
      ) : (
        <ul className="flex flex-col gap-2">
          {filas?.map((f) => {
            const v = valores[clave(f)] ?? ''
            const n = Number(v.replace(',', '.'))
            const consumo = v && f.anterior != null && Number.isFinite(n) ? Math.round((n - f.anterior) * 100) / 100 : null
            const monto = consumo != null && consumo >= 0 ? Math.round(consumo * tarifa(f.servicio) * 100) : null
            const incluido = (f.incluye ?? '').split(',').includes(f.servicio)
            const u = f.servicio === 'luz' ? 'kWh' : 'm³'
            return (
              <li key={clave(f)} className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ren-tint text-ren"><Icono n={f.servicio} size={21} /></span>
                <button className="min-w-0 flex-1 text-left" onClick={() => setHist(f)}>
                  <b className="block truncate">{f.unidad} <span className="font-normal text-muted">· {f.propiedad}</span></b>
                  <span className="text-sm text-muted">{f.inquilino ?? 'Sin inquilino'} · anterior: {f.anterior ?? '—'}{f.anterior_fecha ? ` (${fechaCorta(f.anterior_fecha)})` : ''}</span>
                  {incluido && <span className="ml-2"><Chip tono="neutro">Incluido en la renta</Chip></span>}
                </button>
                {f.actual != null ? (
                  <div className="flex items-center gap-3 text-right">
                    <span><b className="num block">{f.actual} {u}</b><span className="num text-sm text-muted">{f.actual_monto != null ? soles(f.actual_monto) : ''}</span></span>
                    <Chip tono="ok"><Icono n="check" size={14} />Hecho</Chip>
                  </div>
                ) : (
                  <div className="flex w-full items-center gap-3 sm:w-auto">
                    <input inputMode="decimal" value={v} onChange={(e) => setValores({ ...valores, [clave(f)]: e.target.value })} placeholder="Lectura de hoy"
                      aria-label={`Lectura de ${f.servicio} de ${f.unidad}`} className="num h-12 w-full rounded-2xl border-2 border-line px-4 font-bold outline-none focus:border-ren sm:w-40" />
                    <span className="w-28 shrink-0 text-right text-sm">
                      {consumo != null ? (consumo < 0 ? <span className="font-semibold text-bad">Menor que la anterior</span> : <><b className="num block">{consumo} {u}</b><span className="num text-muted">{monto != null && !incluido ? soles(monto) : incluido ? 'sin cobro' : ''}</span></>) : <span className="text-muted">—</span>}
                    </span>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {listas.length > 0 && (
        <div className="sticky bottom-24 z-10 mt-4 lg:bottom-6">
          <Boton variante="secundario" tam="lg" className="w-full shadow-lg" icono="check" cargando={ocupado} onClick={guardarTodo}>Guardar {listas.length} {listas.length === 1 ? 'lectura' : 'lecturas'} y crear los cobros</Boton>
        </div>
      )}

      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Agregar medidor" sub="Anota lo que marca hoy. Desde el próximo mes, Orbi calcula el consumo."
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          if (!m.unidadId) throw new Error('Elige el espacio.')
          const n = Number(m.lectura.replace(',', '.'))
          if (!m.lectura || !Number.isFinite(n)) throw new Error('Escribe la lectura del medidor.')
          await D.lecturaInicial({ unidadId: m.unidadId, servicio: m.servicio, lectura: n, fecha: m.fecha }); setNuevo(false)
        }, 'Medidor agregado')}>Guardar</Boton>}>
        <div className="flex flex-col gap-5">
          <Campo etiqueta="¿De qué espacio?"><Seleccion value={m.unidadId} onChange={(e) => setM({ ...m, unidadId: e.target.value })}>{unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</Seleccion></Campo>
          <Campo etiqueta="¿Qué mide?" grupo><Pastillas etiqueta="Servicio" opciones={{ luz: 'Luz (kWh)', agua: 'Agua (m³)' }} valor={m.servicio} cambiar={(v) => setM({ ...m, servicio: v })} /></Campo>
          <Campo etiqueta="Lectura de hoy" ayuda="El número que marca el medidor, sin los decimales en rojo si los tiene."><Entrada inputMode="decimal" value={m.lectura} onChange={(e) => setM({ ...m, lectura: e.target.value })} placeholder="Ej.: 1520" /></Campo>
          <Campo etiqueta="Fecha"><Entrada type="date" value={m.fecha} max={hoy()} onChange={(e) => setM({ ...m, fecha: e.target.value })} /></Campo>
        </div>
      </Hoja>
      <HojaHistorialMedidor fila={hist} cerrar={() => setHist(null)} />
    </div>
  )
}

function HojaHistorialMedidor({ fila, cerrar }: { fila: D.FilaLectura | null; cerrar: () => void }) {
  const { datos } = useDatos(() => (fila ? D.historialLecturas(fila.unidad_id, fila.servicio) : Promise.resolve([])), [fila?.unidad_id, fila?.servicio])
  const { correr } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  const u = fila?.servicio === 'luz' ? 'kWh' : 'm³'
  const max = Math.max(1, ...(datos ?? []).map((d) => d.consumo ?? 0))
  return (
    <Hoja abierta={!!fila} cerrar={cerrar} titulo={fila ? `${fila.servicio === 'luz' ? 'Luz' : 'Agua'} · ${fila.unidad}` : ''} sub="Historial del medidor">
      <ul className="flex flex-col gap-2">
        {datos?.map((d, i) => (
          <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
            <span className="w-16 shrink-0 text-sm font-bold text-muted">{fechaCorta(d.fecha)}</span>
            <div className="min-w-0 flex-1">
              <b className="num">{d.lectura}</b>{d.consumo != null && <span className="num text-sm text-muted"> · {d.consumo} {u}{d.monto ? ` · ${soles(d.monto)}` : ''}</span>}
              {d.consumo != null && <div className="mt-1 h-1.5 rounded-full bg-ren/80" style={{ width: `${(d.consumo / max) * 100}%` }} />}
              {d.consumo == null && <span className="text-sm text-muted"> · lectura inicial</span>}
            </div>
            {i === 0 && <Boton tam="sm" variante="fantasma" icono="borrar" aria-label="Borrar lectura" onClick={async () => {
              if (await confirmar('¿Borrar esta lectura?', 'Si generó un cobro sin pagos, también se borra. Úsalo para corregir un error.', 'Borrar')) correr(() => D.borrarLectura(d.id), 'Lectura borrada')
            }} />}
          </li>
        ))}
      </ul>
      {dialogo}
    </Hoja>
  )
}

// ══ MANTENIMIENTO ══════════════════════════════════════════════════════════
const PRIORIDAD = { urgente: 'Urgente', normal: 'Normal', baja: 'Puede esperar' }
export function Mantenimiento() {
  const { datos: lista } = useDatos(() => D.listaIncidencias(), [])
  const { datos: props } = useDatos(() => D.propiedadesConUnidades(), [])
  const [filtro, setFiltro] = useState<'abiertos' | 'resueltos'>('abiertos')
  const [nueva, setNueva] = useState(false)
  const [f, setF] = useState({ lugar: '', titulo: '', detalle: '', prioridad: 'normal' as keyof typeof PRIORIDAD })
  const [resolver, setResolver] = useState<D.IncidenciaVista | null>(null)
  const [costo, setCosto] = useState<number | null>(null)
  const [quien, setQuien] = useState<'propietario' | 'inquilino'>('propietario')
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()

  const lugares = (props ?? []).flatMap((p) => [{ v: `p:${p.id}`, t: `${p.nombre} (toda la propiedad)` }, ...p.unidades.map((u) => ({ v: `u:${u.id}`, t: `${u.nombre} · ${p.nombre}` }))])
  const visibles = (lista ?? []).filter((n) => (filtro === 'resueltos') === (n.estado === 'resuelto'))
  const abiertos = (lista ?? []).filter((n) => n.estado !== 'resuelto').length

  return (
    <div>
      <Titulo titulo="Mantenimiento" sub={`${abiertos} ${abiertos === 1 ? 'arreglo pendiente' : 'arreglos pendientes'}`}
        accion={<Boton variante="secundario" icono="mas2" onClick={() => { setF({ lugar: lugares[0]?.v ?? '', titulo: '', detalle: '', prioridad: 'normal' }); setNueva(true) }} disabled={!lugares.length}>Nuevo arreglo</Boton>} />
      <div className="mb-5"><Pastillas etiqueta="Filtro" opciones={{ abiertos: 'Por hacer', resueltos: 'Resueltos' }} valor={filtro} cambiar={setFiltro} /></div>
      {!visibles.length ? (
        <Vacio icono="herramienta" titulo={filtro === 'abiertos' ? 'Nada por arreglar' : 'Aún no hay arreglos resueltos'} texto="Anota aquí lo que se malogra (una fuga, una chapa, pintura) para no olvidarlo y saber cuánto gastas en cada propiedad." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibles.map((n) => (
            <li key={n.id} className="flex flex-col gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
              <div className="flex items-start gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${n.prioridad === 'urgente' && n.estado !== 'resuelto' ? 'bg-bad-tint text-bad' : 'bg-ren-tint text-ren'}`}><Icono n="herramienta" size={20} /></span>
                <div className="min-w-0 flex-1">
                  <b className="block text-[16px]">{n.titulo}</b>
                  <span className="text-sm text-muted">{n.unidad ? `${n.unidad} · ` : ''}{n.propiedad} · desde el {fechaCorta(n.creado)}</span>
                  {n.detalle && <p className="mt-1 text-sm">{n.detalle}</p>}
                </div>
                {n.estado === 'resuelto' ? <Chip tono="ok">Resuelto</Chip> : n.estado === 'en_curso' ? <Chip tono="warn">En curso</Chip> : <Chip tono={n.prioridad === 'urgente' ? 'bad' : 'neutro'}>{PRIORIDAD[n.prioridad as keyof typeof PRIORIDAD]}</Chip>}
              </div>
              {n.estado === 'resuelto' ? (
                <p className="text-sm text-muted">Resuelto el {fechaCorta(n.resuelto_en!)}{n.costo ? ` · ${soles(n.costo)} (${n.quien_paga === 'inquilino' ? 'cobrado al inquilino' : 'gasto tuyo'})` : ''}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {n.estado === 'pendiente' && <Boton tam="sm" variante="fantasma" onClick={() => correr(() => D.cambiarEstadoIncidencia(n.id, 'en_curso'))}>Empezar</Boton>}
                  <Boton tam="sm" variante="suave" icono="check" onClick={() => { setResolver(n); setCosto(null); setQuien('propietario') }}>Marcar resuelto</Boton>
                  <Boton tam="sm" variante="fantasma" icono="borrar" aria-label="Borrar" onClick={async () => { if (await confirmar('¿Borrar este arreglo?', n.titulo, 'Borrar')) correr(() => D.borrarIncidencia(n.id), 'Borrado') }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Hoja abierta={nueva} cerrar={() => setNueva(false)} titulo="Nuevo arreglo"
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          if (!f.titulo.trim()) throw new Error('¿Qué hay que arreglar?')
          const [t, id] = f.lugar.split(':')
          await D.guardarIncidencia({ titulo: f.titulo.trim(), detalle: f.detalle || null, prioridad: f.prioridad, propiedadId: t === 'p' ? id : null, unidadId: t === 'u' ? id : null }); setNueva(false)
        }, 'Arreglo anotado')}>Guardar</Boton>}>
        <div className="flex flex-col gap-5">
          <Campo etiqueta="¿Qué hay que arreglar?"><Entrada value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder="Ej.: fuga en el caño del baño" /></Campo>
          <Campo etiqueta="¿Dónde?"><Seleccion value={f.lugar} onChange={(e) => setF({ ...f, lugar: e.target.value })}>{lugares.map((l) => <option key={l.v} value={l.v}>{l.t}</option>)}</Seleccion></Campo>
          <Campo etiqueta="¿Qué tan urgente?" grupo><Pastillas etiqueta="Prioridad" opciones={PRIORIDAD} valor={f.prioridad} cambiar={(v) => setF({ ...f, prioridad: v })} /></Campo>
          <Campo etiqueta="Detalle (opcional)"><AreaTexto value={f.detalle} onChange={(e) => setF({ ...f, detalle: e.target.value })} placeholder="Quién avisó, qué gasfitero llamar…" /></Campo>
        </div>
      </Hoja>

      <Hoja abierta={!!resolver} cerrar={() => setResolver(null)} titulo="Marcar como resuelto" sub={resolver?.titulo}
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          await D.resolverIncidencia(resolver!.id, { costo: costo ?? 0, quienPaga: quien, fecha: hoy() }); setResolver(null)
        }, 'Arreglo resuelto')}>Guardar</Boton>}>
        <div className="flex flex-col gap-5">
          <Campo etiqueta="¿Cuánto costó?" ayuda="Déjalo vacío si no costó nada."><Monto valor={costo} cambiar={setCosto} aria-label="Costo" /></Campo>
          {!!costo && (
            <Campo etiqueta="¿Quién lo paga?" grupo>
              <Pastillas etiqueta="Quién paga" opciones={{ propietario: 'Lo pago yo (gasto)', inquilino: 'El inquilino (se le cobra)' }} valor={quien} cambiar={setQuien} />
            </Campo>
          )}
        </div>
      </Hoja>
      {dialogo}
    </div>
  )
}

// ══ REPORTES ═══════════════════════════════════════════════════════════════
export function Reportes() {
  const [anio, setAnio] = useState(new Date().getFullYear())
  const { datos: r } = useDatos(() => D.reporteAnual(anio), [anio])
  const periodo = periodoDe(hoy())
  const { datos: impActual } = useDatos(() => D.impuestoDelMes(periodo), [periodo])
  const { correr, ocupado } = useAccion()
  const max = useMemo(() => Math.max(1, ...(r?.meses ?? []).flatMap((m) => [m.rentas + m.servicios + m.otros, m.gastos])), [r])

  return (
    <div>
      <Titulo titulo="Reportes" sub="Cuánto ganas de verdad, propiedad por propiedad."
        accion={<div className="flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
            <button onClick={() => setAnio(anio - 1)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-black/5" aria-label="Año anterior"><Icono n="izq" size={20} /></button>
            <b className="min-w-16 text-center">{anio}</b>
            <button onClick={() => setAnio(anio + 1)} disabled={anio >= new Date().getFullYear()} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-black/5 disabled:opacity-30" aria-label="Año siguiente"><Icono n="der" size={20} /></button>
          </div>
          <Boton variante="secundario" icono="respaldo" cargando={ocupado} onClick={() => correr(async () => guardarArchivo(`orbi-rentas-${anio}.csv`, await D.csvDelAnio(anio), 'text/csv'), 'Archivo para Excel descargado')}>Descargar para Excel</Boton>
        </div>} />
      {r && (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { t: 'Cobraste', v: r.totales.rentas + r.totales.servicios + r.totales.otros, n: `Rentas: ${soles(r.totales.rentas)}` },
              { t: 'Gastaste', v: r.totales.gastos, n: 'Arreglos, arbitrios, etc.' },
              { t: 'Impuesto estimado', v: r.totales.impuesto, n: '5% de las rentas cobradas' },
              { t: 'Te quedó', v: r.totales.neto, n: 'Después de gastos e impuesto', fuerte: true },
            ].map((k) => (
              <div key={k.t} className={`flex flex-col gap-1 rounded-3xl p-4 ${k.fuerte ? 'hero-ren text-white' : 'bg-white ring-1 ring-line'}`}>
                <span className={`text-sm font-semibold ${k.fuerte ? 'text-white/85' : 'text-muted'}`}>{k.t}</span>
                <b className="num font-display text-2xl">{soles(k.v)}</b>
                <span className={`text-[13px] ${k.fuerte ? 'text-white/80' : 'text-muted'}`}>{k.n}</span>
              </div>
            ))}
          </section>

          <section className="rounded-3xl bg-white p-5 ring-1 ring-line">
            <h2 className="mb-4 font-display text-xl font-bold">Mes a mes</h2>
            <div className="flex h-40 items-end gap-1.5 sm:gap-3">
              {r.meses.map((m) => {
                const ing = m.rentas + m.servicios + m.otros
                return (
                  <div key={m.periodo} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <div className="flex w-full flex-1 items-end justify-center gap-0.5">
                      <div title={`Cobrado: ${soles(ing)}`} className="w-full max-w-5 rounded-t bg-ren" style={{ height: `${(ing / max) * 100}%`, minHeight: ing ? 3 : 0 }} />
                      <div title={`Gastos: ${soles(m.gastos)}`} className="w-full max-w-5 rounded-t bg-[#d6cfc8]" style={{ height: `${(m.gastos / max) * 100}%`, minHeight: m.gastos ? 3 : 0 }} />
                    </div>
                    <span className="text-[11px] font-semibold capitalize text-muted">{nombreMes(m.periodo).slice(0, 3)}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="num w-full min-w-[560px] text-sm">
                <thead><tr className="text-left text-muted"><th className="py-2 font-semibold">Mes</th><th className="text-right font-semibold">Rentas</th><th className="text-right font-semibold">Servicios</th><th className="text-right font-semibold">Otros</th><th className="text-right font-semibold">Gastos</th><th className="text-right font-semibold">Impuesto 5%</th><th className="text-right font-semibold">Te quedó</th></tr></thead>
                <tbody>
                  {r.meses.filter((m) => m.rentas || m.servicios || m.otros || m.gastos).map((m) => (
                    <tr key={m.periodo} className="border-t border-line">
                      <td className="py-2 font-semibold">{Mayus(nombreMes(m.periodo))}</td><td className="text-right">{soles(m.rentas)}</td><td className="text-right">{soles(m.servicios)}</td>
                      <td className="text-right">{soles(m.otros)}</td><td className="text-right">{soles(m.gastos)}</td><td className="text-right">{soles(m.impuesto)}</td>
                      <td className={`text-right font-bold ${m.neto < 0 ? 'text-bad' : ''}`}>{soles(m.neto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
              <h2 className="mb-3 font-display text-xl font-bold">Por propiedad</h2>
              {!r.porPropiedad.length ? <p className="text-muted">Sin propiedades.</p> : (
                <ul className="flex flex-col gap-3">
                  {r.porPropiedad.map((p) => (
                    <li key={p.id} className="rounded-2xl bg-paper p-3">
                      <div className="flex items-center justify-between gap-2"><b>{p.nombre}</b><Chip tono={p.ocupados === p.espacios ? 'ok' : 'neutro'}>{p.ocupados}/{p.espacios} ocupados</Chip></div>
                      <div className="num mt-2 grid grid-cols-3 gap-2 text-sm">
                        <span><span className="block text-muted">Ingresos</span><b>{soles(p.ingresos)}</b></span>
                        <span><span className="block text-muted">Gastos</span><b>{soles(p.gastos)}</b></span>
                        <span><span className="block text-muted">Neto</span><b className={p.ingresos - p.gastos < 0 ? 'text-bad' : 'text-ok'}>{soles(p.ingresos - p.gastos)}</b></span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
                <h2 className="font-display text-xl font-bold">Impuesto a la renta (SUNAT)</h2>
                <p className="mt-1 text-[15px] text-muted">Desde 2026 pagas el 5% de las rentas que <b className="text-ink">efectivamente cobraste</b> cada mes (Formulario 1683), según el último dígito de tu RUC. Si no te pagaron, ese mes no pagas.</p>
                {impActual && <p className="num mt-3 rounded-2xl bg-ren-tint p-3 text-[15px] text-ren-ink">Este mes llevas {soles(impActual.base)} en rentas cobradas → impuesto estimado <b>{soles(impActual.impuesto)}</b>.</p>}
                <p className="mt-2 text-xs text-muted">Es un cálculo de referencia; confírmalo en SUNAT o con tu contador.</p>
              </div>
              <div className="rounded-3xl bg-white p-5 ring-1 ring-line">
                <h2 className="font-display text-xl font-bold">Garantías que tienes guardadas</h2>
                <p className="num mt-1 text-[15px] text-muted"><b className="text-ink">{soles(r.custodia.total)}</b> de {r.custodia.n} {r.custodia.n === 1 ? 'inquilino' : 'inquilinos'}. Ese dinero no es ganancia: se devuelve al terminar el contrato.</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-white p-5 ring-1 ring-line">
            <h2 className="mb-3 font-display text-xl font-bold">Quién debe más</h2>
            {!r.morosos.length ? <p className="text-ok">Nadie tiene pagos vencidos. ✓</p> : (
              <ul className="flex flex-col divide-y divide-line">
                {r.morosos.map((m) => (
                  <li key={m.inquilino} className="flex items-center justify-between gap-3 py-2.5">
                    <span><b>{m.inquilino}</b><span className="block text-sm text-muted">{m.meses ? `${m.meses} ${m.meses === 1 ? 'renta' : 'rentas'} · ` : ''}desde el {fechaCorta(m.mas_antiguo)}</span></span>
                    <b className="num text-bad">{soles(m.total)}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
