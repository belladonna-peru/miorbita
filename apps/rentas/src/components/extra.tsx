import { useEffect, useState } from 'react'
import { AreaTexto, Avatar, Boton, Campo, Chip, Entrada, Hoja, Monto, useAccion, useAviso } from './ui'
import { Icono, type NombreIcono } from './iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { BANOS, CARACTERISTICAS, CONCEPTOS, nombrePiso, METODOS, TIPOS_UNIDAD, diasEntre, fechaCorta, fechaLarga, hoy, lista, nombreMes, soles } from '../lib/formato'
import { enlaceWhatsApp, mensajeRecordatorio } from '../lib/whatsapp'
import { abrirAfuera } from '../lib/plataforma'

/** Varias opciones a la vez (servicios incluidos, características). */
export function Etiquetas({ opciones, valor, cambiar, etiqueta }: { opciones: Record<string, string>; valor: string[]; cambiar: (v: string[]) => void; etiqueta: string }) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {Object.entries(opciones).map(([k, t]) => {
        const on = valor.includes(k)
        return (
          <button type="button" key={k} aria-pressed={on} onClick={() => cambiar(on ? valor.filter((x) => x !== k) : [...valor, k])}
            className={`flex h-11 items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-semibold transition-colors ${on ? 'border-ren bg-ren-tint text-ren-ink' : 'border-line bg-white hover:border-black/15'}`}>
            {on && <Icono n="check" size={16} />}{t}
          </button>
        )
      })}
    </div>
  )
}

export async function copiar(texto: string) {
  try { await navigator.clipboard.writeText(texto); return true } catch { return false }
}

// ── Recordar a todos ───────────────────────────────────────────────────────
/** Envía los recordatorios uno por uno: WhatsApp no permite mandar a varios de golpe. */
export function HojaRecordarTodos({ abierta, cerrar, periodo }: { abierta: boolean; cerrar: () => void; periodo: string }) {
  const { datos: deben } = useDatos(() => D.deudores(periodo), [periodo, abierta])
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [enviados, setEnviados] = useState<Set<string>>(new Set())
  useEffect(() => { if (abierta) setEnviados(new Set()) }, [abierta])
  const firma = perfil?.firma || perfil?.nombre || 'tu arrendador'
  const conCel = (deben ?? []).filter((d) => d.celular)
  const sinCel = (deben ?? []).filter((d) => !d.celular)
  const siguiente = conCel.find((d) => !enviados.has(d.inquilinoId))

  const enviar = (d: NonNullable<typeof deben>[number]) => {
    abrirAfuera(enlaceWhatsApp(d.celular, mensajeRecordatorio(d.inquilino, firma, d.cargos.map((c) => ({ concepto: c.concepto, periodo: c.periodo, saldo: c.saldo, vence: c.vence })), hoy())))
    setEnviados((s) => new Set(s).add(d.inquilinoId))
  }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Recordar a todos" sub="Se abre WhatsApp con el mensaje listo. Envíalo y vuelve aquí para el siguiente."
      pie={siguiente
        ? <Boton variante="secundario" tam="lg" className="w-full" icono="whatsapp" onClick={() => enviar(siguiente)}>Enviar a {siguiente.inquilino.split(' ')[0]} ({enviados.size + 1} de {conCel.length})</Boton>
        : <Boton variante="primario" tam="lg" className="w-full" icono="check" onClick={cerrar}>{conCel.length ? '¡Listo, todos avisados!' : 'Cerrar'}</Boton>}>
      {deben && !deben.length ? <p className="text-muted">Nadie te debe. ¡Así da gusto!</p> : (
        <ul className="flex flex-col gap-2">
          {conCel.map((d) => (
            <li key={d.inquilinoId} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
              <Avatar nombre={d.inquilino} tam={40} />
              <span className="min-w-0 flex-1"><b className="block truncate">{d.inquilino}</b><span className="num text-sm text-muted">Debe {soles(d.total)}</span></span>
              {enviados.has(d.inquilinoId) ? <Chip tono="ok"><Icono n="check" size={14} />Enviado</Chip> : <Boton tam="sm" variante="suave" icono="whatsapp" onClick={() => enviar(d)}>Enviar</Boton>}
            </li>
          ))}
          {sinCel.length > 0 && <li className="rounded-2xl bg-warn-tint p-3 text-[15px] text-warn">Sin celular registrado: {sinCel.map((d) => d.inquilino).join(', ')}. Agrégalo en su ficha.</li>}
        </ul>
      )}
    </Hoja>
  )
}

// ── Anuncio de espacio libre ───────────────────────────────────────────────
export function textoAnuncio(u: { nombre: string; tipo: string; renta: number; caracteristicas: string | null; direccion: string | null; propiedad: string; piso?: number | null; bano?: string | null }, celular?: string | null) {
  const extras = [u.bano ? BANOS[u.bano] : null, ...lista(u.caracteristicas).map((c) => CARACTERISTICAS[c] ?? c)].filter(Boolean)
  return [
    `🏠 *SE ALQUILA ${(TIPOS_UNIDAD[u.tipo] ?? u.tipo).toUpperCase()}*`,
    `${u.nombre} · ${u.propiedad}${u.piso ? ` · ${nombrePiso(u.piso).toLowerCase()}` : ''}`,
    u.direccion ? `📍 ${u.direccion}` : '',
    u.renta ? `💰 ${soles(u.renta)} al mes` : '',
    extras.length ? `✅ ${extras.join(' · ')}` : '',
    '',
    celular ? `Informes al ${celular}` : 'Escríbeme para más información.',
  ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n')
}

export function HojaAnuncio({ unidad, cerrar }: { unidad: (D.UnidadVista & { propiedad: string; direccion: string | null }) | null; cerrar: () => void }) {
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [texto, setTexto] = useState('')
  const avisar = useAviso()
  useEffect(() => {
    if (unidad) setTexto(textoAnuncio({ nombre: unidad.nombre, tipo: unidad.tipo, renta: unidad.renta_sugerida, caracteristicas: unidad.caracteristicas, direccion: unidad.direccion, propiedad: unidad.propiedad, piso: unidad.piso, bano: unidad.bano }, perfil?.celular))
  }, [unidad, perfil])
  return (
    <Hoja abierta={!!unidad} cerrar={cerrar} titulo="Anuncio listo para compartir" sub="Edítalo si quieres y compártelo en WhatsApp, Facebook o Marketplace."
      pie={<div className="flex gap-2">
        <Boton variante="suave" className="flex-1" icono="whatsapp" onClick={() => abrirAfuera(enlaceWhatsApp(null, texto))}>WhatsApp</Boton>
        <Boton variante="primario" className="flex-1" icono="copiar" onClick={async () => avisar((await copiar(texto)) ? 'Anuncio copiado' : 'No se pudo copiar', 'ok')}>Copiar</Boton>
      </div>}>
      <AreaTexto value={texto} onChange={(e) => setTexto(e.target.value)} rows={10} aria-label="Texto del anuncio" className="font-[inherit] leading-relaxed" />
      {unidad && !lista(unidad.caracteristicas).length && <p className="mt-3 text-sm text-muted">Consejo: agrega sus características (amoblado, baño propio…) en «Editar espacio» para que el anuncio venda mejor.</p>}
    </Hoja>
  )
}

// ── Tarjeta de aviso ───────────────────────────────────────────────────────
const ICONO_AVISO: Record<D.Aviso['tipo'], NombreIcono> = {
  deuda: 'cobros', contrato: 'contrato', libre: 'espacios', lectura: 'medidor', mantenimiento: 'herramienta', garantia: 'candado', impuesto: 'reportes', datos: 'inquilinos',
}
export function TarjetaAviso({ a, accion }: { a: D.Aviso; accion?: { texto: string; onClick: () => void } }) {
  const c = { urgente: 'bg-bad-tint text-bad', atencion: 'bg-warn-tint text-warn', info: 'bg-ren-tint text-ren-ink' }[a.nivel]
  return (
    <div className="flex items-start gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${c}`}><Icono n={ICONO_AVISO[a.tipo]} size={21} /></span>
      <div className="min-w-0 flex-1">
        <b className="block text-[16px] leading-snug">{a.titulo}</b>
        <p className="mt-0.5 text-sm text-muted">{a.texto}</p>
        {accion && <button onClick={accion.onClick} className="mt-2 text-[15px] font-bold text-ren-ink underline underline-offset-4">{accion.texto}</button>}
      </div>
    </div>
  )
}

// ── Estado de cuenta ───────────────────────────────────────────────────────
export function textoEstadoCuenta(inquilino: string, espacio: string, firma: string, e: Awaited<ReturnType<typeof D.estadoDeCuenta>>) {
  const pend = e.cargos.filter((c) => c.saldo > 0).sort((a, b) => a.vence.localeCompare(b.vence))
  const pagos = e.pagos.slice(0, 6)
  return [
    `📋 *Estado de cuenta* — ${espacio}`,
    `Hola ${inquilino.split(' ')[0]}, te comparte ${firma}:`,
    '',
    pend.length ? '*Pendiente:*' : '✅ *Estás al día.* ¡Gracias!',
    ...pend.map((c) => `• ${CONCEPTOS[c.concepto]} de ${nombreMes(c.periodo)}: ${soles(c.saldo)}${c.vence < hoy() ? ' (vencido)' : ` (vence ${fechaCorta(c.vence)})`}`),
    pend.length ? `*Total: ${soles(e.saldo)}*` : '',
    '',
    pagos.length ? '*Últimos pagos:*' : '',
    ...pagos.map((p) => `• ${fechaCorta(p.fecha)}: ${soles(p.monto)} (${CONCEPTOS[p.concepto]?.toLowerCase()} de ${nombreMes(p.periodo)}, ${METODOS[p.metodo]?.toLowerCase()})`),
  ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n').trim()
}

export function EstadoCuentaDoc({ inquilino, espacio, firma, e }: { inquilino: string; espacio: string; firma: string; e: Awaited<ReturnType<typeof D.estadoDeCuenta>> }) {
  const td: React.CSSProperties = { padding: '6px 4px', borderBottom: '1px solid #eee', fontSize: 13 }
  return (
    <div style={{ fontFamily: 'Inter Variable, system-ui, sans-serif', color: '#1c1917' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #f97316', paddingBottom: 10, marginBottom: 14 }}>
        <div><div style={{ fontSize: 20, fontWeight: 800 }}>Estado de cuenta</div><div style={{ color: '#6b625b' }}>{inquilino} · {espacio}</div></div>
        <div style={{ textAlign: 'right', fontSize: 13, color: '#6b625b' }}>{firma}<br />Al {fechaLarga(hoy())}</div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr style={{ textAlign: 'left', fontSize: 12, color: '#6b625b' }}><th style={td}>Mes</th><th style={td}>Concepto</th><th style={td}>Vence</th><th style={{ ...td, textAlign: 'right' }}>Monto</th><th style={{ ...td, textAlign: 'right' }}>Pagado</th><th style={{ ...td, textAlign: 'right' }}>Saldo</th></tr></thead>
        <tbody>
          {[...e.cargos].sort((a, b) => a.periodo.localeCompare(b.periodo)).map((c) => (
            <tr key={c.id}><td style={td}>{nombreMes(c.periodo, true)}</td><td style={td}>{CONCEPTOS[c.concepto]}</td><td style={td}>{fechaCorta(c.vence)}</td>
              <td style={{ ...td, textAlign: 'right' }}>{soles(c.monto)}</td><td style={{ ...td, textAlign: 'right' }}>{soles(c.pagado)}</td>
              <td style={{ ...td, textAlign: 'right', fontWeight: c.saldo > 0 ? 700 : 400 }}>{soles(c.saldo)}</td></tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 28, fontSize: 15 }}>
        <span>Total: <b>{soles(e.total)}</b></span><span>Pagado: <b>{soles(e.pagado)}</b></span><span>Saldo: <b>{soles(e.saldo)}</b></span>
      </div>
      <p style={{ marginTop: 30, fontSize: 11, color: '#9a8f86' }}>Hecho con Orbi Rentas · MiÓrbita</p>
    </div>
  )
}

// ── Acta de entrega / devolución ───────────────────────────────────────────
type ItemActa = { nombre: string; estado: 'bueno' | 'regular' | 'malo'; nota?: string }
export function ActaDoc({ tipo, fecha, items, notas, inquilino, espacio, firma }: { tipo: string; fecha: string; items: ItemActa[]; notas: string | null; inquilino: string; espacio: string; firma: string }) {
  const td: React.CSSProperties = { padding: '7px 4px', borderBottom: '1px solid #eee', fontSize: 13.5 }
  const E = { bueno: 'Bueno', regular: 'Regular', malo: 'Malo' }
  return (
    <div style={{ fontFamily: 'Inter Variable, system-ui, sans-serif', color: '#1c1917' }}>
      <h1 style={{ fontSize: 20, textAlign: 'center', margin: '0 0 6px' }}>ACTA DE {tipo === 'entrega' ? 'ENTREGA' : 'DEVOLUCIÓN'} DEL INMUEBLE</h1>
      <p style={{ textAlign: 'center', color: '#6b625b', margin: '0 0 18px' }}>{espacio} · {fechaLarga(fecha)}</p>
      <p style={{ fontSize: 14, lineHeight: 1.6 }}>{tipo === 'entrega' ? `${firma} entrega a ${inquilino}` : `${inquilino} devuelve a ${firma}`} el espacio indicado en el siguiente estado:</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
        <thead><tr style={{ textAlign: 'left', fontSize: 12, color: '#6b625b' }}><th style={td}>Elemento</th><th style={td}>Estado</th><th style={td}>Observación</th></tr></thead>
        <tbody>{items.map((i) => <tr key={i.nombre}><td style={td}>{i.nombre}</td><td style={td}>{E[i.estado]}</td><td style={td}>{i.nota ?? ''}</td></tr>)}</tbody>
      </table>
      {notas && <p style={{ fontSize: 14, marginTop: 14 }}><b>Notas:</b> {notas}</p>}
      <div style={{ display: 'flex', gap: 40, marginTop: 70 }}>
        {[['ARRENDADOR', firma], ['ARRENDATARIO', inquilino]].map(([r, n]) => <div key={r} style={{ flex: 1, borderTop: '1px solid #1c1917', paddingTop: 6, textAlign: 'center', fontSize: 13 }}><b>{r}</b><br />{n}</div>)}
      </div>
    </div>
  )
}

export function HojaActa({ abierta, cerrar, contratoId, tipo, imprimir, datosDoc }: {
  abierta: boolean; cerrar: () => void; contratoId: string; tipo: 'entrega' | 'devolucion'
  imprimir?: (n: React.ReactNode) => void; datosDoc: { inquilino: string; espacio: string; firma: string }
}) {
  const { datos: actas } = useDatos(() => D.actasDeContrato(contratoId), [contratoId, abierta])
  const existente = actas?.find((a) => a.tipo === tipo)
  const [items, setItems] = useState<ItemActa[]>([])
  const [notas, setNotas] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const [nuevo, setNuevo] = useState('')
  const { correr, ocupado } = useAccion()
  useEffect(() => {
    if (!abierta || !actas) return
    setItems(existente?.items ?? D.ITEMS_ACTA.map((nombre) => ({ nombre, estado: 'bueno' as const })))
    setNotas(existente?.notas ?? ''); setFecha(existente?.fecha ?? hoy())
  }, [abierta, actas]) // eslint-disable-line react-hooks/exhaustive-deps
  const poner = (i: number, cambio: Partial<ItemActa>) => setItems((l) => l.map((x, j) => (j === i ? { ...x, ...cambio } : x)))
  const colores = { bueno: 'bg-ok-tint text-ok border-ok/30', regular: 'bg-warn-tint text-warn border-warn/30', malo: 'bg-bad-tint text-bad border-bad/30' }
  return (
    <Hoja abierta={abierta} cerrar={cerrar} ancha titulo={tipo === 'entrega' ? 'Acta de entrega' : 'Acta de devolución'}
      sub="Anota cómo está cada cosa. Al final del contrato la comparas y evitas discusiones."
      pie={<div className="flex gap-2">
        {imprimir && <Boton variante="fantasma" icono="imprimir" onClick={() => imprimir(<ActaDoc tipo={tipo} fecha={fecha} items={items} notas={notas || null} {...datosDoc} />)}>Imprimir</Boton>}
        <Boton variante="secundario" className="flex-1" cargando={ocupado} onClick={() => correr(async () => { await D.guardarActa({ id: existente?.id, contratoId, tipo, fecha, items, notas: notas || null }); cerrar() }, 'Acta guardada')}>Guardar acta</Boton>
      </div>}>
      <div className="flex flex-col gap-4">
        <Campo etiqueta="Fecha"><Entrada type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></Campo>
        <ul className="flex flex-col gap-2">
          {items.map((it, i) => (
            <li key={it.nombre + i} className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-line sm:flex-row sm:items-center">
              <b className="min-w-0 flex-1">{it.nombre}</b>
              <div className="flex gap-1" role="radiogroup" aria-label={`Estado de ${it.nombre}`}>
                {(['bueno', 'regular', 'malo'] as const).map((e) => (
                  <button key={e} type="button" role="radio" aria-checked={it.estado === e} onClick={() => poner(i, { estado: e })}
                    className={`h-9 rounded-full border px-3 text-sm font-bold capitalize ${it.estado === e ? colores[e] : 'border-line bg-white text-muted'}`}>{e}</button>
                ))}
              </div>
              <input value={it.nota ?? ''} onChange={(e) => poner(i, { nota: e.target.value })} placeholder="Observación" aria-label={`Observación de ${it.nombre}`}
                className="h-9 rounded-xl border border-line px-3 text-sm outline-none focus:border-ren sm:w-44" />
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Entrada value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Agregar otro (ej.: cama, ropero, TV)" aria-label="Nuevo elemento" />
          <Boton variante="suave" icono="mas2" onClick={() => { if (nuevo.trim()) { setItems((l) => [...l, { nombre: nuevo.trim(), estado: 'bueno' }]); setNuevo('') } }}>Agregar</Boton>
        </div>
        <Campo etiqueta="Notas (opcional)"><AreaTexto value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej.: se entregan 2 juegos de llaves; lectura de luz 1520" /></Campo>
      </div>
    </Hoja>
  )
}

// ── Devolución de garantía ─────────────────────────────────────────────────
export function HojaGarantia({ abierta, cerrar, contratoId, garantia, deuda }: { abierta: boolean; cerrar: () => void; contratoId: string; garantia: number; deuda: number }) {
  const [descuento, setDescuento] = useState<number | null>(null)
  const [nota, setNota] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (abierta) { setDescuento(Math.min(deuda, garantia) || null); setNota(deuda ? 'Deuda pendiente' : ''); setFecha(hoy()) } }, [abierta, deuda, garantia])
  const devuelta = Math.max(0, garantia - (descuento ?? 0))
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Devolver la garantía"
      pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
        if ((descuento ?? 0) > garantia) throw new Error('El descuento no puede ser mayor que la garantía.')
        await D.devolverGarantia(contratoId, { devuelta, descuento: descuento ?? 0, nota: nota || null, fecha }); cerrar()
      }, 'Garantía registrada')}>Registrar devolución de {soles(devuelta)}</Boton>}>
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-2 rounded-3xl bg-white p-4 ring-1 ring-line">
          <div><span className="text-sm text-muted">Garantía</span><b className="num block text-lg">{soles(garantia)}</b></div>
          <div><span className="text-sm text-muted">Debe todavía</span><b className={`num block text-lg ${deuda ? 'text-bad' : ''}`}>{soles(deuda)}</b></div>
        </div>
        <Campo etiqueta="¿Cuánto descuentas?" ayuda="Por deudas, daños o limpieza. Pon 0 si devuelves todo."><Monto valor={descuento} cambiar={setDescuento} aria-label="Descuento" /></Campo>
        <Campo etiqueta="Motivo del descuento (opcional)"><Entrada value={nota} onChange={(e) => setNota(e.target.value)} /></Campo>
        <Campo etiqueta="Fecha de devolución"><Entrada type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></Campo>
        {deuda > 0 && (descuento ?? 0) > 0 && <p className="rounded-2xl bg-ren-tint p-4 text-[15px] text-ren-ink">Si el descuento cubre su deuda, registra también ese pago en sus cobros (forma de pago «Otro», nota «de la garantía») para que quede al día.</p>}
      </div>
    </Hoja>
  )
}

export const diasLibre = (desde: string | null) => (desde ? Math.max(0, diasEntre(desde, hoy())) : null)
