import { useEffect, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { Boton, Campo, Chip, Entrada, Hoja, Monto, Pastillas, Seleccion, useAccion, useConfirmar } from './ui'
import { Icono, type NombreIcono } from './iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { CONCEPTOS, METODOS, Mayus, diasEntre, fechaCorta, fechaLarga, hoy, lista, nombreMes, soles } from '../lib/formato'
import { enlaceWhatsApp, mensajeRecibo, mensajeRecordatorio } from '../lib/whatsapp'
import { abrirAfuera, enAndroid } from '../lib/plataforma'

export const ICONO_CONCEPTO: Record<string, NombreIcono> = { renta: 'espacios', agua: 'agua', luz: 'luz', internet: 'internet', garantia: 'candado', otro: 'recibo' }

/** Estado de un cobro en palabras: pagado, falta, vence en N días, vencido hace N días. */
export function EstadoCobro({ c, hoyDia = hoy() }: { c: { saldo: number; pagado: number; vence: string }; hoyDia?: string }) {
  if (c.saldo <= 0) return <Chip tono="ok"><Icono n="check" size={14} />Pagado</Chip>
  const d = diasEntre(hoyDia, c.vence)
  if (d < 0) return <Chip tono="bad">Vencido hace {-d} {-d === 1 ? 'día' : 'días'}</Chip>
  if (c.pagado > 0) return <Chip tono="warn">Falta {soles(c.saldo)}</Chip>
  if (d === 0) return <Chip tono="warn">Vence hoy</Chip>
  if (d <= 5) return <Chip tono="warn">Vence en {d} {d === 1 ? 'día' : 'días'}</Chip>
  return <Chip tono="neutro">Vence el {fechaCorta(c.vence)}</Chip>
}

/** Imprime un documento (recibo o contrato) sin mostrar el resto de la app. */
export function useImprimir() {
  const [doc, setDoc] = useState<React.ReactNode>(null)
  const imprimir = (n: React.ReactNode) => {
    flushSync(() => setDoc(n))
    window.print()
  }
  const destino = typeof document !== 'undefined' ? document.getElementById('imprimible') : null
  return { imprimir, portal: destino && doc ? createPortal(doc, destino) : null, puede: !enAndroid() }
}

export function ReciboDoc({ firma, numero, inquilino, espacio, concepto, periodo, monto, fecha, metodo, saldo }: {
  firma: string; numero: string; inquilino: string; espacio: string; concepto: string; periodo: string; monto: number; fecha: string; metodo: string; saldo: number
}) {
  return (
    <div style={{ fontFamily: 'Inter Variable, system-ui, sans-serif', color: '#1c1917', maxWidth: 560 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #f97316', paddingBottom: 12 }}>
        <div><div style={{ fontSize: 22, fontWeight: 800 }}>Recibo de alquiler</div><div style={{ color: '#6b625b' }}>{firma}</div></div>
        <div style={{ textAlign: 'right' }}><div style={{ fontSize: 13, color: '#6b625b' }}>N.°</div><div style={{ fontSize: 22, fontWeight: 800 }}>{numero}</div></div>
      </div>
      <p style={{ fontSize: 16, lineHeight: 1.7, marginTop: 18 }}>
        Recibí de <b>{inquilino}</b> la suma de <b>{soles(monto)}</b> por concepto de <b>{(CONCEPTOS[concepto] ?? concepto).toLowerCase()}</b> correspondiente
        a <b>{nombreMes(periodo, true)}</b>, del espacio <b>{espacio}</b>.
      </p>
      <table style={{ width: '100%', fontSize: 15, marginTop: 10, borderCollapse: 'collapse' }}>
        <tbody>
          <tr><td style={{ padding: '6px 0', color: '#6b625b' }}>Fecha de pago</td><td style={{ textAlign: 'right' }}>{fechaLarga(fecha)}</td></tr>
          <tr><td style={{ padding: '6px 0', color: '#6b625b' }}>Forma de pago</td><td style={{ textAlign: 'right' }}>{METODOS[metodo] ?? metodo}</td></tr>
          <tr><td style={{ padding: '6px 0', color: '#6b625b' }}>Saldo pendiente</td><td style={{ textAlign: 'right' }}>{saldo > 0 ? soles(saldo) : 'Pagado por completo'}</td></tr>
        </tbody>
      </table>
      <div style={{ marginTop: 64, display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ borderTop: '1px solid #1c1917', paddingTop: 6, width: 240, textAlign: 'center', fontSize: 14 }}>{firma}</div>
      </div>
      <p style={{ marginTop: 32, fontSize: 11, color: '#9a8f86' }}>Hecho con Orbi Rentas · MiÓrbita</p>
    </div>
  )
}

/** Detalle de un cobro: sus pagos, registrar un pago nuevo y enviar el recibo. */
export function HojaCobro({ cargoId, cerrar }: { cargoId: string | null; cerrar: () => void }) {
  const { datos: c } = useDatos(() => (cargoId ? D.obtenerCargo(cargoId) : Promise.resolve(null)), [cargoId])
  const { datos: pagos } = useDatos(() => (cargoId ? D.pagosDeCargo(cargoId) : Promise.resolve([])), [cargoId])
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [monto, setMonto] = useState<number | null>(null)
  const [fecha, setFecha] = useState(hoy())
  const [metodo, setMetodo] = useState<keyof typeof METODOS>('efectivo')
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  const { imprimir, portal, puede } = useImprimir()

  useEffect(() => { if (c) setMonto(c.saldo > 0 ? c.saldo : null) }, [c?.id, c?.saldo]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setFecha(hoy()); setMetodo('efectivo') }, [cargoId])

  const firma = perfil?.firma || perfil?.nombre || 'El propietario'
  const espacio = c ? `${c.unidad} · ${c.propiedad}` : ''
  const reciboDe = (p: D.PagoVista, saldoTras: number) => ({
    firma, numero: String(p.numero).padStart(5, '0'), inquilino: c!.inquilino, espacio, concepto: c!.concepto, periodo: c!.periodo,
    monto: p.monto, fecha: p.fecha, metodo: METODOS[p.metodo] ?? p.metodo, saldo: saldoTras,
  })

  const pagar = () => correr(async () => {
    if (!c || !monto) throw new Error('Escribe cuánto te pagó.')
    await D.registrarPago({ cargoId: c.id, monto, fecha, metodo })
  }, 'Pago registrado')

  // Saldo después de cada pago (para el recibo de ese pago).
  let acumulado = 0
  const conSaldo = (pagos ?? []).map((p) => { acumulado += p.monto; return { p, saldo: (c?.monto ?? 0) - acumulado } })

  return (
    <Hoja abierta={!!cargoId} cerrar={cerrar} titulo={c ? `${CONCEPTOS[c.concepto]} de ${nombreMes(c.periodo)}` : 'Cobro'}
      sub={c ? `${c.inquilino} · ${espacio}` : undefined}
      pie={c && c.saldo > 0 ? <Boton variante="secundario" tam="lg" className="w-full" icono="check" cargando={ocupado} onClick={pagar}>Registrar pago de {monto ? soles(monto) : '…'}</Boton> : undefined}>
      {c && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-3 gap-2 rounded-3xl bg-white p-4 ring-1 ring-line">
            <div><span className="text-sm text-muted">Total</span><b className="num block text-lg">{soles(c.monto)}</b></div>
            <div><span className="text-sm text-muted">Pagado</span><b className="num block text-lg text-ok">{soles(c.pagado)}</b></div>
            <div><span className="text-sm text-muted">Falta</span><b className={`num block text-lg ${c.saldo > 0 ? 'text-bad' : ''}`}>{soles(c.saldo)}</b></div>
            <div className="col-span-3 flex flex-wrap items-center gap-2 border-t border-line pt-3"><EstadoCobro c={c} /><span className="text-sm text-muted">Vence el {fechaLarga(c.vence)}</span></div>
            {c.detalle && <p className="col-span-3 text-sm text-muted">{c.detalle}</p>}
          </div>

          {c.saldo > 0 && (
            <section className="flex flex-col gap-4">
              <h3 className="font-display text-lg font-bold">Registrar un pago</h3>
              <Campo etiqueta="¿Cuánto te pagó?" ayuda={monto && monto < c.saldo ? `Pago parcial: quedará pendiente ${soles(c.saldo - monto)}` : 'Si pagó una parte, escribe solo esa parte.'}>
                <Monto valor={monto} cambiar={setMonto} aria-label="Monto pagado" />
              </Campo>
              <Campo etiqueta="¿Cómo pagó?" grupo><Pastillas etiqueta="Forma de pago" opciones={METODOS} valor={metodo} cambiar={setMetodo} /></Campo>
              <Campo etiqueta="Fecha del pago"><Entrada type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} /></Campo>
            </section>
          )}

          {conSaldo.length > 0 && (
            <section>
              <h3 className="mb-2 font-display text-lg font-bold">Pagos recibidos</h3>
              <ul className="flex flex-col gap-2">
                {conSaldo.map(({ p, saldo }) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-ok-tint text-ok"><Icono n="check" size={18} /></span>
                    <div className="min-w-0 flex-1">
                      <b className="num block">{soles(p.monto)}</b>
                      <span className="text-sm text-muted">{fechaLarga(p.fecha)} · {METODOS[p.metodo]} · Recibo {String(p.numero).padStart(5, '0')}</span>
                    </div>
                    <div className="flex gap-1">
                      <Boton tam="sm" variante="suave" icono="whatsapp" onClick={() => abrirAfuera(enlaceWhatsApp(c.celular, mensajeRecibo(reciboDe(p, saldo))))}>Recibo</Boton>
                      {puede && <Boton tam="sm" variante="fantasma" icono="imprimir" aria-label="Imprimir recibo" onClick={() => imprimir(<ReciboDoc {...reciboDe(p, saldo)} metodo={p.metodo} />)} />}
                      <Boton tam="sm" variante="fantasma" icono="borrar" aria-label="Anular pago" onClick={async () => {
                        if (await confirmar('¿Anular este pago?', `Se quitará el pago de ${soles(p.monto)} del ${fechaLarga(p.fecha)} y volverá a figurar como pendiente.`, 'Anular pago'))
                          correr(() => D.borrarPago(p.id), 'Pago anulado')
                      }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {conSaldo.length === 0 && (
            <button className="self-start text-sm font-semibold text-bad underline underline-offset-4" onClick={async () => {
              if (await confirmar('¿Borrar este cobro?', 'Úsalo solo si lo agregaste por error. Las rentas se vuelven a crear solas cada mes mientras el contrato esté activo.', 'Borrar cobro'))
                if (await correr(() => D.borrarCargo(c.id), 'Cobro borrado')) cerrar()
            }}>Borrar este cobro</button>
          )}
        </div>
      )}
      {dialogo}
      {portal}
    </Hoja>
  )
}

/** Cobrar a un inquilino que debe varios meses: elige qué pagar. */
export function HojaDeudor({ deudor, cerrar, abrirCobro }: { deudor: Awaited<ReturnType<typeof D.deudores>>[number] | null; cerrar: () => void; abrirCobro: (id: string) => void }) {
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const firma = perfil?.firma || perfil?.nombre || 'tu arrendador'
  const avisarWsp = () => deudor && abrirAfuera(enlaceWhatsApp(deudor.celular,
    mensajeRecordatorio(deudor.inquilino, firma, deudor.cargos.map((c) => ({ concepto: c.concepto, periodo: c.periodo, saldo: c.saldo, vence: c.vence })), hoy())))
  return (
    <Hoja abierta={!!deudor} cerrar={cerrar} titulo={deudor?.inquilino ?? ''} sub={deudor ? [...deudor.espacios].join(' · ') : undefined}
      pie={<Boton variante="suave" tam="lg" className="w-full" icono="whatsapp" onClick={avisarWsp}>Recordarle por WhatsApp</Boton>}>
      {deudor && (
        <div className="flex flex-col gap-3">
          <div className="rounded-3xl bg-white p-4 ring-1 ring-line">
            <span className="text-sm text-muted">Debe en total</span>
            <b className="num block font-display text-3xl">{soles(deudor.total)}</b>
          </div>
          <p className="text-[15px] font-semibold">Toca un cobro para registrar su pago:</p>
          <ul className="flex flex-col gap-2">
            {deudor.cargos.map((c) => (
              <li key={c.id}>
                <button onClick={() => abrirCobro(c.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-line hover:ring-ren">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-ren-tint text-ren"><Icono n={ICONO_CONCEPTO[c.concepto] ?? 'recibo'} size={19} /></span>
                  <span className="min-w-0 flex-1"><b className="block">{CONCEPTOS[c.concepto]} de {nombreMes(c.periodo)}</b><EstadoCobro c={c} /></span>
                  <b className="num">{soles(c.saldo)}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Hoja>
  )
}

/** Agregar agua, luz o internet del mes: repartir un recibo o poner el monto de cada uno. */
export function HojaServicios({ abierta, cerrar, periodo }: { abierta: boolean; cerrar: () => void; periodo: string }) {
  const { datos: activos } = useDatos(() => D.contratosActivos(), [])
  const [concepto, setConcepto] = useState<'agua' | 'luz' | 'internet' | 'otro'>('agua')
  const [modo, setModo] = useState<'repartir' | 'cada'>('repartir')
  const [total, setTotal] = useState<number | null>(null)
  const [elegidos, setElegidos] = useState<Set<string>>(new Set())
  const [montos, setMontos] = useState<Record<string, number | null>>({})
  const [detalle, setDetalle] = useState('')
  const { correr, ocupado } = useAccion()

  useEffect(() => { if (abierta && activos) { setMontos({}); setTotal(null); setDetalle('') } }, [abierta, activos])
  // Por defecto entran todos, menos quienes tienen ese servicio incluido en su renta.
  useEffect(() => { if (abierta && activos) setElegidos(new Set(activos.filter((a) => !lista(a.incluye).includes(concepto)).map((a) => a.id))) }, [abierta, activos, concepto])
  const n = elegidos.size
  const parte = total && n ? Math.floor(total / n) : 0

  const guardar = () => correr(async () => {
    if (modo === 'repartir') {
      if (!total) throw new Error('Escribe el total del recibo.')
      await D.repartirServicio({ concepto, periodo, total, contratoIds: [...elegidos], detalle: detalle || null })
    } else {
      const lista = Object.entries(montos).filter(([, m]) => m && m > 0)
      if (!lista.length) throw new Error('Escribe al menos un monto.')
      for (const [contratoId, m] of lista) await D.agregarCargo({ contratoId, periodo, concepto, monto: m!, detalle: detalle || null })
    }
    cerrar()
  }, 'Cobros agregados')

  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Agregar servicios" sub={`Se cobrarán en ${nombreMes(periodo, true)}`}
      pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={guardar} disabled={!activos?.length}>Agregar cobros</Boton>}>
      {!activos?.length ? <p className="text-muted">Primero registra un inquilino con su contrato.</p> : (
        <div className="flex flex-col gap-5">
          <Campo etiqueta="¿Qué servicio?" grupo><Pastillas etiqueta="Servicio" opciones={{ agua: 'Agua', luz: 'Luz', internet: 'Internet', otro: 'Otro' }} valor={concepto} cambiar={setConcepto} /></Campo>
          <Campo etiqueta="¿Cómo lo cobras?" grupo>
            <Pastillas etiqueta="Forma de cobro" opciones={{ repartir: 'Repartir un recibo', cada: 'Monto por inquilino' }} valor={modo} cambiar={setModo} />
          </Campo>
          {modo === 'repartir' && <Campo etiqueta="Total del recibo"><Monto valor={total} cambiar={setTotal} aria-label="Total del recibo" /></Campo>}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[15px] font-bold">{modo === 'repartir' ? `Entre quiénes (${n})` : 'Cuánto paga cada uno'}</legend>
            {activos.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
                {modo === 'repartir' && (
                  <input type="checkbox" className="h-6 w-6 accent-[#f97316]" checked={elegidos.has(a.id)} aria-label={a.inquilino}
                    onChange={(e) => { const s = new Set(elegidos); if (e.target.checked) s.add(a.id); else s.delete(a.id); setElegidos(s) }} />
                )}
                <span className="min-w-0 flex-1"><b className="block truncate">{a.inquilino}</b><span className="text-sm text-muted">{a.unidad} · {a.propiedad}{lista(a.incluye).includes(concepto) ? ' · incluido en su renta' : ''}</span></span>
                {modo === 'repartir'
                  ? <b className="num text-ren-ink">{elegidos.has(a.id) && total ? soles(parte) : '—'}</b>
                  : <div className="w-36"><Monto valor={montos[a.id] ?? null} cambiar={(m) => setMontos((x) => ({ ...x, [a.id]: m }))} aria-label={`Monto de ${a.inquilino}`} /></div>}
              </div>
            ))}
          </fieldset>
          <Campo etiqueta="Nota (opcional)" ayuda="Por ejemplo: lectura del medidor o número de recibo."><Entrada value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={120} /></Campo>
        </div>
      )}
    </Hoja>
  )
}

/** Cobro suelto a un contrato (multa, reparación, otro). */
export function HojaCargoSuelto({ contratoId, cerrar }: { contratoId: string | null; cerrar: () => void }) {
  const [concepto, setConcepto] = useState<'agua' | 'luz' | 'internet' | 'otro'>('otro')
  const [monto, setMonto] = useState<number | null>(null)
  const [periodo, setPeriodo] = useState(hoy().slice(0, 7))
  const [detalle, setDetalle] = useState('')
  const { correr, ocupado } = useAccion()
  useEffect(() => { setMonto(null); setDetalle(''); setPeriodo(hoy().slice(0, 7)) }, [contratoId])
  return (
    <Hoja abierta={!!contratoId} cerrar={cerrar} titulo="Agregar un cobro"
      pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
        if (!monto) throw new Error('Escribe el monto.')
        await D.agregarCargo({ contratoId: contratoId!, periodo, concepto, monto, detalle: detalle || null }); cerrar()
      }, 'Cobro agregado')}>Agregar</Boton>}>
      <div className="flex flex-col gap-5">
        <Campo etiqueta="Concepto" grupo><Pastillas etiqueta="Concepto" opciones={{ agua: 'Agua', luz: 'Luz', internet: 'Internet', otro: 'Otro' }} valor={concepto} cambiar={setConcepto} /></Campo>
        <Campo etiqueta="Monto"><Monto valor={monto} cambiar={setMonto} aria-label="Monto" /></Campo>
        <Campo etiqueta="Mes"><Entrada type="month" value={periodo} onChange={(e) => setPeriodo(e.target.value)} /></Campo>
        <Campo etiqueta="Detalle (opcional)"><Entrada value={detalle} onChange={(e) => setDetalle(e.target.value)} placeholder="Ej.: cambio de chapa" maxLength={120} /></Campo>
      </div>
    </Hoja>
  )
}

export function MesSelect({ valor, cambiar }: { valor: string; cambiar: (v: string) => void }) {
  return <Seleccion value={valor} onChange={(e) => cambiar(e.target.value)}>{Array.from({ length: 12 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - i)
    const p = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    return <option key={p} value={p}>{Mayus(nombreMes(p, true))}</option>
  })}</Seleccion>
}
