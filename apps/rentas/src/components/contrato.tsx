import { useEffect, useState } from 'react'
import { AreaTexto, Avatar, Boton, Campo, Chip, Entrada, Hoja, Interruptor, Monto, Seleccion, useAccion, useConfirmar } from './ui'
import { EstadoCobro, HojaCargoSuelto, HojaCobro, ICONO_CONCEPTO, useImprimir } from './cobro'
import { Icono } from './iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { CONCEPTOS, fechaLarga, hoy, nombreMes, soles } from '../lib/formato'
import { enlaceWhatsApp, mensajeRecordatorio } from '../lib/whatsapp'
import { abrirAfuera } from '../lib/plataforma'

const DIA = (f: string) => Number(f.slice(8, 10)) || 1

/** Nuevo inquilino con su contrato. Si llega un espacio, viene ya elegido. */
export function HojaNuevoContrato({ abierta, cerrar, unidadId }: { abierta: boolean; cerrar: () => void; unidadId?: string | null }) {
  const { datos: libres } = useDatos(() => D.unidadesLibres(), [abierta])
  const [f, setF] = useState({ nombre: '', documento: '', celular: '', correo: '', unidad: '', inicio: hoy(), fin: '', diaPago: DIA(hoy()), notas: '' })
  const [renta, setRenta] = useState<number | null>(null)
  const [garantia, setGarantia] = useState<number | null>(null)
  const [garantiaPagada, setGarantiaPagada] = useState(true)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const { correr, ocupado } = useAccion()

  useEffect(() => {
    if (!abierta) return
    setF({ nombre: '', documento: '', celular: '', correo: '', unidad: unidadId ?? '', inicio: hoy(), fin: '', diaPago: DIA(hoy()), notas: '' })
    setRenta(null); setGarantia(null); setGarantiaPagada(true); setErrores({})
  }, [abierta, unidadId])
  // Al elegir el espacio se propone su renta; la garantía suele ser un mes.
  useEffect(() => {
    const u = libres?.find((x) => x.id === f.unidad)
    if (u && u.renta_sugerida) { setRenta((r) => r ?? u.renta_sugerida); setGarantia((g) => g ?? u.renta_sugerida) }
  }, [f.unidad, libres])

  const cambiar = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v, ...(k === 'inicio' && typeof v === 'string' ? { diaPago: DIA(v) } : {}) }))

  const guardar = () => {
    const e: Record<string, string> = {}
    if (f.nombre.trim().length < 2) e.nombre = 'Escribe el nombre del inquilino.'
    if (!f.unidad) e.unidad = 'Elige qué espacio alquila.'
    if (!renta) e.renta = 'Escribe cuánto paga al mes.'
    if (f.documento && !/^\d{8}$|^[A-Z0-9]{9,12}$/i.test(f.documento.trim())) e.documento = 'El DNI tiene 8 números (o escribe el carné de extranjería).'
    if (f.celular && f.celular.replace(/\D/g, '').length < 9) e.celular = 'El celular tiene 9 números.'
    if (f.fin && f.fin <= f.inicio) e.fin = 'La fecha de fin debe ser después del inicio.'
    setErrores(e)
    if (Object.keys(e).length) return
    correr(async () => {
      await D.crearContrato({
        inquilino: { nombre: f.nombre.trim(), documento: f.documento.trim() || null, celular: f.celular.trim() || null, correo: f.correo.trim() || null, notas: f.notas.trim() || null },
        unidadId: f.unidad, inicio: f.inicio, fin: f.fin || null, renta: renta!, garantia: garantia ?? 0, diaPago: f.diaPago, garantiaPagada,
      })
      cerrar()
    }, 'Inquilino registrado')
  }

  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Nuevo inquilino" sub="Sus datos y lo que acordaron."
      pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={guardar} disabled={!libres?.length}>Guardar inquilino</Boton>}>
      {libres && !libres.length ? (
        <p className="rounded-2xl bg-warn-tint p-4 text-[15px] font-semibold text-warn">No tienes espacios libres. Agrega un cuarto, departamento o local en «Espacios», o termina un contrato.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <h3 className="font-display text-lg font-bold">La persona</h3>
          <Campo etiqueta="Nombre completo" error={errores.nombre}><Entrada value={f.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoComplete="off" placeholder="Ej.: Lucía Mendoza" /></Campo>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Campo etiqueta="Celular" ayuda="Para enviarle recordatorios por WhatsApp." error={errores.celular}><Entrada value={f.celular} onChange={(e) => cambiar('celular', e.target.value)} inputMode="tel" placeholder="987 654 321" /></Campo>
            <Campo etiqueta="DNI (opcional)" error={errores.documento}><Entrada value={f.documento} onChange={(e) => cambiar('documento', e.target.value)} inputMode="numeric" maxLength={12} /></Campo>
          </div>
          <Campo etiqueta="Correo (opcional)"><Entrada type="email" value={f.correo} onChange={(e) => cambiar('correo', e.target.value)} /></Campo>

          <h3 className="mt-2 font-display text-lg font-bold">El acuerdo</h3>
          <Campo etiqueta="¿Qué espacio alquila?" error={errores.unidad}>
            <Seleccion value={f.unidad} onChange={(e) => { cambiar('unidad', e.target.value); setRenta(null); setGarantia(null) }}>
              <option value="">Elige un espacio libre…</option>
              {libres?.map((u) => <option key={u.id} value={u.id}>{u.nombre} · {u.propiedad}</option>)}
            </Seleccion>
          </Campo>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Campo etiqueta="Renta mensual" error={errores.renta}><Monto valor={renta} cambiar={setRenta} aria-label="Renta mensual" /></Campo>
            <Campo etiqueta="Garantía" ayuda="Pon 0 si no dejó garantía."><Monto valor={garantia} cambiar={setGarantia} aria-label="Garantía" /></Campo>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Campo etiqueta="Desde"><Entrada type="date" value={f.inicio} onChange={(e) => cambiar('inicio', e.target.value)} /></Campo>
            <Campo etiqueta="Día de pago" ayuda={`Paga cada ${f.diaPago} del mes.`}>
              <Seleccion value={f.diaPago} onChange={(e) => cambiar('diaPago', Number(e.target.value))}>
                {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>Día {i + 1}</option>)}
              </Seleccion>
            </Campo>
          </div>
          <Campo etiqueta="Hasta (opcional)" ayuda="Si no hay fecha de fin, déjalo vacío." error={errores.fin}><Entrada type="date" value={f.fin} min={f.inicio} onChange={(e) => cambiar('fin', e.target.value)} /></Campo>
          {!!garantia && <Interruptor activo={garantiaPagada} cambiar={setGarantiaPagada} etiqueta="Ya recibí la garantía" ayuda={garantiaPagada ? 'Quedará registrada como pagada.' : 'Quedará pendiente de cobro.'} />}
          {f.inicio < hoy() && <p className="rounded-2xl bg-ren-tint p-4 text-[15px] text-ren-ink">Como empezó antes de hoy, Orbi creará las rentas desde {nombreMes(f.inicio.slice(0, 7), true)}. Luego marca como pagadas las que ya te pagó.</p>}
          <Campo etiqueta="Notas (opcional)"><AreaTexto value={f.notas} onChange={(e) => cambiar('notas', e.target.value)} placeholder="Ej.: incluye cochera, mascota permitida…" /></Campo>
        </div>
      )}
    </Hoja>
  )
}

/** Contrato de alquiler para imprimir. Es un modelo referencial. */
function ContratoDoc({ i, firma }: { i: D.InquilinoVista; firma: string }) {
  const p: React.CSSProperties = { fontSize: 14.5, lineHeight: 1.75, margin: '0 0 12px', textAlign: 'justify' }
  return (
    <div style={{ fontFamily: 'Inter Variable, system-ui, sans-serif', color: '#1c1917', maxWidth: 680 }}>
      <h1 style={{ fontSize: 20, textAlign: 'center', margin: '0 0 22px' }}>CONTRATO DE ARRENDAMIENTO</h1>
      <p style={p}>Conste por el presente documento el contrato de arrendamiento que celebran, de una parte, <b>{firma}</b>, a quien se denominará <b>EL ARRENDADOR</b>; y de la otra parte, <b>{i.nombre}</b>{i.documento ? <>, identificado(a) con documento N.° <b>{i.documento}</b></> : null}, a quien se denominará <b>EL ARRENDATARIO</b>, en los términos siguientes:</p>
      <p style={p}><b>PRIMERA — Objeto.</b> EL ARRENDADOR da en alquiler a EL ARRENDATARIO el espacio <b>{i.unidad}</b> ubicado en <b>{i.propiedad}</b>, para uso de vivienda o el uso que las partes acuerden.</p>
      <p style={p}><b>SEGUNDA — Plazo.</b> El contrato rige desde el <b>{i.inicio ? fechaLarga(i.inicio) : '—'}</b>{i.fin ? <> hasta el <b>{fechaLarga(i.fin)}</b></> : ' por plazo indeterminado'}.</p>
      <p style={p}><b>TERCERA — Renta.</b> La renta mensual es de <b>{soles(i.renta ?? 0)}</b>, que EL ARRENDATARIO pagará el día <b>{i.dia_pago}</b> de cada mes. Los servicios de agua, luz e internet se pagan aparte, según lo que corresponda a cada mes.</p>
      <p style={p}><b>CUARTA — Garantía.</b> EL ARRENDATARIO entrega una garantía de <b>{soles(i.garantia ?? 0)}</b>, que le será devuelta al término del contrato, descontando deudas o daños, si los hubiera.</p>
      <p style={p}><b>QUINTA — Cuidado del espacio.</b> EL ARRENDATARIO se compromete a conservar el espacio en buen estado y a no subarrendarlo sin autorización escrita de EL ARRENDADOR.</p>
      <p style={p}><b>SEXTA — Término.</b> Cualquiera de las partes puede dar por terminado el contrato avisando a la otra con al menos treinta (30) días de anticipación.</p>
      <p style={p}>Firmado en Lima, el {fechaLarga(hoy())}.</p>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 40, marginTop: 80 }}>
        {[['EL ARRENDADOR', firma], ['EL ARRENDATARIO', i.nombre]].map(([r, n]) => (
          <div key={r} style={{ flex: 1, borderTop: '1px solid #1c1917', paddingTop: 6, textAlign: 'center', fontSize: 13 }}><b>{r}</b><br />{n}</div>
        ))}
      </div>
      <p style={{ marginTop: 40, fontSize: 10.5, color: '#9a8f86' }}>Modelo referencial generado con Orbi Rentas. Revísalo antes de firmar y, si es necesario, consúltalo con un abogado.</p>
    </div>
  )
}

/** Ficha del inquilino: datos, contrato, historial de cobros y acciones. */
export function HojaInquilino({ id, cerrar }: { id: string | null; cerrar: () => void }) {
  const { datos: lista } = useDatos(() => D.listaInquilinos(), [])
  const i = lista?.find((x) => x.id === id) ?? null
  const { datos: cargos } = useDatos(() => (i?.contrato_id ? D.cargosDeContrato(i.contrato_id) : Promise.resolve([])), [i?.contrato_id])
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [modo, setModo] = useState<'ver' | 'datos' | 'contrato' | 'terminar'>('ver')
  const [cobro, setCobro] = useState<string | null>(null)
  const [suelto, setSuelto] = useState<string | null>(null)
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  const { imprimir, portal, puede } = useImprimir()
  useEffect(() => setModo('ver'), [id])

  const [d, setD] = useState({ nombre: '', documento: '', celular: '', correo: '', notas: '' })
  const [k, setK] = useState<{ renta: number | null; diaPago: number; fin: string }>({ renta: null, diaPago: 1, fin: '' })
  const [finFecha, setFinFecha] = useState(hoy())
  useEffect(() => {
    if (!i) return
    setD({ nombre: i.nombre, documento: i.documento ?? '', celular: i.celular ?? '', correo: i.correo ?? '', notas: i.notas ?? '' })
    setK({ renta: i.renta, diaPago: i.dia_pago ?? 1, fin: i.fin ?? '' })
  }, [i?.id, modo]) // eslint-disable-line react-hooks/exhaustive-deps

  const firma = perfil?.firma || perfil?.nombre || 'El arrendador'
  const pendientes = (cargos ?? []).filter((c) => c.saldo > 0 && c.vence <= hoy())
  const activo = i?.estado === 'activo'

  const pie = !i ? undefined : modo === 'datos' ? (
    <Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      if (d.nombre.trim().length < 2) throw new Error('Escribe el nombre.')
      await D.guardarInquilino(i.id, { nombre: d.nombre.trim(), documento: d.documento || null, celular: d.celular || null, correo: d.correo || null, notas: d.notas || null }); setModo('ver')
    }, 'Datos guardados')}>Guardar cambios</Boton>
  ) : modo === 'contrato' ? (
    <Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      if (!k.renta) throw new Error('Escribe la renta.')
      await D.editarContrato(i.contrato_id!, { renta: k.renta, diaPago: k.diaPago, fin: k.fin || null }); setModo('ver')
    }, 'Contrato actualizado')}>Guardar contrato</Boton>
  ) : modo === 'terminar' ? (
    <Boton variante="peligro" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      await D.terminarContrato(i.contrato_id!, finFecha); setModo('ver')
    }, 'Contrato terminado: el espacio quedó libre')}>Terminar contrato</Boton>
  ) : activo ? (
    <div className="flex gap-2">
      <Boton variante="suave" className="flex-1" icono="whatsapp" disabled={!pendientes.length} onClick={() => abrirAfuera(enlaceWhatsApp(i.celular,
        mensajeRecordatorio(i.nombre, firma, pendientes.map((c) => ({ concepto: c.concepto, periodo: c.periodo, saldo: c.saldo, vence: c.vence })), hoy())))}>
        {pendientes.length ? 'Recordar pago' : 'Está al día'}
      </Boton>
      {i.celular && <Boton variante="fantasma" icono="telefono" aria-label="Llamar" onClick={() => abrirAfuera(`tel:${i.celular!.replace(/\s/g, '')}`)} />}
    </div>
  ) : undefined

  return (
    <Hoja abierta={!!id} cerrar={cerrar} ancha titulo={i?.nombre ?? ''} sub={i?.unidad ? `${i.unidad} · ${i.propiedad}` : 'Sin contrato'} pie={pie}>
      {i && modo === 'ver' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-4 ring-1 ring-line">
            <Avatar nombre={i.nombre} tam={56} tono={activo ? 'ren' : 'gris'} />
            <div className="min-w-0 flex-1 text-[15px]">
              {i.celular && <div>📱 {i.celular}</div>}
              {i.documento && <div className="text-muted">DNI {i.documento}</div>}
              {i.correo && <div className="truncate text-muted">{i.correo}</div>}
              {i.notas && <div className="mt-1 text-muted">{i.notas}</div>}
            </div>
            <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => setModo('datos')}>Editar</Boton>
          </div>

          {i.contrato_id && (
            <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">Contrato</h3>
                {activo ? <Chip tono="ok">Activo</Chip> : <Chip tono="neutro">Terminado</Chip>}
              </div>
              <dl className="grid grid-cols-2 gap-3 text-[15px] sm:grid-cols-4">
                <div><dt className="text-sm text-muted">Renta</dt><dd className="num font-bold">{soles(i.renta ?? 0)}</dd></div>
                <div><dt className="text-sm text-muted">Paga cada</dt><dd className="font-bold">Día {i.dia_pago}</dd></div>
                <div><dt className="text-sm text-muted">Desde</dt><dd className="font-bold">{i.inicio ? fechaLarga(i.inicio) : '—'}</dd></div>
                <div><dt className="text-sm text-muted">Garantía</dt><dd className="num font-bold">{soles(i.garantia ?? 0)}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                {puede && <Boton tam="sm" variante="suave" icono="contrato" onClick={() => imprimir(<ContratoDoc i={i} firma={firma} />)}>Imprimir contrato</Boton>}
                {activo && <>
                  <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => setModo('contrato')}>Cambiar renta o día</Boton>
                  <Boton tam="sm" variante="fantasma" icono="mas2" onClick={() => setSuelto(i.contrato_id)}>Agregar cobro</Boton>
                  <Boton tam="sm" variante="peligro" onClick={() => { setFinFecha(hoy()); setModo('terminar') }}>Terminar</Boton>
                </>}
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-2 font-display text-lg font-bold">Historial de cobros</h3>
            {!cargos?.length ? <p className="text-muted">Todavía no hay cobros.</p> : (
              <ul className="flex flex-col gap-2">
                {cargos.map((c) => (
                  <li key={c.id}>
                    <button onClick={() => setCobro(c.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-line hover:ring-ren">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ren-tint text-ren"><Icono n={ICONO_CONCEPTO[c.concepto] ?? 'recibo'} size={19} /></span>
                      <span className="min-w-0 flex-1"><b className="block">{CONCEPTOS[c.concepto]} · {nombreMes(c.periodo, true)}</b><EstadoCobro c={c} /></span>
                      <b className="num">{soles(c.monto)}</b>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!activo && (
            <button className="self-start text-sm font-semibold text-bad underline underline-offset-4" onClick={async () => {
              if (await confirmar('¿Quitar a este inquilino de la lista?', 'Su historial de cobros se conserva en los reportes, pero ya no aparecerá en Inquilinos.', 'Quitar'))
                if (await correr(() => D.borrarInquilino(i.id), 'Inquilino quitado')) cerrar()
            }}>Quitar de la lista</button>
          )}
        </div>
      )}

      {i && modo === 'datos' && (
        <div className="flex flex-col gap-5">
          <Campo etiqueta="Nombre completo"><Entrada value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></Campo>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Campo etiqueta="Celular"><Entrada value={d.celular} inputMode="tel" onChange={(e) => setD({ ...d, celular: e.target.value })} /></Campo>
            <Campo etiqueta="DNI"><Entrada value={d.documento} inputMode="numeric" onChange={(e) => setD({ ...d, documento: e.target.value })} /></Campo>
          </div>
          <Campo etiqueta="Correo"><Entrada type="email" value={d.correo} onChange={(e) => setD({ ...d, correo: e.target.value })} /></Campo>
          <Campo etiqueta="Notas"><AreaTexto value={d.notas} onChange={(e) => setD({ ...d, notas: e.target.value })} /></Campo>
          <Boton variante="fantasma" onClick={() => setModo('ver')}>Cancelar</Boton>
        </div>
      )}

      {i && modo === 'contrato' && (
        <div className="flex flex-col gap-5">
          <Campo etiqueta="Renta mensual" ayuda="Se aplica desde este mes a las rentas que aún no tienen pagos."><Monto valor={k.renta} cambiar={(v) => setK({ ...k, renta: v })} aria-label="Renta mensual" /></Campo>
          <Campo etiqueta="Día de pago">
            <Seleccion value={k.diaPago} onChange={(e) => setK({ ...k, diaPago: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, n) => <option key={n + 1} value={n + 1}>Día {n + 1}</option>)}
            </Seleccion>
          </Campo>
          <Campo etiqueta="Hasta (opcional)"><Entrada type="date" value={k.fin} onChange={(e) => setK({ ...k, fin: e.target.value })} /></Campo>
          <Boton variante="fantasma" onClick={() => setModo('ver')}>Cancelar</Boton>
        </div>
      )}

      {i && modo === 'terminar' && (
        <div className="flex flex-col gap-5">
          <p className="rounded-2xl bg-warn-tint p-4 text-[15px] text-warn">El espacio quedará libre y Orbi dejará de crear rentas desde el mes siguiente. Lo que ya debe se conserva para que puedas cobrarlo.</p>
          <Campo etiqueta="¿Qué día deja el espacio?"><Entrada type="date" value={finFecha} onChange={(e) => setFinFecha(e.target.value)} /></Campo>
          {(i.garantia ?? 0) > 0 && <p className="text-[15px] text-muted">Recuerda devolver la garantía de {soles(i.garantia!)} (menos deudas o daños). Si descuentas algo, regístralo como gasto o cobro.</p>}
          <Boton variante="fantasma" onClick={() => setModo('ver')}>Cancelar</Boton>
        </div>
      )}

      <HojaCobro cargoId={cobro} cerrar={() => setCobro(null)} />
      <HojaCargoSuelto contratoId={suelto} cerrar={() => setSuelto(null)} />
      {dialogo}
      {portal}
    </Hoja>
  )
}
