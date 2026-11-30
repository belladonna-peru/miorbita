import { useEffect, useState } from 'react'
import { Boton, Campo, Chip, Entrada, Hoja, Icono, Monto, Pastillas, Seleccion, Titulo, fechaCorta, soles, useAccion, type NombreIcono } from '@miorbita/ui'
import * as D from '../db/datos'
import { useDatos } from '../lib/app'
import { useAnotar } from '../components/anotar'
import { Barra, Caja } from '../components/piezas'

const ICONO: Record<string, NombreIcono> = { efectivo: 'billetera', billetera: 'telefono', banco: 'espacios', ahorro: 'meta', tarjeta: 'tarjeta' }
type Tarjeta = Awaited<ReturnType<typeof D.detalleTarjetas>>[number]

export function Cuentas() {
  const anotar = useAnotar()
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [])
  const { datos: tarjetas } = useDatos(() => D.detalleTarjetas(), [])
  const { datos: personas } = useDatos(() => D.listaPersonas(), [])
  const { datos: pat } = useDatos(() => D.patrimonio(), [])
  const [editar, setEditar] = useState<D.CuentaVista | 'nueva' | null>(null)
  const [ajustar, setAjustar] = useState<D.CuentaVista | null>(null)
  const normales = (cuentas ?? []).filter((c) => c.tipo !== 'tarjeta' && !c.es_meta)
  const grupos = (personas ?? []).map((p) => ({ p, cuentas: normales.filter((c) => c.persona_id === p.id) })).filter((g) => g.cuentas.length)
  const sinDueno = normales.filter((c) => !c.persona_id)
  if (sinDueno.length) grupos.push({ p: { id: '', nombre: 'Compartidas', color: '#9ca3af', es_yo: false }, cuentas: sinDueno })
  const varios = (personas?.length ?? 0) > 1

  return (
    <div>
      <Titulo titulo="Cuentas y tarjetas" sub={pat ? `Tienes ${soles(pat.disponible + pat.ahorro)} y debes ${soles(pat.tarjetas + pat.debo)}.` : undefined}
        accion={<div className="flex flex-wrap gap-2">
          <Boton variante="fantasma" icono="mover" onClick={() => anotar({ tipo: 'traspaso' })}>Mover plata</Boton>
          <Boton variante="secundario" icono="mas2" onClick={() => setEditar('nueva')}>Nueva cuenta</Boton>
        </div>} />

      <div className="flex flex-col gap-6">
        {grupos.map((g) => (
          <section key={g.p.id} aria-label={varios ? `Cuentas de ${g.p.nombre}` : 'Tus cuentas'}>
            {varios && <h2 className="mb-2 flex items-center gap-2 text-[15px] font-bold"><span className="h-3 w-3 rounded-full" style={{ background: g.p.color }} />{g.p.nombre}<span className="num font-semibold text-muted">· {soles(g.cuentas.reduce((s, c) => s + c.saldo, 0))}</span></h2>}
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {g.cuentas.map((c) => (
                <li key={c.id}>
                  <Caja className="flex h-full flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-app-tint text-app-ink"><Icono n={ICONO[c.tipo] ?? 'billetera'} size={22} /></span>
                      <div className="min-w-0 flex-1"><b className="block truncate text-[16px]">{c.nombre}</b><span className="text-[13px] text-muted">{D.TIPOS_CUENTA[c.tipo]}</span></div>
                    </div>
                    <p className={`num font-display text-3xl font-bold ${c.saldo < 0 ? 'text-bad' : ''}`}>{soles(c.saldo)}</p>
                    <div className="mt-auto flex flex-wrap gap-2">
                      <Boton tam="sm" variante="suave" onClick={() => setAjustar(c)}>Ajustar saldo</Boton>
                      <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => setEditar(c)}>Editar</Boton>
                    </div>
                  </Caja>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section aria-label="Tarjetas de crédito">
          <h2 className="mb-2 font-display text-xl font-bold">Tarjetas de crédito</h2>
          {tarjetas?.length ? (
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">{tarjetas.map((t) => <TarjetaCredito key={t.id} t={t} editar={() => setEditar(t)} ajustar={() => setAjustar(t)} />)}</ul>
          ) : (
            <Caja className="bg-paper"><p className="text-[15px] text-muted">¿Usas tarjeta de crédito? Agrégala con su día de corte y de pago: te diremos cuánto pagar y cuándo, para que no pagues intereses.</p>
              <Boton className="mt-3" variante="suave" icono="tarjeta" onClick={() => setEditar('nueva')}>Agregar tarjeta</Boton></Caja>
          )}
        </section>
      </div>
      <HojaCuenta cuenta={editar} cerrar={() => setEditar(null)} personas={personas ?? []} />
      <HojaAjuste cuenta={ajustar} cerrar={() => setAjustar(null)} />
    </div>
  )
}

function TarjetaCredito({ t, editar, ajustar }: { t: Tarjeta; editar: () => void; ajustar: () => void }) {
  const anotar = useAnotar()
  return (
    <li>
      <Caja className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink text-white"><Icono n="tarjeta" size={22} /></span>
          <div className="min-w-0 flex-1"><b className="block truncate text-[16px]">{t.nombre}</b><span className="text-[13px] text-muted">{t.persona ?? 'Tarjeta de crédito'}</span></div>
          {t.diasParaPagar != null && t.deuda > 0 && <Chip tono={t.diasParaPagar <= 1 ? 'bad' : t.diasParaPagar <= 5 ? 'warn' : 'neutro'}>{t.diasParaPagar === 0 ? 'Paga hoy' : `Paga en ${t.diasParaPagar} días`}</Chip>}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><p className="text-[13px] font-semibold text-muted">Debes</p><p className="num font-display text-3xl font-bold">{soles(t.deuda)}</p></div>
          {t.linea ? <p className="text-right text-[13px] text-muted">Línea {soles(t.linea)}<br />Disponible <b className="num text-ink">{soles(Math.max(0, t.linea - t.deuda))}</b></p> : null}
        </div>
        {t.linea ? <div><Barra valor={t.deuda} total={t.linea} etiqueta="Uso de la línea" /><p className="mt-1 text-[13px] text-muted">Usas el {Math.round((t.uso ?? 0) * 100)}% {t.uso != null && t.uso >= 0.7 ? '— trata de bajar del 30%' : ''}</p></div> : null}
        {t.ciclo ? (
          <dl className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center text-[13px]">
            <div><dt className="text-muted">Cerró</dt><dd className="font-bold">{fechaCorta(t.ciclo.ultimoCorte)}</dd></div>
            <div><dt className="text-muted">Pagar hasta</dt><dd className="font-bold">{fechaCorta(t.ciclo.pagar)}</dd></div>
            <div><dt className="text-muted">Próximo corte</dt><dd className="font-bold">{fechaCorta(t.ciclo.proximoCorte)}</dd></div>
          </dl>
        ) : <p className="text-[13px] text-muted">Pon el día de corte y de pago para saber cuándo pagar.</p>}
        {t.ciclo && t.consumoCiclo > 0 && <p className="text-[13px] text-muted">Desde el último corte gastaste <b className="num text-ink">{soles(t.consumoCiclo)}</b>: eso se paga en el siguiente estado de cuenta.</p>}
        <div className="flex flex-wrap gap-2">
          <Boton tam="sm" variante="secundario" icono="check" disabled={t.deuda <= 0} onClick={() => anotar({ tipo: 'traspaso', cuentaDestinoId: t.id, monto: Math.max(0, t.deuda - t.consumoCiclo) || t.deuda, nota: `Pago ${t.nombre}` })}>Pagar tarjeta</Boton>
          <Boton tam="sm" variante="suave" onClick={ajustar}>Ajustar deuda</Boton>
          <Boton tam="sm" variante="fantasma" icono="editar" onClick={editar}>Editar</Boton>
        </div>
      </Caja>
    </li>
  )
}

function HojaCuenta({ cuenta, cerrar, personas }: { cuenta: D.CuentaVista | 'nueva' | null; cerrar: () => void; personas: { id: string; nombre: string; es_yo: boolean }[] }) {
  const nueva = cuenta === 'nueva'
  const c = cuenta && cuenta !== 'nueva' ? cuenta : null
  const [f, setF] = useState({ nombre: '', tipo: 'banco', personaId: '', saldo: null as number | null, linea: null as number | null, diaCorte: '', diaPago: '' })
  const { correr, ocupado } = useAccion()
  useEffect(() => {
    if (!cuenta) return
    setF(c ? { nombre: c.nombre, tipo: c.tipo, personaId: c.persona_id ?? '', saldo: null, linea: c.linea, diaCorte: c.dia_corte ? String(c.dia_corte) : '', diaPago: c.dia_pago ? String(c.dia_pago) : '' }
      : { nombre: '', tipo: 'banco', personaId: personas.find((p) => p.es_yo)?.id ?? '', saldo: null, linea: null, diaCorte: '', diaPago: '' })
  }, [cuenta]) // eslint-disable-line react-hooks/exhaustive-deps
  const dia = (s: string) => { const n = Number(s); return n >= 1 && n <= 31 ? n : null }
  const tarjeta = f.tipo === 'tarjeta'
  const guardar = () => correr(async () => {
    if (!f.nombre.trim()) throw new Error('Ponle un nombre, por ejemplo «BCP» o «Visa Interbank».')
    await D.guardarCuenta({ id: c?.id, nombre: f.nombre.trim(), tipo: f.tipo, personaId: f.personaId || null, saldoInicial: f.saldo ?? 0,
      linea: tarjeta ? f.linea : null, diaCorte: tarjeta ? dia(f.diaCorte) : null, diaPago: tarjeta ? dia(f.diaPago) : null })
    cerrar()
  }, nueva ? 'Cuenta creada' : 'Cuenta guardada')
  const archivar = () => correr(async () => { await D.archivarCuenta(c!.id); cerrar() }, 'Cuenta archivada')

  return (
    <Hoja abierta={!!cuenta} cerrar={cerrar} titulo={nueva ? 'Nueva cuenta' : 'Editar cuenta'}
      pie={<div className="flex gap-2">{c && <Boton variante="peligro" onClick={archivar} disabled={ocupado}>Archivar</Boton>}<Boton variante="secundario" className="flex-1" cargando={ocupado} onClick={guardar}>Guardar</Boton></div>}>
      <div className="flex flex-col gap-5">
        <Campo etiqueta="Nombre"><Entrada value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej.: BCP sueldo, Yape, Visa" /></Campo>
        {nueva && <Campo etiqueta="Tipo" grupo><Pastillas etiqueta="Tipo de cuenta" opciones={D.TIPOS_CUENTA} valor={f.tipo} cambiar={(tipo) => setF({ ...f, tipo })} /></Campo>}
        {personas.length > 1 && (
          <Campo etiqueta="¿De quién es?"><Seleccion value={f.personaId} onChange={(e) => setF({ ...f, personaId: e.target.value })}>
            {personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}<option value="">Compartida</option>
          </Seleccion></Campo>
        )}
        {nueva && <Campo etiqueta={tarjeta ? '¿Cuánto debes hoy?' : '¿Cuánto hay hoy?'}><Monto valor={f.saldo} cambiar={(saldo) => setF({ ...f, saldo })} /></Campo>}
        {tarjeta && (
          <>
            <Campo etiqueta="Línea de crédito (opcional)"><Monto valor={f.linea} cambiar={(linea) => setF({ ...f, linea })} /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Día de corte" ayuda="Sale en tu estado de cuenta."><Entrada inputMode="numeric" value={f.diaCorte} onChange={(e) => setF({ ...f, diaCorte: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="20" /></Campo>
              <Campo etiqueta="Último día de pago"><Entrada inputMode="numeric" value={f.diaPago} onChange={(e) => setF({ ...f, diaPago: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="15" /></Campo>
            </div>
          </>
        )}
      </div>
    </Hoja>
  )
}

function HojaAjuste({ cuenta, cerrar }: { cuenta: D.CuentaVista | null; cerrar: () => void }) {
  const [monto, setMonto] = useState<number | null>(null)
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (cuenta) setMonto(Math.abs(cuenta.saldo)) }, [cuenta])
  const tarjeta = cuenta?.tipo === 'tarjeta'
  return (
    <Hoja abierta={!!cuenta} cerrar={cerrar} titulo={tarjeta ? 'Ajustar deuda' : 'Ajustar saldo'} sub={cuenta?.nombre}
      pie={<Boton variante="secundario" className="w-full" cargando={ocupado} onClick={() => correr(async () => { await D.ajustarSaldo(cuenta!.id, monto ?? 0); cerrar() }, 'Saldo ajustado')}>Guardar</Boton>}>
      <div className="flex flex-col gap-4">
        <p className="text-[15px] text-muted">Mira tu app del banco (o cuenta tu efectivo) y escribe cuánto {tarjeta ? 'debes' : 'hay'} de verdad. Orbi corrige la diferencia sin tocar tus movimientos.</p>
        <Campo etiqueta={tarjeta ? 'Deuda real hoy' : 'Saldo real hoy'}><Monto valor={monto} cambiar={setMonto} className="h-16 text-2xl" /></Campo>
        {cuenta && monto != null && <p className="text-[14px] text-muted">Ahora dice {soles(Math.abs(cuenta.saldo))}. Diferencia: <b className="num text-ink">{soles(monto - Math.abs(cuenta.saldo))}</b></p>}
      </div>
    </Hoja>
  )
}
