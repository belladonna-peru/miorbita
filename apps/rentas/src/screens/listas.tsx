import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { AreaTexto, Avatar, Boton, Campo, Chip, Entrada, Hoja, Monto, Pastillas, Seleccion, SelectorMes, Titulo, Vacio, useAccion, useConfirmar } from '../components/ui'
import { EstadoCobro, HojaCobro, HojaServicios, ICONO_CONCEPTO } from '../components/cobro'
import { HojaInquilino, HojaNuevoContrato } from '../components/contrato'
import { Etiquetas, HojaAnuncio, diasLibre } from '../components/extra'
import { Contador, HojaNuevaPropiedad } from '../components/propiedad'
import { Icono } from '../components/iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { BANOS, CARACTERISTICAS, CATEGORIAS_GASTO, nombrePiso, CONCEPTOS, TIPOS_PROPIEDAD, TIPOS_UNIDAD, fechaCorta, hoy, lista as aLista, nombreMes, soles } from '../lib/formato'

// ══ COBROS ═════════════════════════════════════════════════════════════════
export function Cobros({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: cargos } = useDatos(() => D.cargosDelPeriodo(periodo), [periodo])
  const [filtro, setFiltro] = useState<'todos' | 'pendientes' | 'pagados'>('todos')
  const [cobro, setCobro] = useState<string | null>(null)
  const [servicios, setServicios] = useState(false)

  const visibles = (cargos ?? []).filter((c) => filtro === 'todos' || (filtro === 'pagados' ? c.saldo <= 0 : c.saldo > 0))
  const porPropiedad = useMemo(() => {
    const m = new Map<string, typeof visibles>()
    for (const c of visibles) m.set(c.propiedad, [...(m.get(c.propiedad) ?? []), c])
    return [...m.entries()]
  }, [visibles])
  const total = (cargos ?? []).reduce((s, c) => s + c.monto, 0)
  const falta = (cargos ?? []).reduce((s, c) => s + Math.max(0, c.saldo), 0)

  return (
    <div>
      <Titulo titulo="Cobros" sub={cargos ? `${soles(total - falta)} cobrados de ${soles(total)} en ${nombreMes(periodo)}` : undefined}
        accion={<div className="flex flex-wrap gap-2"><SelectorMes periodo={periodo} cambiar={setPeriodo} /><Boton variante="secundario" icono="agua" onClick={() => setServicios(true)}>Agua, luz o internet</Boton></div>} />
      <div className="mb-5"><Pastillas etiqueta="Filtrar cobros" opciones={{ todos: 'Todos', pendientes: 'Pendientes', pagados: 'Pagados' }} valor={filtro} cambiar={setFiltro} /></div>

      {cargos && !cargos.length ? (
        <Vacio icono="cobros" titulo={`Sin cobros en ${nombreMes(periodo)}`} texto="Las rentas aparecen solas cada mes cuando registras inquilinos. El agua, la luz y el internet los agregas con el botón de arriba." />
      ) : !visibles.length ? (
        <p className="rounded-3xl bg-white p-6 text-center text-muted ring-1 ring-line">No hay cobros {filtro === 'pagados' ? 'pagados' : 'pendientes'} en {nombreMes(periodo)}.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {porPropiedad.map(([prop, lista]) => (
            <section key={prop}>
              <h2 className="mb-2 flex items-center gap-2 text-[15px] font-bold text-muted"><Icono n="espacios" size={18} />{prop}</h2>
              <ul className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
                {lista.map((c, i) => (
                  <li key={c.id} className={i ? 'border-t border-line' : ''}>
                    <button onClick={() => setCobro(c.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-ren-tint/40">
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${c.saldo <= 0 ? 'bg-ok-tint text-ok' : 'bg-ren-tint text-ren'}`}><Icono n={c.saldo <= 0 ? 'check' : ICONO_CONCEPTO[c.concepto] ?? 'recibo'} size={20} /></span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate">{c.inquilino} <span className="font-normal text-muted">· {c.unidad}</span></b>
                        <span className="flex flex-wrap items-center gap-2 text-sm text-muted">{CONCEPTOS[c.concepto]}{c.detalle ? ` · ${c.detalle}` : ''} <EstadoCobro c={c} /></span>
                      </span>
                      <span className="text-right">
                        <b className="num block">{soles(c.monto)}</b>
                        {c.saldo > 0 && c.pagado > 0 && <span className="num text-sm text-bad">falta {soles(c.saldo)}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <HojaCobro cargoId={cobro} cerrar={() => setCobro(null)} />
      <HojaServicios abierta={servicios} cerrar={() => setServicios(false)} periodo={periodo} />
    </div>
  )
}

// ══ ESPACIOS ═══════════════════════════════════════════════════════════════
export function Espacios() {
  const { datos: props } = useDatos(() => D.propiedadesConUnidades(), [])
  const [prop, setProp] = useState<{ id?: string; nombre: string; tipo: string; direccion: string; notas: string; pisos: number } | null>(null)
  const [nuevaProp, setNuevaProp] = useState(false)
  const [uni, setUni] = useState<{ id?: string; propiedadId: string; pisos: number; nombre: string; tipo: string; renta: number | null; notas: string; carac: string[]; piso: number | null; bano: string } | null>(null)
  const [anuncio, setAnuncio] = useState<Parameters<typeof HojaAnuncio>[0]['unidad']>(null)
  const [alquilar, setAlquilar] = useState<string | null | undefined>(undefined)
  const [inq, setInq] = useState<string | null>(null)
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()

  const abrirNueva = () => setNuevaProp(true)
  return (
    <div>
      <Titulo titulo="Espacios" sub="Tus propiedades y lo que alquilas en cada una." accion={<Boton variante="secundario" icono="mas2" onClick={abrirNueva}>Nueva propiedad</Boton>} />
      {props && !props.length && (
        <Vacio icono="espacios" titulo="Agrega tu primera propiedad" texto="Una casa, un edificio o un local. Luego agregas dentro los cuartos, departamentos o locales que alquilas." accion={<Boton variante="secundario" icono="mas2" onClick={abrirNueva}>Agregar propiedad</Boton>} />
      )}
      <div className="flex flex-col gap-6">
        {props?.map((p) => {
          const ocupadas = p.unidades.filter((u) => u.contrato_id).length
          return (
            <section key={p.id} className="rounded-[30px] bg-white p-4 ring-1 ring-line sm:p-5">
              <header className="mb-4 flex flex-wrap items-start gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ren text-white"><Icono n="espacios" size={24} /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold">{p.nombre}</h2>
                  <p className="text-sm text-muted">{TIPOS_PROPIEDAD[p.tipo] ?? p.tipo}{p.pisos > 1 ? ` de ${p.pisos} pisos` : ''}{p.direccion ? ` · ${p.direccion}` : ''} · {ocupadas} de {p.unidades.length} alquilados</p>
                </div>
                <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => setProp({ id: p.id, nombre: p.nombre, tipo: p.tipo, direccion: p.direccion ?? '', notas: p.notas ?? '', pisos: p.pisos })}>Editar</Boton>
              </header>
              {grupos(p).map((g) => (
                <div key={g.piso ?? 'sin'} className="mb-4 last:mb-0">
                  {(p.pisos > 1 || g.piso === null) && (
                    <h3 className="mb-2 flex items-center gap-2 text-[15px] font-bold">
                      {g.piso ? <span className="grid h-7 w-7 place-items-center rounded-lg bg-ren-tint text-[13px] text-ren-ink">{g.piso}</span> : null}
                      {g.piso ? nombrePiso(g.piso) : 'Otros espacios'}
                      <span className="font-semibold text-muted">· {g.unidades.filter((u) => u.contrato_id).length} de {g.unidades.length} alquilados</span>
                    </h3>
                  )}
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {g.unidades.map((u) => (
                  <motion.li key={u.id} layout className={`flex flex-col gap-2 rounded-2xl p-4 ${u.contrato_id ? (u.deuda > 0 ? 'bg-bad-tint/50 ring-1 ring-bad/20' : 'bg-paper ring-1 ring-line') : 'border-2 border-dashed border-line bg-white'}`}>
                    <div className="flex items-start gap-2">
                      <button className="min-w-0 flex-1 text-left" onClick={() => setUni({ id: u.id, propiedadId: p.id, nombre: u.nombre, tipo: u.tipo, renta: u.renta_sugerida || null, notas: u.notas ?? '', carac: aLista(u.caracteristicas), piso: u.piso, bano: u.bano ?? '', pisos: p.pisos })}>
                        <b className="block text-[16px]">{u.nombre}</b>
                        <span className="text-sm text-muted">{TIPOS_UNIDAD[u.tipo] ?? u.tipo}{u.bano ? ` · ${BANOS[u.bano].toLowerCase()}` : ''}{u.contrato_id ? ` · ${soles(u.renta ?? 0)} al mes` : u.renta_sugerida ? ` · desde ${soles(u.renta_sugerida)}` : ''}</span>
                        {(u.medidores || u.caracteristicas) && (
                          <span className="mt-1 flex flex-wrap gap-1 text-[12px] text-muted">
                            {aLista(u.medidores).map((m) => <span key={m} className="inline-flex items-center gap-0.5 rounded-full bg-black/5 px-2 py-0.5"><Icono n={m === 'luz' ? 'luz' : 'agua'} size={12} />medidor</span>)}
                            {aLista(u.caracteristicas).slice(0, 3).map((c) => <span key={c} className="rounded-full bg-black/5 px-2 py-0.5">{CARACTERISTICAS[c] ?? c}</span>)}
                          </span>
                        )}
                      </button>
                      {u.contrato_id ? (u.deuda > 0 ? <Chip tono="bad">Debe {soles(u.deuda)}</Chip> : <Chip tono="ok">Al día</Chip>) : <Chip tono={(diasLibre(u.libre_desde) ?? 0) > 15 ? 'warn' : 'neutro'}>{diasLibre(u.libre_desde) ? `Libre hace ${diasLibre(u.libre_desde)} d` : 'Libre'}</Chip>}
                    </div>
                    {u.contrato_id
                      ? <button onClick={() => setInq(u.inquilino_id)} className="flex items-center gap-2 rounded-xl bg-white p-2 text-left ring-1 ring-line hover:ring-ren"><Avatar nombre={u.inquilino ?? ''} tam={32} /><span className="truncate font-semibold">{u.inquilino}</span></button>
                      : <div className="flex gap-2">
                          <Boton tam="sm" variante="suave" icono="inquilinos" className="flex-1" onClick={() => setAlquilar(u.id)}>Alquilar</Boton>
                          <Boton tam="sm" variante="fantasma" icono="compartir" onClick={() => setAnuncio({ ...u, propiedad: p.nombre, direccion: p.direccion })}>Anuncio</Boton>
                        </div>}
                  </motion.li>
                    ))}
                    {g.piso !== null && (
                      <li>
                        <button onClick={() => setUni({ propiedadId: p.id, pisos: p.pisos, nombre: D.nombresSugeridos(g.piso!, 'cuarto', g.unidades.length + 1, 1)[0], tipo: 'cuarto', renta: null, notas: '', carac: [], piso: g.piso, bano: 'compartido' })}
                          className="flex h-full min-h-[104px] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line text-muted hover:border-ren hover:text-ren-ink">
                          <Icono n="mas2" size={22} /><b className="text-[15px]">Agregar en {p.pisos > 1 ? nombrePiso(g.piso).toLowerCase() : 'esta propiedad'}</b>
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              ))}
              {p.unidades.length > 0 && <Boton tam="sm" variante="fantasma" icono="mas2" className="mt-1" onClick={() => setProp({ id: p.id, nombre: p.nombre, tipo: p.tipo, direccion: p.direccion ?? '', notas: p.notas ?? '', pisos: p.pisos + 1 })}>Agregar un piso</Boton>}
            </section>
          )
        })}
      </div>

      <Hoja abierta={!!prop} cerrar={() => setProp(null)} titulo={prop?.id ? 'Editar propiedad' : 'Nueva propiedad'}
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          if (!prop!.nombre.trim()) throw new Error('Ponle un nombre, por ejemplo «Casa Chavín».')
          await D.guardarPropiedad({ ...prop!, nombre: prop!.nombre.trim(), direccion: prop!.direccion || null, notas: prop!.notas || null }); setProp(null)
        }, 'Propiedad guardada')}>Guardar</Boton>}>
        {prop && (
          <div className="flex flex-col gap-5">
            <Campo etiqueta="Nombre" ayuda="Como tú la llamas: «Casa Chavín», «Edificio Los Olivos»."><Entrada value={prop.nombre} onChange={(e) => setProp({ ...prop, nombre: e.target.value })} /></Campo>
            <Campo etiqueta="Tipo" grupo><Pastillas etiqueta="Tipo de propiedad" opciones={TIPOS_PROPIEDAD} valor={prop.tipo as keyof typeof TIPOS_PROPIEDAD} cambiar={(v) => setProp({ ...prop, tipo: v })} /></Campo>
            <Campo etiqueta="Dirección (opcional)"><Entrada value={prop.direccion} onChange={(e) => setProp({ ...prop, direccion: e.target.value })} /></Campo>
            <Campo etiqueta="¿Cuántos pisos tiene?" grupo><Contador valor={prop.pisos} cambiar={(n) => setProp({ ...prop, pisos: n })} etiqueta="Pisos" /></Campo>
            <Campo etiqueta="Notas (opcional)"><AreaTexto value={prop.notas} onChange={(e) => setProp({ ...prop, notas: e.target.value })} /></Campo>
            {prop.id && <button className="self-start text-sm font-semibold text-bad underline underline-offset-4" onClick={async () => {
              if (await confirmar('¿Borrar esta propiedad?', 'Se quitarán también sus espacios. El historial de cobros pasados se conserva.', 'Borrar'))
                if (await correr(() => D.borrarPropiedad(prop.id!), 'Propiedad borrada')) setProp(null)
            }}>Borrar propiedad</button>}
          </div>
        )}
      </Hoja>

      <Hoja abierta={!!uni} cerrar={() => setUni(null)} titulo={uni?.id ? 'Editar espacio' : 'Nuevo espacio'} sub="Lo que alquilas: un cuarto, un departamento, un piso o un local."
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          if (!uni!.nombre.trim()) throw new Error('Ponle un nombre, por ejemplo «Cuarto 3» o «2.° piso».')
          await D.guardarUnidad({ id: uni!.id, propiedadId: uni!.propiedadId, nombre: uni!.nombre.trim(), tipo: uni!.tipo, rentaSugerida: uni!.renta ?? 0, notas: uni!.notas || null, caracteristicas: uni!.carac.join(',') || null, piso: uni!.piso, bano: uni!.bano || null }); setUni(null)
        }, 'Espacio guardado')}>Guardar</Boton>}>
        {uni && (
          <div className="flex flex-col gap-5">
            <Campo etiqueta="Nombre"><Entrada value={uni.nombre} onChange={(e) => setUni({ ...uni, nombre: e.target.value })} placeholder="Ej.: Cuarto 3, Dpto. 201, Local 1" /></Campo>
            <Campo etiqueta="Tipo" grupo><Pastillas etiqueta="Tipo de espacio" opciones={TIPOS_UNIDAD} valor={uni.tipo as keyof typeof TIPOS_UNIDAD} cambiar={(v) => setUni({ ...uni, tipo: v })} /></Campo>
            <Campo etiqueta="¿En qué piso está?" grupo>
              <Pastillas etiqueta="Piso" valor={uni.piso ? String(uni.piso) : '0'} cambiar={(v) => setUni({ ...uni, piso: Number(v) || null })}
                opciones={{ ...Object.fromEntries(Array.from({ length: Math.max(uni.pisos, uni.piso ?? 1) }, (_, k) => [String(k + 1), nombrePiso(k + 1)])), '0': 'Sin piso' }} />
            </Campo>
            <Campo etiqueta="Baño" grupo>
              <Pastillas etiqueta="Baño" valor={uni.bano} cambiar={(v) => setUni({ ...uni, bano: v })} opciones={{ propio: BANOS.propio, compartido: BANOS.compartido, '': 'No aplica' }} />
            </Campo>
            <Campo etiqueta="Renta habitual (opcional)" ayuda="Se propone al registrar un inquilino."><Monto valor={uni.renta} cambiar={(r) => setUni({ ...uni, renta: r })} aria-label="Renta habitual" /></Campo>
            <Campo etiqueta="¿Qué tiene?" ayuda="Aparece en el anuncio cuando esté libre." grupo><Etiquetas etiqueta="Características" opciones={CARACTERISTICAS} valor={uni.carac} cambiar={(v) => setUni({ ...uni, carac: v })} /></Campo>
            <Campo etiqueta="Notas (opcional)"><AreaTexto value={uni.notas} onChange={(e) => setUni({ ...uni, notas: e.target.value })} placeholder="Ej.: N.° de suministro de luz, tamaño, ventana a la calle" /></Campo>
            {uni.id && <button className="self-start text-sm font-semibold text-bad underline underline-offset-4" onClick={async () => {
              if (await confirmar('¿Borrar este espacio?', 'Úsalo si ya no lo alquilas. El historial se conserva.', 'Borrar'))
                if (await correr(() => D.borrarUnidad(uni.id!), 'Espacio borrado')) setUni(null)
            }}>Borrar espacio</button>}
          </div>
        )}
      </Hoja>

      <HojaNuevaPropiedad abierta={nuevaProp} cerrar={() => setNuevaProp(false)} />
      <HojaNuevoContrato abierta={alquilar !== undefined} unidadId={alquilar} cerrar={() => setAlquilar(undefined)} />
      <HojaAnuncio unidad={anuncio} cerrar={() => setAnuncio(null)} />
      <HojaInquilino id={inq} cerrar={() => setInq(null)} />
      {dialogo}
    </div>
  )
}

/** Espacios de una propiedad agrupados por piso (los sin piso, al final). */
function grupos(p: { pisos: number; unidades: D.UnidadVista[] }) {
  const g: { piso: number | null; unidades: D.UnidadVista[] }[] = Array.from({ length: p.pisos }, (_, i) => ({ piso: i + 1, unidades: p.unidades.filter((u) => u.piso === i + 1) }))
  const sinPiso = p.unidades.filter((u) => !u.piso || u.piso > p.pisos)
  if (sinPiso.length) g.push({ piso: null, unidades: sinPiso })
  return g
}

// ══ INQUILINOS ═════════════════════════════════════════════════════════════
export function Inquilinos() {
  const { datos: lista } = useDatos(() => D.listaInquilinos(), [])
  const [buscar, setBuscar] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const [ver, setVer] = useState<string | null>(null)
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const filtrados = (lista ?? []).filter((i) => !buscar || norm(`${i.nombre} ${i.unidad ?? ''} ${i.propiedad ?? ''} ${i.celular ?? ''}`).includes(norm(buscar)))
  const activos = filtrados.filter((i) => i.estado === 'activo')
  const otros = filtrados.filter((i) => i.estado !== 'activo')

  const Fila = ({ i }: { i: D.InquilinoVista }) => (
    <li>
      <button onClick={() => setVer(i.id)} className="flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-left ring-1 ring-line hover:ring-ren">
        <Avatar nombre={i.nombre} tono={i.estado === 'activo' ? 'ren' : 'gris'} />
        <span className="min-w-0 flex-1">
          <b className="block truncate text-[16px]">{i.nombre}</b>
          <span className="block truncate text-sm text-muted">{i.unidad ? `${i.unidad} · ${i.propiedad}` : 'Sin espacio'}{i.estado === 'activo' && i.dia_pago ? ` · paga el ${i.dia_pago}` : ''}</span>
        </span>
        {i.estado === 'activo' ? (i.deuda > 0 ? <Chip tono="bad">Debe {soles(i.deuda)}</Chip> : <Chip tono="ok">Al día</Chip>) : <Chip tono="neutro">Se fue</Chip>}
      </button>
    </li>
  )

  return (
    <div>
      <Titulo titulo="Inquilinos" sub={lista ? `${(lista ?? []).filter((i) => i.estado === 'activo').length} con contrato activo` : undefined}
        accion={<Boton variante="secundario" icono="mas2" onClick={() => setNuevo(true)}>Nuevo inquilino</Boton>} />
      {lista && lista.length > 4 && (
        <div className="relative mb-5">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"><Icono n="buscar" size={20} /></span>
          <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar por nombre, espacio o celular" className="pl-12" aria-label="Buscar inquilino" />
        </div>
      )}
      {lista && !lista.length ? (
        <Vacio icono="inquilinos" titulo="Aún no tienes inquilinos" texto="Registra a cada persona con su celular, cuánto paga y qué día. Orbi crea sus cobros de cada mes solo." accion={<Boton variante="secundario" icono="mas2" onClick={() => setNuevo(true)}>Registrar inquilino</Boton>} />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{activos.map((i) => <Fila key={i.id} i={i} />)}</ul>
          {otros.length > 0 && (
            <>
              <h2 className="mb-3 mt-8 text-[15px] font-bold text-muted">Inquilinos anteriores</h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{otros.map((i) => <Fila key={i.id} i={i} />)}</ul>
            </>
          )}
          {buscar && !filtrados.length && <p className="text-center text-muted">Nadie coincide con «{buscar}».</p>}
        </>
      )}
      <HojaNuevoContrato abierta={nuevo} cerrar={() => setNuevo(false)} />
      <HojaInquilino id={ver} cerrar={() => setVer(null)} />
    </div>
  )
}

// ══ GASTOS ═════════════════════════════════════════════════════════════════
export function Gastos({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: lista } = useDatos(() => D.gastosDelPeriodo(periodo), [periodo])
  const { datos: props } = useDatos(() => D.propiedadesConUnidades(), [])
  const [nuevo, setNuevo] = useState(false)
  const [g, setG] = useState({ concepto: '', categoria: 'reparacion' as keyof typeof CATEGORIAS_GASTO, propiedadId: '', fecha: hoy() })
  const [monto, setMonto] = useState<number | null>(null)
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  const total = (lista ?? []).reduce((s, x) => s + x.monto, 0)

  const abrir = () => { setG({ concepto: '', categoria: 'reparacion', propiedadId: props?.[0]?.id ?? '', fecha: periodo === hoy().slice(0, 7) ? hoy() : `${periodo}-01` }); setMonto(null); setNuevo(true) }
  return (
    <div>
      <Titulo titulo="Gastos" sub={`${soles(total)} en ${nombreMes(periodo)}`}
        accion={<div className="flex flex-wrap gap-2"><SelectorMes periodo={periodo} cambiar={setPeriodo} /><Boton variante="secundario" icono="mas2" onClick={abrir}>Nuevo gasto</Boton></div>} />
      {lista && !lista.length ? (
        <Vacio icono="gastos" titulo={`Sin gastos en ${nombreMes(periodo)}`} texto="Anota reparaciones, arbitrios o limpieza para saber cuánto te queda de verdad." accion={<Boton variante="secundario" icono="mas2" onClick={abrir}>Anotar gasto</Boton>} />
      ) : (
        <ul className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
          {lista?.map((x, i) => (
            <li key={x.id} className={`flex items-center gap-3 px-4 py-3.5 ${i ? 'border-t border-line' : ''}`}>
              <span className="w-14 shrink-0 text-center text-sm font-bold text-muted">{fechaCorta(x.fecha)}</span>
              <span className="min-w-0 flex-1"><b className="block truncate">{x.concepto}</b><span className="text-sm text-muted">{CATEGORIAS_GASTO[x.categoria] ?? x.categoria}{x.propiedad ? ` · ${x.propiedad}` : ''}</span></span>
              <b className="num">{soles(x.monto)}</b>
              <Boton tam="sm" variante="fantasma" icono="borrar" aria-label={`Borrar ${x.concepto}`} onClick={async () => {
                if (await confirmar('¿Borrar este gasto?', `${x.concepto} · ${soles(x.monto)}`, 'Borrar')) correr(() => D.borrarGasto(x.id), 'Gasto borrado')
              }} />
            </li>
          ))}
        </ul>
      )}
      <Hoja abierta={nuevo} cerrar={() => setNuevo(false)} titulo="Nuevo gasto"
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          if (!g.concepto.trim()) throw new Error('¿En qué gastaste? Escribe el concepto.')
          if (!monto) throw new Error('Escribe el monto.')
          await D.guardarGasto({ ...g, concepto: g.concepto.trim(), monto, propiedadId: g.propiedadId || null }); setNuevo(false)
        }, 'Gasto anotado')}>Guardar gasto</Boton>}>
        <div className="flex flex-col gap-5">
          <Campo etiqueta="¿En qué gastaste?"><Entrada value={g.concepto} onChange={(e) => setG({ ...g, concepto: e.target.value })} placeholder="Ej.: gasfitero, pintura, arbitrios" /></Campo>
          <Campo etiqueta="Monto"><Monto valor={monto} cambiar={setMonto} aria-label="Monto del gasto" /></Campo>
          <Campo etiqueta="Tipo" grupo><Pastillas etiqueta="Tipo de gasto" opciones={CATEGORIAS_GASTO} valor={g.categoria} cambiar={(v) => setG({ ...g, categoria: v })} /></Campo>
          {!!props?.length && (
            <Campo etiqueta="¿De qué propiedad?">
              <Seleccion value={g.propiedadId} onChange={(e) => setG({ ...g, propiedadId: e.target.value })}>
                <option value="">General</option>{props.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </Seleccion>
            </Campo>
          )}
          <Campo etiqueta="Fecha"><Entrada type="date" value={g.fecha} max={hoy()} onChange={(e) => setG({ ...g, fecha: e.target.value })} /></Campo>
        </div>
      </Hoja>
      {dialogo}
    </div>
  )
}
