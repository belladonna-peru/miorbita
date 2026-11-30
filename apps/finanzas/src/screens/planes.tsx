import { useEffect, useState } from 'react'
import { Boton, Campo, Chip, Entrada, Hoja, Monto, Pastillas, Seleccion, SelectorMes, Titulo, Vacio, fechaCorta, fechaLarga, hoy, periodoActual, soles, useAccion, useConfirmar } from '@miorbita/ui'
import * as D from '../db/datos'
import { useDatos } from '../lib/app'
import { ElegirCuenta } from '../components/anotar'
import { Barra, Caja } from '../components/piezas'

// ══ METAS ═════════════════════════════════════════════════════════════════
const EMOJIS = ['🎯', '🏠', '🚗', '✈️', '🎓', '💍', '👶', '🛟', '💻', '🏍️', '🎄', '🐶']

export function Metas() {
  const { datos: metas } = useDatos(() => D.listaMetas(), [])
  const [nueva, setNueva] = useState(false)
  const [mover, setMover] = useState<{ m: D.MetaVista; retirar: boolean } | null>(null)
  const { correr } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  return (
    <div>
      <Titulo titulo="Metas de ahorro" sub="Separa la plata para lo que quieres: Orbi te dice cuánto guardar cada mes." accion={<Boton variante="secundario" icono="mas2" onClick={() => setNueva(true)}>Nueva meta</Boton>} />
      {metas && !metas.length ? (
        <Vacio icono="meta" titulo="¿Para qué quieres ahorrar?" texto="Un viaje, la moto, un fondo para emergencias… Ponle un monto y una fecha, y vamos juntando." accion={<Boton variante="suave" icono="mas2" onClick={() => setNueva(true)}>Crear mi primera meta</Boton>} />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(metas ?? []).map((m) => (
            <li key={m.id}>
              <Caja className="flex h-full flex-col gap-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-app-tint text-2xl" aria-hidden>{m.emoji}</span>
                  <div className="min-w-0 flex-1"><b className="block truncate text-[16px]">{m.nombre}</b><span className="text-[13px] text-muted">{m.fecha_objetivo ? `Para el ${fechaLarga(m.fecha_objetivo)}` : 'Sin fecha'}</span></div>
                  {m.cumplida && <Chip tono="ok">¡Lograda!</Chip>}
                </div>
                <div>
                  <p className="num font-display text-2xl font-bold">{soles(m.ahorrado)} <span className="text-[15px] font-semibold text-muted">de {soles(m.objetivo)}</span></p>
                  <div className="mt-2"><Barra valor={m.ahorrado} total={m.objetivo} etiqueta={`Avance de ${m.nombre}`} invertir /></div>
                </div>
                {!m.cumplida && m.porMes != null && <p className="rounded-2xl bg-paper p-3 text-[14px]">Guarda <b className="num">{soles(m.porMes)}</b> al mes (o <b className="num">{soles(m.porSemana ?? 0)}</b> a la semana) y llegas a tiempo.</p>}
                <div className="mt-auto flex flex-wrap gap-2">
                  <Boton tam="sm" variante="secundario" icono="mas2" onClick={() => setMover({ m, retirar: false })}>Guardar plata</Boton>
                  <Boton tam="sm" variante="fantasma" disabled={m.ahorrado <= 0} onClick={() => setMover({ m, retirar: true })}>Sacar</Boton>
                  <Boton tam="sm" variante="fantasma" icono="borrar" aria-label={`Borrar meta ${m.nombre}`} onClick={async () => {
                    if (await confirmar(`¿Borrar «${m.nombre}»?`, 'Solo se puede borrar si ya no tiene plata guardada.', 'Borrar')) correr(() => D.borrarMeta(m.id), 'Meta borrada')
                  }} />
                </div>
              </Caja>
            </li>
          ))}
        </ul>
      )}
      <HojaMeta abierta={nueva} cerrar={() => setNueva(false)} />
      <HojaMover d={mover} cerrar={() => setMover(null)} />
      {dialogo}
    </div>
  )
}

function HojaMeta({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const [f, setF] = useState({ nombre: '', emoji: '🎯', objetivo: null as number | null, fecha: '' })
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (abierta) setF({ nombre: '', emoji: '🎯', objetivo: null, fecha: '' }) }, [abierta])
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Nueva meta" pie={<Boton variante="secundario" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      await D.crearMeta({ nombre: f.nombre, emoji: f.emoji, objetivo: f.objetivo ?? 0, fechaObjetivo: f.fecha || null }); cerrar()
    }, 'Meta creada')}>Crear meta</Boton>}>
      <div className="flex flex-col gap-5">
        <Campo etiqueta="¿Para qué ahorras?"><Entrada value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej.: Viaje a Cusco" /></Campo>
        <Campo etiqueta="Ícono" grupo>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Ícono">
            {EMOJIS.map((e) => <button type="button" key={e} role="radio" aria-checked={f.emoji === e} aria-label={e} onClick={() => setF({ ...f, emoji: e })}
              className={`grid h-12 w-12 place-items-center rounded-2xl border-2 text-2xl ${f.emoji === e ? 'border-app bg-app-tint' : 'border-line bg-white'}`}>{e}</button>)}
          </div>
        </Campo>
        <Campo etiqueta="¿Cuánto quieres juntar?"><Monto valor={f.objetivo} cambiar={(objetivo) => setF({ ...f, objetivo })} /></Campo>
        <Campo etiqueta="¿Para cuándo? (opcional)"><Entrada type="date" min={hoy()} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} /></Campo>
      </div>
    </Hoja>
  )
}

function HojaMover({ d, cerrar }: { d: { m: D.MetaVista; retirar: boolean } | null; cerrar: () => void }) {
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [d])
  const [monto, setMonto] = useState<number | null>(null)
  const [cuentaId, setCuentaId] = useState<string | null>(null)
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (d) { setMonto(d.retirar ? null : d.m.porMes); setCuentaId(null) } }, [d])
  const opciones = (cuentas ?? []).filter((c) => c.tipo !== 'tarjeta' && !c.es_meta)
  return (
    <Hoja abierta={!!d} cerrar={cerrar} titulo={d?.retirar ? `Sacar de «${d.m.nombre}»` : `Guardar para «${d?.m.nombre}»`} sub={d ? `Llevas ${soles(d.m.ahorrado)}` : undefined}
      pie={<Boton variante="secundario" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
        if (!monto) throw new Error('Escribe cuánto.'); if (!cuentaId) throw new Error('Elige la cuenta.')
        if (d!.retirar && monto > d!.m.ahorrado) throw new Error('Es más de lo que tienes guardado.')
        await D.moverMeta(d!.m.id, { monto, cuentaId, retirar: d!.retirar }); cerrar()
      }, d?.retirar ? 'Plata retirada' : d && monto && d.m.ahorrado + monto >= d.m.objetivo ? '¡Lograste tu meta! 🎉' : '¡Bien! Un paso más cerca')}>Guardar</Boton>}>
      <div className="flex flex-col gap-5">
        <Campo etiqueta="¿Cuánto?"><Monto valor={monto} cambiar={setMonto} className="h-16 text-2xl" /></Campo>
        <Campo etiqueta={d?.retirar ? '¿A qué cuenta va?' : '¿De qué cuenta sale?'} grupo><ElegirCuenta cuentas={opciones} valor={cuentaId} cambiar={setCuentaId} etiqueta="Cuenta" /></Campo>
      </div>
    </Hoja>
  )
}

// ══ PRESUPUESTO ═══════════════════════════════════════════════════════════
export function Presupuesto({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: cats } = useDatos(() => D.gastoPorCategoria(periodo), [periodo])
  const { datos: todas } = useDatos(() => D.listaCategorias('gasto'), [])
  const { datos: mes } = useDatos(() => D.resumenMes(periodo), [periodo])
  const [editar, setEditar] = useState<{ id: string; nombre: string; emoji: string; presupuesto: number | null } | null>(null)
  const gastos = new Map((cats ?? []).map((c) => [c.id, c.monto]))
  const filas = (todas ?? []).map((c) => ({ ...c, gastado: gastos.get(c.id) ?? 0 })).sort((a, b) => (b.presupuesto ? 1 : 0) - (a.presupuesto ? 1 : 0) || b.gastado - a.gastado)
  const totalP = filas.reduce((s, c) => s + (c.presupuesto ?? 0), 0)
  const totalG = filas.filter((c) => c.presupuesto).reduce((s, c) => s + c.gastado, 0)
  return (
    <div>
      <Titulo titulo="Presupuesto" sub="Ponle un tope a cada cosa. Te avisamos al 80% y si te pasas." accion={<SelectorMes periodo={periodo} cambiar={setPeriodo} />} />
      <Caja className="mb-5">
        {totalP ? (
          <>
            <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
              <p className="text-[15px]">Gastaste <b className="num">{soles(totalG)}</b> de <b className="num">{soles(totalP)}</b> presupuestado</p>
              {mes && mes.ingresos > 0 && <p className={`text-[14px] ${totalP > mes.ingresos ? 'font-semibold text-bad' : 'text-muted'}`}>{totalP > mes.ingresos ? `Tu presupuesto supera tus ingresos (${soles(mes.ingresos)})` : `Es el ${Math.round((totalP / mes.ingresos) * 100)}% de lo que entró`}</p>}
            </div>
            <Barra valor={totalG} total={totalP} etiqueta="Presupuesto total" />
          </>
        ) : <p className="text-[15px] text-muted">Toca una categoría para ponerle un tope mensual. Un buen inicio: la regla 50/30/20 — 50% necesidades, 30% gustos y 20% ahorro.</p>}
      </Caja>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {filas.map((c) => (
          <li key={c.id}>
            <button onClick={() => setEditar(c)} className="flex w-full flex-col gap-2 rounded-[22px] bg-white p-4 text-left ring-1 ring-line hover:ring-black/15">
              <span className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-[15px] font-semibold"><span aria-hidden>{c.emoji}</span> {c.nombre}</span>
                <span className="num shrink-0 text-[14px]"><b>{soles(c.gastado)}</b>{c.presupuesto ? <span className="text-muted"> / {soles(c.presupuesto)}</span> : <span className="text-app-ink"> · poner tope</span>}</span>
              </span>
              {c.presupuesto ? <Barra valor={c.gastado} total={c.presupuesto} etiqueta={`Presupuesto de ${c.nombre}`} /> : null}
            </button>
          </li>
        ))}
      </ul>
      <HojaTope c={editar} cerrar={() => setEditar(null)} />
    </div>
  )
}

function HojaTope({ c, cerrar }: { c: { id: string; nombre: string; emoji: string; presupuesto: number | null } | null; cerrar: () => void }) {
  const [monto, setMonto] = useState<number | null>(null)
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (c) setMonto(c.presupuesto) }, [c])
  return (
    <Hoja abierta={!!c} cerrar={cerrar} titulo={`${c?.emoji} ${c?.nombre}`} sub="¿Cuánto como máximo al mes?"
      pie={<div className="flex gap-2">
        {c?.presupuesto && <Boton variante="fantasma" disabled={ocupado} onClick={() => correr(async () => { await D.ponerPresupuesto(c.id, null); cerrar() }, 'Tope quitado')}>Quitar tope</Boton>}
        <Boton variante="secundario" className="flex-1" cargando={ocupado} onClick={() => correr(async () => { await D.ponerPresupuesto(c!.id, monto || null); cerrar() }, 'Presupuesto guardado')}>Guardar</Boton>
      </div>}>
      <Campo etiqueta="Tope mensual"><Monto valor={monto} cambiar={setMonto} className="h-16 text-2xl" /></Campo>
    </Hoja>
  )
}

// ══ FIJOS ═════════════════════════════════════════════════════════════════
export function Fijos({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: fijos } = useDatos(() => D.estadoFijos(periodo), [periodo])
  const [editar, setEditar] = useState<D.FijoVista | 'nuevo' | null>(null)
  const [pagar, setPagar] = useState<D.FijoVista | null>(null)
  const gastos = (fijos ?? []).filter((f) => f.tipo === 'gasto')
  const ingresos = (fijos ?? []).filter((f) => f.tipo === 'ingreso')
  const pendiente = gastos.filter((f) => !f.pagado).reduce((s, f) => s + f.monto, 0)
  const actual = periodo === periodoActual()

  const lista = (l: D.FijoVista[], titulo: string) => !!l.length && (
    <section aria-label={titulo}>
      <h2 className="mb-2 font-display text-lg font-bold">{titulo}</h2>
      <ul className="flex flex-col gap-2">
        {l.map((f) => {
          const vencido = !f.pagado && actual && f.vence < hoy()
          return (
            <li key={f.id} className="flex flex-wrap items-center gap-3 rounded-[22px] bg-white p-4 ring-1 ring-line">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-paper text-xl" aria-hidden>{f.emoji ?? '📌'}</span>
              <button onClick={() => setEditar(f)} className="min-w-0 flex-1 text-left">
                <b className="block truncate text-[15px]">{f.nombre}</b>
                <span className="text-[13px] text-muted">Día {f.dia} · {fechaCorta(f.vence)}{f.cuenta ? ` · ${f.cuenta}` : ''}</span>
              </button>
              <b className="num text-[15px]">{soles(f.pagado ? f.pagado_monto ?? f.monto : f.monto)}</b>
              {f.pagado ? <Chip tono="ok">{f.tipo === 'gasto' ? 'Pagado' : 'Cobrado'}</Chip>
                : <Boton tam="sm" variante={vencido ? 'secundario' : 'suave'} icono="check" onClick={() => setPagar(f)}>{f.tipo === 'gasto' ? (vencido ? 'Pagar (vencido)' : 'Pagar') : 'Cobré'}</Boton>}
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <div>
      <Titulo titulo="Pagos fijos" sub={gastos.length ? `Te falta pagar ${soles(pendiente)} este mes.` : 'Luz, agua, internet, alquiler, el sueldo… lo que se repite cada mes.'}
        accion={<div className="flex flex-wrap gap-2"><SelectorMes periodo={periodo} cambiar={setPeriodo} /><Boton variante="secundario" icono="mas2" onClick={() => setEditar('nuevo')}>Nuevo fijo</Boton></div>} />
      {fijos && !fijos.length ? (
        <Vacio icono="repetir" titulo="Sin pagos fijos" texto="Agrégalos una vez y cada mes te recordamos. Al pagarlos, se anotan solos." accion={<Boton variante="suave" icono="mas2" onClick={() => setEditar('nuevo')}>Agregar el primero</Boton>} />
      ) : <div className="flex flex-col gap-6">{lista(gastos, 'Lo que pagas')}{lista(ingresos, 'Lo que te entra')}</div>}
      <HojaFijo f={editar} cerrar={() => setEditar(null)} />
      <HojaPagarFijo f={pagar} cerrar={() => setPagar(null)} />
    </div>
  )
}

function HojaFijo({ f, cerrar }: { f: D.FijoVista | 'nuevo' | null; cerrar: () => void }) {
  const { datos: cats } = useDatos(() => D.listaCategorias(), [])
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [])
  const fijo = f && f !== 'nuevo' ? f : null
  const [v, setV] = useState({ nombre: '', tipo: 'gasto', monto: null as number | null, dia: '', categoriaId: '', cuentaId: '' })
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  useEffect(() => {
    if (!f) return
    setV(fijo ? { nombre: fijo.nombre, tipo: fijo.tipo, monto: fijo.monto, dia: String(fijo.dia), categoriaId: fijo.categoria_id ?? '', cuentaId: fijo.cuenta_id ?? '' }
      : { nombre: '', tipo: 'gasto', monto: null, dia: '', categoriaId: '', cuentaId: '' })
  }, [f]) // eslint-disable-line react-hooks/exhaustive-deps
  // Sugiere la categoría por el nombre ("Luz" → Servicios).
  useEffect(() => {
    if (fijo || v.categoriaId || !v.nombre.trim() || !cats) return
    const t = v.nombre.toLowerCase()
    const c = cats.find((c) => c.tipo === v.tipo && (c.palabras ?? '').split(',').some((p) => p && t.includes(p)))
    if (c) setV((x) => ({ ...x, categoriaId: c.id }))
  }, [v.nombre]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Hoja abierta={!!f} cerrar={cerrar} titulo={fijo ? 'Editar fijo' : 'Nuevo pago fijo'}
      pie={<div className="flex gap-2">
        {fijo && <Boton variante="peligro" icono="borrar" aria-label="Borrar fijo" onClick={async () => { if (await confirmar(`¿Borrar «${fijo.nombre}»?`, 'Los pagos que ya anotaste se quedan.', 'Borrar')) correr(async () => { await D.borrarFijo(fijo.id); cerrar() }, 'Fijo borrado') }} />}
        <Boton variante="secundario" className="flex-1" cargando={ocupado} onClick={() => correr(async () => {
          const dia = Number(v.dia); if (!(dia >= 1 && dia <= 31)) throw new Error('¿Qué día del mes? Escribe un número del 1 al 31.')
          await D.guardarFijo({ id: fijo?.id, nombre: v.nombre, tipo: v.tipo, monto: v.monto ?? 0, dia, categoriaId: v.categoriaId || null, cuentaId: v.cuentaId || null }); cerrar()
        }, 'Fijo guardado')}>Guardar</Boton>
      </div>}>
      <div className="flex flex-col gap-5">
        <Pastillas etiqueta="Tipo" opciones={{ gasto: 'Lo pago', ingreso: 'Me entra' }} valor={v.tipo} cambiar={(tipo) => setV({ ...v, tipo, categoriaId: '' })} />
        <Campo etiqueta="Nombre"><Entrada value={v.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} placeholder={v.tipo === 'gasto' ? 'Ej.: Internet Movistar' : 'Ej.: Sueldo'} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Monto de cada mes" ayuda="Si varía, pon un aproximado."><Monto valor={v.monto} cambiar={(monto) => setV({ ...v, monto })} /></Campo>
          <Campo etiqueta="Día del mes"><Entrada inputMode="numeric" value={v.dia} onChange={(e) => setV({ ...v, dia: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="15" /></Campo>
        </div>
        <Campo etiqueta="Categoría"><Seleccion value={v.categoriaId} onChange={(e) => setV({ ...v, categoriaId: e.target.value })}>
          <option value="">Elegir…</option>{(cats ?? []).filter((c) => c.tipo === v.tipo).map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.nombre}</option>)}
        </Seleccion></Campo>
        <Campo etiqueta="Cuenta habitual (opcional)"><Seleccion value={v.cuentaId} onChange={(e) => setV({ ...v, cuentaId: e.target.value })}>
          <option value="">Elegir al pagar</option>{(cuentas ?? []).filter((c) => !c.es_meta).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </Seleccion></Campo>
      </div>
      {dialogo}
    </Hoja>
  )
}

function HojaPagarFijo({ f, cerrar }: { f: D.FijoVista | null; cerrar: () => void }) {
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [f])
  const [monto, setMonto] = useState<number | null>(null)
  const [cuentaId, setCuentaId] = useState<string | null>(null)
  const [fecha, setFecha] = useState(hoy())
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (f) { setMonto(f.monto); setCuentaId(f.cuenta_id); setFecha(hoy()) } }, [f])
  const ingreso = f?.tipo === 'ingreso'
  return (
    <Hoja abierta={!!f} cerrar={cerrar} titulo={`${f?.emoji ?? ''} ${f?.nombre ?? ''}`} sub={ingreso ? 'Anotar que lo cobraste' : 'Anotar que lo pagaste'}
      pie={<Boton variante="secundario" className="w-full" tam="lg" cargando={ocupado} onClick={() => correr(async () => {
        if (!monto) throw new Error('Escribe el monto.'); if (!cuentaId) throw new Error('Elige la cuenta.')
        await D.pagarFijo(f!.id, { monto, cuentaId, fecha }); cerrar()
      }, ingreso ? 'Cobro anotado' : 'Pago anotado')}>{ingreso ? 'Lo cobré' : 'Lo pagué'}</Boton>}>
      <div className="flex flex-col gap-5">
        <Campo etiqueta="¿Cuánto fue este mes?"><Monto valor={monto} cambiar={setMonto} className="h-16 text-2xl" /></Campo>
        <Campo etiqueta={ingreso ? '¿A qué cuenta entró?' : '¿Con qué pagaste?'} grupo>
          <ElegirCuenta cuentas={(cuentas ?? []).filter((c) => !c.es_meta && (!ingreso || c.tipo !== 'tarjeta'))} valor={cuentaId} cambiar={setCuentaId} etiqueta="Cuenta" />
        </Campo>
        <Campo etiqueta="Fecha"><Entrada type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} /></Campo>
      </div>
    </Hoja>
  )
}
