import { useEffect, useState } from 'react'
import { Boton, Campo, Chip, Entrada, Hoja, Icono, Monto, Pastillas, Titulo, Vacio, abrirAfuera, enlaceWhatsApp, fechaCorta, fechaLarga, hoy, soles, useAccion, useConfirmar } from '@miorbita/ui'
import * as D from '../db/datos'
import { useDatos } from '../lib/app'
import { ElegirCuenta } from '../components/anotar'
import { Barra, Caja, FilaMov } from '../components/piezas'

export function Prestamos() {
  const { datos: lista } = useDatos(() => D.listaPrestamos(), [])
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [vista, setVista] = useState<'me_deben' | 'debo'>('me_deben')
  const [nuevo, setNuevo] = useState(false)
  const [abonar, setAbonar] = useState<D.PrestamoVista | null>(null)
  const [ver, setVer] = useState<D.PrestamoVista | null>(null)
  const activos = (lista ?? []).filter((p) => p.direccion === vista && !p.cerrado)
  const cerrados = (lista ?? []).filter((p) => p.direccion === vista && p.cerrado)
  const total = (d: string) => (lista ?? []).filter((p) => p.direccion === d && !p.cerrado).reduce((s, p) => s + p.saldo, 0)

  const recordar = (p: D.PrestamoVista) => {
    const msg = `Hola ${p.contraparte.split(' ')[0]}, ¿cómo estás? Te escribo por lo que te presté. ${p.cuotas > 1 ? `La cuota de ${soles(Math.min(p.cuota, p.saldo))}${p.proxima ? ` era para el ${fechaLarga(p.proxima)}` : ''}.` : ''} Falta ${soles(p.saldo)}. ¡Gracias! — ${perfil?.nombre.split(' ')[0] ?? ''}`
    abrirAfuera(enlaceWhatsApp(p.celular, msg.replace(/\s+/g, ' ').trim()))
  }

  return (
    <div>
      <Titulo titulo="Préstamos" sub="Lo que te deben y lo que debes, con sus cuotas." accion={<Boton variante="secundario" icono="mas2" onClick={() => setNuevo(true)}>Nuevo préstamo</Boton>} />
      <div className="mb-5 grid grid-cols-2 gap-3">
        {(['me_deben', 'debo'] as const).map((d) => (
          <button key={d} onClick={() => setVista(d)} aria-pressed={vista === d}
            className={`rounded-[24px] p-4 text-left ring-2 transition-colors ${vista === d ? 'bg-white ring-app' : 'bg-white/60 ring-line hover:ring-black/15'}`}>
            <span className="text-[14px] font-semibold text-muted">{d === 'me_deben' ? 'Te deben' : 'Debes'}</span>
            <b className={`num block font-display text-2xl ${d === 'me_deben' ? 'text-ok' : ''}`}>{soles(total(d))}</b>
          </button>
        ))}
      </div>
      {!activos.length && !cerrados.length ? (
        <Vacio icono="prestamo" titulo={vista === 'me_deben' ? 'Nadie te debe' : 'No debes nada'} texto={vista === 'me_deben' ? 'Cuando prestes plata, anótala aquí y te ayudamos a cobrarla sin incomodar.' : 'Anota tus préstamos del banco o de familia para no olvidar ninguna cuota.'}
          accion={<Boton variante="suave" icono="mas2" onClick={() => setNuevo(true)}>Anotar préstamo</Boton>} />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {activos.map((p) => (
            <li key={p.id}>
              <Caja className="flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-app-tint text-app-ink"><Icono n={p.tipo === 'banco' ? 'espacios' : 'persona'} size={22} /></span>
                  <div className="min-w-0 flex-1"><b className="block truncate text-[16px]">{p.contraparte}</b><span className="text-[13px] text-muted">Desde el {fechaLarga(p.fecha)}{p.nota ? ` · ${p.nota}` : ''}</span></div>
                  {p.atrasado ? <Chip tono="bad">Atrasado</Chip> : p.proxima ? <Chip tono="neutro">Próx. {fechaCorta(p.proxima)}</Chip> : null}
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div><p className="text-[13px] font-semibold text-muted">Falta</p><p className="num font-display text-3xl font-bold">{soles(p.saldo)}</p></div>
                  <p className="text-right text-[13px] text-muted">{p.cuotas > 1 ? <>Cuota {soles(p.cuota)}<br />{p.cuotasPagadas} de {p.cuotas} pagadas</> : <>de {soles(p.total)}</>}{p.total > p.monto && <><br />Intereses {soles(p.total - p.monto)}</>}</p>
                </div>
                <Barra valor={p.pagado} total={p.total} etiqueta="Avance del pago" invertir />
                <div className="flex flex-wrap gap-2">
                  <Boton tam="sm" variante="secundario" icono="check" onClick={() => setAbonar(p)}>{p.direccion === 'me_deben' ? 'Me pagó' : 'Pagué'}</Boton>
                  {p.direccion === 'me_deben' && <Boton tam="sm" variante="suave" icono="whatsapp" onClick={() => recordar(p)}>Recordar</Boton>}
                  <Boton tam="sm" variante="fantasma" onClick={() => setVer(p)}>Ver pagos</Boton>
                </div>
              </Caja>
            </li>
          ))}
          {cerrados.map((p) => (
            <li key={p.id}>
              <button onClick={() => setVer(p)} className="flex w-full items-center gap-3 rounded-[24px] bg-white/60 p-4 text-left ring-1 ring-line">
                <span className="text-ok"><Icono n="check" /></span><span className="flex-1"><b>{p.contraparte}</b> <span className="text-muted">· pagado completo</span></span><b className="num">{soles(p.total)}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
      <HojaNuevo abierta={nuevo} direccion={vista} cerrar={() => setNuevo(false)} />
      <HojaAbono p={abonar} cerrar={() => setAbonar(null)} />
      <HojaVer p={ver} cerrar={() => setVer(null)} />
    </div>
  )
}

function HojaNuevo({ abierta, direccion, cerrar }: { abierta: boolean; direccion: 'me_deben' | 'debo'; cerrar: () => void }) {
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [abierta])
  const vacio = { direccion, contraparte: '', celular: '', tipo: 'persona' as 'persona' | 'banco', monto: null as number | null, total: null as number | null, fecha: hoy(), cuotas: '1', diaPago: '', nota: '', cuentaId: null as string | null, mover: true }
  const [f, setF] = useState(vacio)
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (abierta) setF({ ...vacio, direccion }) }, [abierta]) // eslint-disable-line react-hooks/exhaustive-deps
  const me = f.direccion === 'me_deben'
  const guardar = () => correr(async () => {
    if (!f.monto) throw new Error('Escribe el monto del préstamo.')
    if (f.mover && !f.cuentaId) throw new Error(me ? '¿De qué cuenta salió la plata?' : '¿A qué cuenta entró la plata?')
    const dia = Number(f.diaPago)
    await D.crearPrestamo({ direccion: f.direccion, contraparte: f.contraparte, celular: f.celular, tipo: f.tipo, monto: f.monto, total: f.total, fecha: f.fecha,
      cuotas: Math.max(1, Number(f.cuotas) || 1), diaPago: dia >= 1 && dia <= 31 ? dia : null, nota: f.nota, cuentaId: f.mover ? f.cuentaId : null })
    cerrar()
  }, 'Préstamo anotado')
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Nuevo préstamo" ancha pie={<Boton variante="secundario" className="w-full" tam="lg" cargando={ocupado} onClick={guardar}>Guardar préstamo</Boton>}>
      <div className="flex flex-col gap-5">
        <Pastillas etiqueta="Dirección" opciones={{ me_deben: 'Yo presté', debo: 'Me prestaron' }} valor={f.direccion} cambiar={(direccion) => setF({ ...f, direccion })} />
        {!me && <Pastillas etiqueta="Quién" opciones={{ persona: 'Una persona', banco: 'Banco o financiera' }} valor={f.tipo} cambiar={(tipo) => setF({ ...f, tipo })} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta={me ? '¿A quién?' : f.tipo === 'banco' ? '¿Qué banco?' : '¿Quién te prestó?'}><Entrada value={f.contraparte} onChange={(e) => setF({ ...f, contraparte: e.target.value })} placeholder={f.tipo === 'banco' ? 'Ej.: Caja Huancayo' : 'Nombre'} /></Campo>
          {f.tipo === 'persona' && <Campo etiqueta="Celular (opcional)" ayuda={me ? 'Para recordarle por WhatsApp.' : undefined}><Entrada value={f.celular} inputMode="tel" onChange={(e) => setF({ ...f, celular: e.target.value })} placeholder="987 654 321" /></Campo>}
          <Campo etiqueta="Monto prestado"><Monto valor={f.monto} cambiar={(monto) => setF({ ...f, monto })} /></Campo>
          <Campo etiqueta="Total a devolver (opcional)" ayuda="Si hay intereses. Si lo dejas vacío, es igual al monto."><Monto valor={f.total} cambiar={(total) => setF({ ...f, total })} /></Campo>
          <Campo etiqueta="¿En cuántas cuotas?"><Entrada inputMode="numeric" value={f.cuotas} onChange={(e) => setF({ ...f, cuotas: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></Campo>
          <Campo etiqueta="Día de pago de cada mes (opcional)"><Entrada inputMode="numeric" value={f.diaPago} onChange={(e) => setF({ ...f, diaPago: e.target.value.replace(/\D/g, '').slice(0, 2) })} placeholder="Ej.: 15" /></Campo>
          <Campo etiqueta="Fecha del préstamo"><Entrada type="date" value={f.fecha} max={hoy()} onChange={(e) => setF({ ...f, fecha: e.target.value })} /></Campo>
          <Campo etiqueta="Nota (opcional)"><Entrada value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} placeholder="Ej.: para la moto" /></Campo>
        </div>
        {f.monto && Number(f.cuotas) > 1 ? <p className="rounded-2xl bg-app-tint p-3 text-[14px] text-app-ink">Cada cuota sería de <b className="num">{soles(Math.ceil((f.total && f.total >= f.monto ? f.total : f.monto) / Number(f.cuotas)))}</b>.</p> : null}
        <label className="flex items-center gap-3 text-[15px] font-semibold"><input type="checkbox" className="h-5 w-5 accent-[var(--color-app)]" checked={f.mover} onChange={(e) => setF({ ...f, mover: e.target.checked })} />
          {me ? 'La plata salió de una de mis cuentas' : 'La plata entró a una de mis cuentas'}</label>
        {f.mover && <ElegirCuenta cuentas={(cuentas ?? []).filter((c) => c.tipo !== 'tarjeta')} valor={f.cuentaId} cambiar={(cuentaId) => setF({ ...f, cuentaId })} etiqueta="Cuenta" />}
      </div>
    </Hoja>
  )
}

function HojaAbono({ p, cerrar }: { p: D.PrestamoVista | null; cerrar: () => void }) {
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [p])
  const { datos: ult } = useDatos(() => D.ultimasElecciones(), [p])
  const [monto, setMonto] = useState<number | null>(null)
  const [cuentaId, setCuentaId] = useState<string | null>(null)
  const [fecha, setFecha] = useState(hoy())
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (p) { setMonto(Math.min(p.cuota, p.saldo)); setFecha(hoy()); setCuentaId(null) } }, [p])
  useEffect(() => { if (p && ult?.cuentaId) setCuentaId((c) => c ?? ult.cuentaId) }, [p, ult])
  const me = p?.direccion === 'me_deben'
  return (
    <Hoja abierta={!!p} cerrar={cerrar} titulo={me ? `${p?.contraparte} te pagó` : `Pagaste a ${p?.contraparte}`} sub={p ? `Falta ${soles(p.saldo)}` : undefined}
      pie={<Boton variante="secundario" className="w-full" tam="lg" cargando={ocupado} onClick={() => correr(async () => {
        if (!monto) throw new Error('Escribe cuánto fue.'); if (!cuentaId) throw new Error('Elige la cuenta.')
        await D.abonarPrestamo(p!.id, { monto, cuentaId, fecha }); cerrar()
      }, monto === p?.saldo ? '¡Préstamo pagado completo! 🎉' : 'Pago anotado')}>Guardar</Boton>}>
      <div className="flex flex-col gap-5">
        <Campo etiqueta="¿Cuánto?"><Monto valor={monto} cambiar={setMonto} className="h-16 text-2xl" /></Campo>
        {p && p.saldo !== monto && <Boton tam="sm" variante="suave" className="self-start" onClick={() => setMonto(p.saldo)}>Todo lo que falta ({soles(p.saldo)})</Boton>}
        <Campo etiqueta={me ? '¿A qué cuenta entró?' : '¿De qué cuenta salió?'} grupo>
          <ElegirCuenta cuentas={(cuentas ?? []).filter((c) => c.tipo !== 'tarjeta')} valor={cuentaId} cambiar={setCuentaId} etiqueta="Cuenta" />
        </Campo>
        <Campo etiqueta="Fecha"><Entrada type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} /></Campo>
      </div>
    </Hoja>
  )
}

function HojaVer({ p, cerrar }: { p: D.PrestamoVista | null; cerrar: () => void }) {
  const { datos: movs } = useDatos(() => (p ? D.movimientosDePrestamo(p.id) : Promise.resolve([])), [p])
  const { correr } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  return (
    <Hoja abierta={!!p} cerrar={cerrar} titulo={p?.contraparte ?? ''} sub={p ? `${p.direccion === 'me_deben' ? 'Le prestaste' : 'Te prestó'} ${soles(p.monto)} el ${fechaLarga(p.fecha)}` : undefined}
      pie={<Boton variante="peligro" icono="borrar" onClick={async () => {
        if (await confirmar('¿Borrar este préstamo?', 'Se borran también sus pagos y los saldos de tus cuentas se recalculan.', 'Borrar')) correr(async () => { await D.borrarPrestamo(p!.id); cerrar() }, 'Préstamo borrado')
      }}>Borrar préstamo</Boton>}>
      {movs?.length ? <ul className="divide-y divide-line">{movs.map((m) => <FilaMov key={m.id} m={m} conFecha />)}</ul> : <p className="text-muted">Sin pagos todavía.</p>}
      {dialogo}
    </Hoja>
  )
}
