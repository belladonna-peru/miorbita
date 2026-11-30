import { useEffect, useState } from 'react'
import { AreaTexto, Avatar, Boton, Campo, Chip, Entrada, Hoja, Interruptor, Monto, Pastillas, Seleccion, useAccion, useConfirmar } from './ui'
import { Etiquetas, EstadoCuentaDoc, HojaActa, HojaGarantia, textoEstadoCuenta } from './extra'
import { EstadoCobro, HojaCargoSuelto, HojaCobro, ICONO_CONCEPTO, useImprimir } from './cobro'
import { Icono } from './iconos'
import { Contador } from './propiedad'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { BANOS, CONCEPTOS, MORAS, SERVICIOS_INCLUIBLES, TIPOS_DOCUMENTO, detalleEspacio, nombrePiso, fechaLarga, hoy, lista as aLista, nombreMes, soles, textoMora } from '../lib/formato'
import { enlaceWhatsApp, mensajeRecordatorio } from '../lib/whatsapp'
import { abrirAfuera } from '../lib/plataforma'

const DIA = (f: string) => Number(f.slice(8, 10)) || 1

// ── Ficha de la persona ────────────────────────────────────────────────────
export type Persona = {
  nombre: string; tipoDocumento: string; documento: string; celular: string; correo: string; notas: string
  ocupacion: string; trabajo: string; ocupantes: number; mascotas: string; procedencia: string; referencia: string
  emergenciaNombre: string; emergenciaRelacion: string; emergenciaCelular: string
}
export const personaVacia = (): Persona => ({ nombre: '', tipoDocumento: 'dni', documento: '', celular: '', correo: '', notas: '', ocupacion: '', trabajo: '',
  ocupantes: 1, mascotas: '', procedencia: '', referencia: '', emergenciaNombre: '', emergenciaRelacion: '', emergenciaCelular: '' })
const personaDe = (i: D.InquilinoVista): Persona => ({ nombre: i.nombre, tipoDocumento: i.tipo_documento || 'dni', documento: i.documento ?? '', celular: i.celular ?? '',
  correo: i.correo ?? '', notas: i.notas ?? '', ocupacion: i.ocupacion ?? '', trabajo: i.trabajo ?? '', ocupantes: i.ocupantes || 1, mascotas: i.mascotas ?? '',
  procedencia: i.procedencia ?? '', referencia: i.referencia ?? '', emergenciaNombre: i.emergencia_nombre ?? '', emergenciaRelacion: i.emergencia_relacion ?? '', emergenciaCelular: i.emergencia_celular ?? '' })
const nulo = (s: string) => s.trim() || null
export const aGuardar = (p: Persona): D.NuevaPersona => ({
  nombre: p.nombre.trim(), tipoDocumento: p.tipoDocumento, documento: nulo(p.documento.toUpperCase()), celular: nulo(p.celular), correo: nulo(p.correo), notas: nulo(p.notas),
  ocupacion: nulo(p.ocupacion), trabajo: nulo(p.trabajo), ocupantes: Math.max(1, p.ocupantes), mascotas: nulo(p.mascotas), procedencia: nulo(p.procedencia),
  referencia: nulo(p.referencia), emergenciaNombre: nulo(p.emergenciaNombre), emergenciaRelacion: nulo(p.emergenciaRelacion), emergenciaCelular: nulo(p.emergenciaCelular),
})
export function validarPersona(p: Persona) {
  const e: Record<string, string> = {}
  const doc = p.documento.trim()
  if (p.nombre.trim().length < 2) e.nombre = 'Escribe el nombre del inquilino.'
  if (doc) {
    if (p.tipoDocumento === 'dni' && !/^\d{8}$/.test(doc)) e.documento = 'El DNI tiene 8 números.'
    if (p.tipoDocumento === 'ruc' && !/^(10|15|17|20)\d{9}$/.test(doc)) e.documento = 'El RUC tiene 11 números y empieza con 10 o 20.'
    if ((p.tipoDocumento === 'ce' || p.tipoDocumento === 'pasaporte') && !/^[A-Z0-9]{6,12}$/i.test(doc)) e.documento = 'Revisa el número: entre 6 y 12 letras o números.'
  }
  if (p.celular && p.celular.replace(/\D/g, '').length < 9) e.celular = 'El celular tiene 9 números.'
  if (p.emergenciaCelular && p.emergenciaCelular.replace(/\D/g, '').length < 9) e.emergenciaCelular = 'El celular tiene 9 números.'
  if (p.correo && !/^\S+@\S+\.\S+$/.test(p.correo.trim())) e.correo = 'Revisa el correo.'
  return e
}

/** Los datos que conviene tener de cada inquilino, por secciones. Solo el nombre es obligatorio. */
function CamposPersona({ p, cambiar, errores }: { p: Persona; cambiar: (p: Persona) => void; errores: Record<string, string> }) {
  const c = (k: keyof Persona) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => cambiar({ ...p, [k]: e.target.value })
  return (
    <>
      <h3 className="font-display text-lg font-bold">La persona</h3>
      <Campo etiqueta="Nombre completo" error={errores.nombre}><Entrada value={p.nombre} onChange={c('nombre')} autoComplete="off" placeholder="Ej.: Lucía Mendoza Ríos" /></Campo>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_1.3fr]">
        <Campo etiqueta="Documento"><Seleccion value={p.tipoDocumento} onChange={c('tipoDocumento')}>{Object.entries(TIPOS_DOCUMENTO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Seleccion></Campo>
        <Campo etiqueta={`N.° de ${TIPOS_DOCUMENTO[p.tipoDocumento] ?? 'documento'} (opcional)`} error={errores.documento}>
          <Entrada value={p.documento} onChange={c('documento')} inputMode={p.tipoDocumento === 'dni' || p.tipoDocumento === 'ruc' ? 'numeric' : 'text'} maxLength={12} />
        </Campo>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Campo etiqueta="Celular" ayuda="Para los recordatorios por WhatsApp." error={errores.celular}><Entrada value={p.celular} onChange={c('celular')} inputMode="tel" placeholder="987 654 321" /></Campo>
        <Campo etiqueta="Correo (opcional)" error={errores.correo}><Entrada type="email" value={p.correo} onChange={c('correo')} /></Campo>
        <Campo etiqueta="¿A qué se dedica? (opcional)"><Entrada value={p.ocupacion} onChange={c('ocupacion')} placeholder="Ej.: enfermera, estudiante, comerciante" /></Campo>
        <Campo etiqueta="¿Dónde trabaja o estudia? (opcional)"><Entrada value={p.trabajo} onChange={c('trabajo')} placeholder="Ej.: Clínica San Pablo, ISIL" /></Campo>
      </div>

      <h3 className="mt-2 font-display text-lg font-bold">Quiénes vivirán</h3>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[auto_1fr]">
        <Campo etiqueta="¿Cuántas personas?" grupo><Contador valor={p.ocupantes} cambiar={(n) => cambiar({ ...p, ocupantes: n })} max={12} etiqueta="Personas" /></Campo>
        <Campo etiqueta="Mascotas (opcional)"><Entrada value={p.mascotas} onChange={c('mascotas')} placeholder="Ej.: un perro pequeño" /></Campo>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Campo etiqueta="¿Dónde vivía antes? (opcional)"><Entrada value={p.procedencia} onChange={c('procedencia')} placeholder="Ej.: Ate, o vino de Huancayo" /></Campo>
        <Campo etiqueta="¿Cómo llegó? (opcional)"><Entrada value={p.referencia} onChange={c('referencia')} placeholder="Ej.: lo recomendó la señora Rosa, anuncio" /></Campo>
      </div>

      <h3 className="mt-2 font-display text-lg font-bold">En caso de emergencia</h3>
      <p className="-mt-3 text-sm text-muted">Un familiar o conocido a quien llamar si pasa algo.</p>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Campo etiqueta="Nombre"><Entrada value={p.emergenciaNombre} onChange={c('emergenciaNombre')} /></Campo>
        <Campo etiqueta="¿Qué es suyo?"><Entrada value={p.emergenciaRelacion} onChange={c('emergenciaRelacion')} placeholder="Mamá, hermano…" /></Campo>
        <Campo etiqueta="Celular" error={errores.emergenciaCelular}><Entrada value={p.emergenciaCelular} onChange={c('emergenciaCelular')} inputMode="tel" /></Campo>
      </div>
    </>
  )
}

export type Mora = { tipo: keyof typeof MORAS; valor: number | null; gracia: number }
/** Mora por atraso: tipo, monto y días de gracia. */
function CamposMora({ mora, cambiar }: { mora: Mora; cambiar: (m: Mora) => void }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-white p-4 ring-1 ring-line">
      <Campo etiqueta="Mora por pago tardío" ayuda="Cóbrala solo si está escrita en el contrato que firmaron." grupo>
        <Pastillas etiqueta="Tipo de mora" opciones={MORAS} valor={mora.tipo} cambiar={(t) => cambiar({ ...mora, tipo: t })} />
      </Campo>
      {mora.tipo !== 'ninguna' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {mora.tipo === 'porcentaje' ? (
            <Campo etiqueta="Porcentaje de la renta">
              <div className="relative">
                <input inputMode="decimal" value={mora.valor != null ? String(mora.valor / 100) : ''} placeholder="5" aria-label="Porcentaje"
                  onChange={(e) => { const n = Number(e.target.value.replace(',', '.')); cambiar({ ...mora, valor: Number.isFinite(n) && e.target.value ? Math.round(n * 100) : null }) }}
                  className="num h-13 w-full rounded-2xl border-2 border-line bg-white px-4 pr-10 font-bold outline-none focus:border-ren" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-muted">%</span>
              </div>
            </Campo>
          ) : (
            <Campo etiqueta={mora.tipo === 'diaria' ? 'Monto por cada día' : 'Monto de la mora'}><Monto valor={mora.valor} cambiar={(v) => cambiar({ ...mora, valor: v })} aria-label="Monto de mora" /></Campo>
          )}
          <Campo etiqueta="Días de gracia" ayuda="Días después del vencimiento sin mora.">
            <Seleccion value={mora.gracia} onChange={(e) => cambiar({ ...mora, gracia: Number(e.target.value) })}>
              {[0, 1, 2, 3, 5, 7, 10, 15].map((d) => <option key={d} value={d}>{d === 0 ? 'Sin gracia' : `${d} días`}</option>)}
            </Seleccion>
          </Campo>
        </div>
      )}
    </div>
  )
}

/** Nuevo inquilino con su contrato. Si llega un espacio, viene ya elegido. */
export function HojaNuevoContrato({ abierta, cerrar, unidadId }: { abierta: boolean; cerrar: () => void; unidadId?: string | null }) {
  const { datos: libres } = useDatos(() => D.unidadesLibres(), [abierta])
  const [f, setF] = useState({ unidad: '', inicio: hoy(), fin: '', diaPago: DIA(hoy()), notas: '' })
  const [persona, setPersona] = useState<Persona>(personaVacia())
  const [renta, setRenta] = useState<number | null>(null)
  const [garantia, setGarantia] = useState<number | null>(null)
  const [garantiaPagada, setGarantiaPagada] = useState(true)
  const [incluye, setIncluye] = useState<string[]>([])
  const [mora, setMora] = useState<Mora>({ tipo: 'ninguna', valor: null, gracia: 3 })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const { correr, ocupado } = useAccion()

  useEffect(() => {
    if (!abierta) return
    setF({ unidad: unidadId ?? '', inicio: hoy(), fin: '', diaPago: DIA(hoy()), notas: '' }); setPersona(personaVacia())
    setRenta(null); setGarantia(null); setGarantiaPagada(true); setErrores({}); setIncluye([]); setMora({ tipo: 'ninguna', valor: null, gracia: 3 })
  }, [abierta, unidadId])
  // Al elegir el espacio se propone su renta; la garantía suele ser un mes.
  useEffect(() => {
    const u = libres?.find((x) => x.id === f.unidad)
    if (u && u.renta_sugerida) { setRenta((r) => r ?? u.renta_sugerida); setGarantia((g) => g ?? u.renta_sugerida) }
  }, [f.unidad, libres])

  const cambiar = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v, ...(k === 'inicio' && typeof v === 'string' ? { diaPago: DIA(v) } : {}) }))

  const guardar = () => {
    const e: Record<string, string> = validarPersona(persona)
    if (!f.unidad) e.unidad = 'Elige qué espacio alquila.'
    if (!renta) e.renta = 'Escribe cuánto paga al mes.'
    if (f.fin && f.fin <= f.inicio) e.fin = 'La fecha de fin debe ser después del inicio.'
    if (mora.tipo !== 'ninguna' && !mora.valor) e.mora = 'Escribe el monto de la mora o elige «Sin mora».'
    setErrores(e)
    if (Object.keys(e).length) { document.querySelector('[role=dialog] [role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
    correr(async () => {
      await D.crearContrato({
        inquilino: { ...aGuardar(persona), notas: f.notas.trim() || null },
        unidadId: f.unidad, inicio: f.inicio, fin: f.fin || null, renta: renta!, garantia: garantia ?? 0, diaPago: f.diaPago, garantiaPagada,
        incluye: incluye.join(',') || null, moraTipo: mora.tipo, moraValor: mora.valor ?? 0, diasGracia: mora.gracia,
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
          <CamposPersona p={persona} cambiar={setPersona} errores={errores} />

          <h3 className="mt-2 font-display text-lg font-bold">El acuerdo</h3>
          <Campo etiqueta="¿Qué espacio alquila?" error={errores.unidad}>
            <Seleccion value={f.unidad} onChange={(e) => { cambiar('unidad', e.target.value); setRenta(null); setGarantia(null) }}>
              <option value="">Elige un espacio libre…</option>
              {gruposLibres(libres ?? []).map((g) => (
                <optgroup key={g.titulo} label={g.titulo}>
                  {g.unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre}{u.bano ? ` · ${BANOS[u.bano].toLowerCase()}` : ''}{u.renta_sugerida ? ` · ${soles(u.renta_sugerida)}` : ''}</option>)}
                </optgroup>
              ))}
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
          <Campo etiqueta="¿Qué servicios ya van incluidos en la renta?" ayuda="A estos no se les cobrará aparte cuando agregues agua, luz o internet." grupo>
            <Etiquetas etiqueta="Servicios incluidos" opciones={SERVICIOS_INCLUIBLES} valor={incluye} cambiar={setIncluye} />
          </Campo>
          <CamposMora mora={mora} cambiar={setMora} />
          {errores.mora && <p className="text-sm font-semibold text-bad" role="alert">{errores.mora}</p>}
          <Campo etiqueta="Notas (opcional)"><AreaTexto value={f.notas} onChange={(e) => cambiar('notas', e.target.value)} placeholder="Ej.: incluye cochera, mascota permitida…" /></Campo>
        </div>
      )}
    </Hoja>
  )
}

function gruposLibres(l: Awaited<ReturnType<typeof D.unidadesLibres>>) {
  const g: { titulo: string; unidades: typeof l }[] = []
  for (const u of l) {
    const titulo = u.piso ? `${u.propiedad} · ${nombrePiso(u.piso)}` : u.propiedad
    let x = g.find((y) => y.titulo === titulo)
    if (!x) g.push((x = { titulo, unidades: [] }))
    x.unidades.push(u)
  }
  return g
}

/** Contrato de alquiler para imprimir. Es un modelo referencial. */
function ContratoDoc({ i, firma }: { i: D.InquilinoVista; firma: string }) {
  const p: React.CSSProperties = { fontSize: 14.5, lineHeight: 1.75, margin: '0 0 12px', textAlign: 'justify' }
  return (
    <div style={{ fontFamily: 'Inter Variable, system-ui, sans-serif', color: '#1c1917', maxWidth: 680 }}>
      <h1 style={{ fontSize: 20, textAlign: 'center', margin: '0 0 22px' }}>CONTRATO DE ARRENDAMIENTO</h1>
      <p style={p}>Conste por el presente documento el contrato de arrendamiento que celebran, de una parte, <b>{firma}</b>, a quien se denominará <b>EL ARRENDADOR</b>; y de la otra parte, <b>{i.nombre}</b>{i.documento ? <>, identificado(a) con {TIPOS_DOCUMENTO[i.tipo_documento] ?? 'documento'} N.° <b>{i.documento}</b></> : null}, a quien se denominará <b>EL ARRENDATARIO</b>, en los términos siguientes:</p>
      <p style={p}><b>PRIMERA — Objeto.</b> EL ARRENDADOR da en alquiler a EL ARRENDATARIO el espacio <b>{i.unidad}</b>{i.piso ? <>, en el <b>{nombrePiso(i.piso).toLowerCase()}</b>,</> : null} ubicado en <b>{i.propiedad}</b>{i.direccion ? <> ({i.direccion})</> : null}{i.bano ? <>, con {BANOS[i.bano].toLowerCase()}</> : null}, para uso de vivienda o el uso que las partes acuerden.{i.ocupantes > 1 ? <> Vivirán en él {i.ocupantes} personas.</> : null}</p>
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

  const [d, setD] = useState<Persona>(personaVacia())
  const [errD, setErrD] = useState<Record<string, string>>({})
  const [k, setK] = useState<{ renta: number | null; diaPago: number; fin: string; incluye: string[]; mora: Mora }>({ renta: null, diaPago: 1, fin: '', incluye: [], mora: { tipo: 'ninguna', valor: null, gracia: 3 } })
  const [acta, setActa] = useState<'entrega' | 'devolucion' | null>(null)
  const [garantiaHoja, setGarantiaHoja] = useState(false)
  const { datos: cuenta } = useDatos(() => (i?.contrato_id ? D.estadoDeCuenta(i.contrato_id) : Promise.resolve(null)), [i?.contrato_id])
  const { datos: actas } = useDatos(() => (i?.contrato_id ? D.actasDeContrato(i.contrato_id) : Promise.resolve([])), [i?.contrato_id])
  const [finFecha, setFinFecha] = useState(hoy())
  useEffect(() => {
    if (!i) return
    setD(personaDe(i)); setErrD({})
    setK({ renta: i.renta, diaPago: i.dia_pago ?? 1, fin: i.fin ?? '', incluye: aLista(i.incluye), mora: { tipo: (i.mora_tipo ?? 'ninguna') as Mora['tipo'], valor: i.mora_valor || null, gracia: i.dias_gracia ?? 0 } })
  }, [i?.id, modo]) // eslint-disable-line react-hooks/exhaustive-deps

  const firma = perfil?.firma || perfil?.nombre || 'El arrendador'
  const pendientes = (cargos ?? []).filter((c) => c.saldo > 0 && c.vence <= hoy())
  const activo = i?.estado === 'activo'

  const pie = !i ? undefined : modo === 'datos' ? (
    <Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      const e = validarPersona(d); setErrD(e)
      if (Object.keys(e).length) throw new Error(Object.values(e)[0])
      await D.guardarInquilino(i.id, aGuardar(d)); setModo('ver')
    }, 'Datos guardados')}>Guardar cambios</Boton>
  ) : modo === 'contrato' ? (
    <Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      if (!k.renta) throw new Error('Escribe la renta.')
      if (k.mora.tipo !== 'ninguna' && !k.mora.valor) throw new Error('Escribe el monto de la mora o elige «Sin mora».')
      await D.editarContrato(i.contrato_id!, { renta: k.renta, diaPago: k.diaPago, fin: k.fin || null, incluye: k.incluye.join(',') || null, moraTipo: k.mora.tipo, moraValor: k.mora.valor ?? 0, diasGracia: k.mora.gracia }); setModo('ver')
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
              {i.documento && <div className="text-muted">{TIPOS_DOCUMENTO[i.tipo_documento] ?? 'DNI'} {i.documento}</div>}
              {i.correo && <div className="truncate text-muted">{i.correo}</div>}
              {i.unidad && detalleEspacio(i) && <div className="text-muted">{i.unidad} · {detalleEspacio(i)}</div>}
            </div>
            <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => setModo('datos')}>Editar</Boton>
            {(i.ocupacion || i.trabajo || i.ocupantes > 1 || i.mascotas || i.procedencia || i.referencia || i.notas) && (
              <dl className="grid w-full grid-cols-1 gap-x-6 gap-y-2 border-t border-line pt-3 text-[15px] sm:grid-cols-2">
                {(i.ocupacion || i.trabajo) && <div><dt className="text-sm text-muted">Se dedica a</dt><dd className="font-semibold">{[i.ocupacion, i.trabajo].filter(Boolean).join(' · ')}</dd></div>}
                <div><dt className="text-sm text-muted">Viven</dt><dd className="font-semibold">{i.ocupantes === 1 ? '1 persona' : `${i.ocupantes} personas`}{i.mascotas ? ` · ${i.mascotas}` : ''}</dd></div>
                {i.procedencia && <div><dt className="text-sm text-muted">Vivía en</dt><dd className="font-semibold">{i.procedencia}</dd></div>}
                {i.referencia && <div><dt className="text-sm text-muted">Llegó por</dt><dd className="font-semibold">{i.referencia}</dd></div>}
                {i.notas && <div className="sm:col-span-2"><dt className="text-sm text-muted">Notas</dt><dd>{i.notas}</dd></div>}
              </dl>
            )}
          </div>
          {i.emergencia_nombre || i.emergencia_celular ? (
            <div className="-mt-3 flex flex-wrap items-center gap-3 rounded-3xl bg-warn-tint/60 p-4">
              <span className="text-warn"><Icono n="alerta" size={20} /></span>
              <span className="min-w-0 flex-1 text-[15px]"><span className="block text-sm text-muted">En caso de emergencia</span>
                <b>{i.emergencia_nombre ?? 'Contacto'}</b>{i.emergencia_relacion ? ` (${i.emergencia_relacion})` : ''}{i.emergencia_celular ? ` · ${i.emergencia_celular}` : ''}</span>
              {i.emergencia_celular && <Boton tam="sm" variante="fantasma" icono="telefono" onClick={() => abrirAfuera(`tel:${i.emergencia_celular!.replace(/\s/g, '')}`)}>Llamar</Boton>}
            </div>
          ) : activo && (
            <button onClick={() => setModo('datos')} className="-mt-3 self-start text-sm font-semibold text-ren-ink underline underline-offset-4">Agregar contacto de emergencia</button>
          )}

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
                {i.fin && <div><dt className="text-sm text-muted">Hasta</dt><dd className="font-bold">{fechaLarga(i.fin)}</dd></div>}
                <div className="col-span-2"><dt className="text-sm text-muted">Mora</dt><dd className="font-bold">{textoMora(i.mora_tipo, i.mora_valor, i.dias_gracia)}</dd></div>
                {i.incluye && <div className="col-span-2"><dt className="text-sm text-muted">Incluye</dt><dd className="font-bold">{aLista(i.incluye).map((x) => SERVICIOS_INCLUIBLES[x] ?? x).join(', ')}</dd></div>}
              </dl>
              {!activo && (i.garantia ?? 0) > 0 && (
                i.garantia_devuelta != null
                  ? <p className="mt-3 rounded-2xl bg-ok-tint p-3 text-[15px] text-ok">Garantía devuelta: {soles(i.garantia_devuelta)}{i.garantia_descuento ? ` (descontaste ${soles(i.garantia_descuento)}${i.garantia_nota ? `: ${i.garantia_nota}` : ''})` : ''}.</p>
                  : <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-warn-tint p-3 text-[15px] text-warn"><span className="flex-1">Falta registrar la devolución de la garantía.</span><Boton tam="sm" variante="primario" onClick={() => setGarantiaHoja(true)}>Devolver garantía</Boton></div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {puede && <Boton tam="sm" variante="suave" icono="contrato" onClick={() => imprimir(<ContratoDoc i={i} firma={firma} />)}>Imprimir contrato</Boton>}
                <Boton tam="sm" variante="suave" icono="llave" onClick={() => setActa('entrega')}>{actas?.some((a) => a.tipo === 'entrega') ? 'Acta de entrega ✓' : 'Acta de entrega'}</Boton>
                {!activo && <Boton tam="sm" variante="suave" icono="llave" onClick={() => setActa('devolucion')}>{actas?.some((a) => a.tipo === 'devolucion') ? 'Acta de devolución ✓' : 'Acta de devolución'}</Boton>}
                {activo && <>
                  <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => setModo('contrato')}>Editar contrato</Boton>
                  <Boton tam="sm" variante="fantasma" icono="mas2" onClick={() => setSuelto(i.contrato_id)}>Agregar cobro</Boton>
                  <Boton tam="sm" variante="peligro" onClick={() => { setFinFecha(hoy()); setModo('terminar') }}>Terminar</Boton>
                </>}
              </div>
            </section>
          )}

          {cuenta && cuenta.cargos.length > 0 && (
            <section className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
              <div className="num flex flex-1 flex-wrap gap-x-6 gap-y-1">
                <span><span className="block text-sm text-muted">Pagó en total</span><b>{soles(cuenta.pagado)}</b></span>
                <span><span className="block text-sm text-muted">Saldo</span><b className={cuenta.saldo > 0 ? 'text-bad' : 'text-ok'}>{soles(cuenta.saldo)}</b></span>
                {cuenta.vencido > 0 && <span><span className="block text-sm text-muted">Vencido</span><b className="text-bad">{soles(cuenta.vencido)}</b></span>}
              </div>
              <div className="flex gap-2">
                <Boton tam="sm" variante="suave" icono="whatsapp" onClick={() => abrirAfuera(enlaceWhatsApp(i.celular, textoEstadoCuenta(i.nombre, `${i.unidad} · ${i.propiedad}`, firma, cuenta)))}>Estado de cuenta</Boton>
                {puede && <Boton tam="sm" variante="fantasma" icono="imprimir" aria-label="Imprimir estado de cuenta" onClick={() => imprimir(<EstadoCuentaDoc inquilino={i.nombre} espacio={`${i.unidad} · ${i.propiedad}`} firma={firma} e={cuenta} />)} />}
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
          <CamposPersona p={d} cambiar={setD} errores={errD} />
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
          <Campo etiqueta="Hasta (opcional)" ayuda="Para renovar, cambia esta fecha."><Entrada type="date" value={k.fin} onChange={(e) => setK({ ...k, fin: e.target.value })} /></Campo>
          <Campo etiqueta="Servicios incluidos en la renta" grupo><Etiquetas etiqueta="Servicios incluidos" opciones={SERVICIOS_INCLUIBLES} valor={k.incluye} cambiar={(v) => setK({ ...k, incluye: v })} /></Campo>
          <CamposMora mora={k.mora} cambiar={(m) => setK({ ...k, mora: m })} />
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
      {i?.contrato_id && <>
        <HojaActa abierta={!!acta} cerrar={() => setActa(null)} contratoId={i.contrato_id} tipo={acta ?? 'entrega'} imprimir={puede ? imprimir : undefined}
          datosDoc={{ inquilino: i.nombre, espacio: `${i.unidad} · ${i.propiedad}`, firma }} />
        <HojaGarantia abierta={garantiaHoja} cerrar={() => setGarantiaHoja(false)} contratoId={i.contrato_id} garantia={i.garantia ?? 0} deuda={cuenta?.vencido ?? 0} />
      </>}
      {dialogo}
      {portal}
    </Hoja>
  )
}
