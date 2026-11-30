import { useEffect, useRef, useState } from 'react'
import { Boton, Campo, Entrada, Hoja, Icono, Pastillas, Titulo, enAndroid, enEscritorio, guardarArchivo, hoy, useAccion, useConfirmar, type NombreIcono } from '@miorbita/ui'
import * as D from '../db/datos'
import { URL_MIORBITA, ir, useDatos, type Ruta } from '../lib/app'

function Opcion({ icono, titulo, texto, onClick, href }: { icono: NombreIcono; titulo: string; texto: string; onClick?: () => void; href?: string }) {
  const cuerpo = (
    <>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-app-tint text-app-ink"><Icono n={icono} size={22} /></span>
      <span className="min-w-0 flex-1"><b className="block text-[16px]">{titulo}</b><span className="text-sm text-muted">{texto}</span></span>
      <Icono n="der" size={20} className="text-muted" />
    </>
  )
  const cls = 'flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 ring-line hover:ring-app'
  return <li>{href ? <a href={href} className={cls}>{cuerpo}</a> : <button onClick={onClick} className={cls}>{cuerpo}</button>}</li>
}

const HERRAMIENTAS: [Ruta, NombreIcono, string, string][] = [
  ['prestamos', 'prestamo', 'Préstamos', 'Lo que te deben y lo que debes, con cuotas.'],
  ['metas', 'meta', 'Metas de ahorro', 'Cuánto guardar al mes para llegar.'],
  ['presupuesto', 'categorias', 'Presupuesto', 'Topes por categoría con avisos.'],
  ['fijos', 'repetir', 'Pagos fijos', 'Luz, internet, alquiler, sueldo.'],
  ['reportes', 'reportes', '¿Cómo te fue?', 'Evaluación del mes y consejos.'],
  ['cuentas', 'tarjeta', 'Cuentas y tarjetas', 'Saldos, ajustes y fechas de pago.'],
]

export function Mas() {
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [hoja, setHoja] = useState<null | 'perfil' | 'pin' | 'personas' | 'categorias'>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const { correr } = useAccion()
  const { confirmar, dialogo } = useConfirmar()

  const respaldar = () => correr(async () => {
    await guardarArchivo(`orbi-finanzas-respaldo-${hoy()}.json`, JSON.stringify(await D.exportarRespaldo(), null, 1))
  }, enAndroid() ? undefined : 'Respaldo descargado')
  const restaurar = async (f: File) => {
    if (!(await confirmar('¿Restaurar este respaldo?', `Se reemplazará TODO lo que hay ahora en este equipo por el contenido de «${f.name}». Si no estás seguro, descarga primero un respaldo de lo actual.`, 'Sí, restaurar'))) return
    correr(async () => D.importarRespaldo(JSON.parse(await f.text())), 'Respaldo restaurado')
  }

  return (
    <div>
      <Titulo titulo="Más" />
      <h2 className="mb-3 text-[15px] font-bold text-muted lg:hidden">Herramientas</h2>
      <ul className="mb-8 grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
        {HERRAMIENTAS.map(([r, i, t, x]) => <Opcion key={r} icono={i} titulo={t} texto={x} onClick={() => ir(r)} />)}
      </ul>
      <h2 className="mb-3 text-[15px] font-bold text-muted">Ajustes y respaldo</h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Opcion icono="persona" titulo={perfil?.nombre ?? 'Tu nombre'} texto="Cambiar cómo te llamas." onClick={() => setHoja('perfil')} />
        <Opcion icono="inquilinos" titulo="Personas" texto="Con quién compartes la plata (pareja, familia)." onClick={() => setHoja('personas')} />
        <Opcion icono="categorias" titulo="Categorías" texto="Crea las tuyas y enseña a Orbi tus palabras." onClick={() => setHoja('categorias')} />
        <Opcion icono="candado" titulo={perfil?.pinHash ? 'Cambiar o quitar PIN' : 'Poner PIN'} texto="Pide 4 números al abrir." onClick={() => setHoja('pin')} />
        <Opcion icono="respaldo" titulo="Descargar copia de seguridad" texto={enAndroid() ? 'Guárdala en Drive o envíatela por WhatsApp.' : 'Un archivo con todos tus datos.'} onClick={respaldar} />
        <Opcion icono="restaurar" titulo="Restaurar copia" texto="Para pasar tus datos a otro equipo." onClick={() => archivo.current?.click()} />
        {!enEscritorio() && !enAndroid() && <Opcion icono="orbita" titulo="Volver a MiÓrbita" texto="Tus otras apps." href={URL_MIORBITA} />}
      </ul>
      <input ref={archivo} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) restaurar(f); e.target.value = '' }} />
      <p className="mt-8 flex items-center gap-2 text-sm text-muted"><Icono n="candado" size={16} />Tus datos se guardan solo en este equipo. Haz una copia de seguridad cada cierto tiempo.</p>
      <HojaPerfil abierta={hoja === 'perfil'} nombre={perfil?.nombre ?? ''} cerrar={() => setHoja(null)} />
      <HojaPin abierta={hoja === 'pin'} tiene={!!perfil?.pinHash} cerrar={() => setHoja(null)} />
      <HojaPersonas abierta={hoja === 'personas'} cerrar={() => setHoja(null)} />
      <HojaCategorias abierta={hoja === 'categorias'} cerrar={() => setHoja(null)} />
      {dialogo}
    </div>
  )
}

function HojaPerfil({ abierta, nombre, cerrar }: { abierta: boolean; nombre: string; cerrar: () => void }) {
  const [n, setN] = useState('')
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (abierta) setN(nombre) }, [abierta, nombre])
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Tu nombre" pie={<Boton variante="secundario" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
      if (n.trim().length < 2) throw new Error('Escribe tu nombre.'); await D.guardarNombre(n.trim()); cerrar()
    }, 'Guardado')}>Guardar</Boton>}>
      <Campo etiqueta="¿Cómo te llamas?"><Entrada value={n} onChange={(e) => setN(e.target.value)} autoComplete="name" /></Campo>
    </Hoja>
  )
}

function HojaPin({ abierta, tiene, cerrar }: { abierta: boolean; tiene: boolean; cerrar: () => void }) {
  const [pin, setPin] = useState('')
  const { correr, ocupado } = useAccion()
  useEffect(() => { if (abierta) setPin('') }, [abierta])
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={tiene ? 'Cambiar PIN' : 'Poner PIN'}
      pie={<div className="flex gap-2">
        {tiene && <Boton variante="peligro" disabled={ocupado} onClick={() => correr(async () => { await D.ponerPin(null); cerrar() }, 'PIN quitado')}>Quitar PIN</Boton>}
        <Boton variante="secundario" className="flex-1" cargando={ocupado} onClick={() => correr(async () => { if (!/^\d{4}$/.test(pin)) throw new Error('El PIN tiene 4 números.'); await D.ponerPin(pin); cerrar() }, 'PIN guardado')}>Guardar</Boton>
      </div>}>
      <Campo etiqueta="Nuevo PIN"><Entrada value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" type="password" autoComplete="new-password" placeholder="••••" className="text-center text-2xl tracking-[.6em]" /></Campo>
    </Hoja>
  )
}

const COLORES = ['#10b981', '#ec4899', '#6366f1', '#f59e0b', '#0ea5e9', '#ef4444']
function HojaPersonas({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const { datos: personas } = useDatos(() => D.listaPersonas(), [abierta])
  const [nueva, setNueva] = useState('')
  const { correr, ocupado } = useAccion()
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo="Personas" sub="Cada una puede tener sus cuentas y ver cuánto gastó.">
      <ul className="mb-5 flex flex-col gap-2">
        {(personas ?? []).map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
            <span className="h-4 w-4 rounded-full" style={{ background: p.color }} /><b className="flex-1">{p.nombre}</b>{p.es_yo && <span className="text-sm text-muted">Tú</span>}
            {!p.es_yo && <div className="flex gap-1">{COLORES.map((c) => <button key={c} aria-label={`Color ${c}`} aria-pressed={p.color === c} onClick={() => correr(() => D.guardarPersona({ id: p.id, nombre: p.nombre, color: c }))}
              className={`h-6 w-6 rounded-full ${p.color === c ? 'ring-2 ring-ink ring-offset-2' : ''}`} style={{ background: c }} />)}</div>}
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); correr(async () => { if (nueva.trim().length < 2) throw new Error('Escribe su nombre.'); await D.guardarPersona({ nombre: nueva.trim(), color: COLORES[(personas?.length ?? 0) % COLORES.length] }); setNueva('') }, 'Persona agregada') }}>
        <Entrada value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Nombre (ej.: Yanely)" aria-label="Nombre de la persona" />
        <Boton type="submit" variante="secundario" icono="mas2" cargando={ocupado}>Agregar</Boton>
      </form>
    </Hoja>
  )
}

function HojaCategorias({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const { datos: cats } = useDatos(() => D.listaCategorias(), [abierta])
  const [tipo, setTipo] = useState<'gasto' | 'ingreso'>('gasto')
  const [ed, setEd] = useState<{ id?: string; nombre: string; emoji: string; palabras: string; presupuesto: number | null } | null>(null)
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  const guardar = () => correr(async () => {
    if (!ed!.nombre.trim()) throw new Error('Ponle un nombre.')
    await D.guardarCategoria({ id: ed!.id, nombre: ed!.nombre.trim(), tipo, emoji: ed!.emoji.trim() || '📦', palabras: ed!.palabras, presupuesto: ed!.presupuesto }); setEd(null)
  }, 'Categoría guardada')
  return (
    <Hoja abierta={abierta} cerrar={() => { setEd(null); cerrar() }} titulo="Categorías" ancha>
      {ed ? (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-[88px_1fr] gap-3">
            <Campo etiqueta="Ícono"><Entrada value={ed.emoji} onChange={(e) => setEd({ ...ed, emoji: e.target.value.slice(0, 4) })} className="text-center text-2xl" /></Campo>
            <Campo etiqueta="Nombre"><Entrada value={ed.nombre} onChange={(e) => setEd({ ...ed, nombre: e.target.value })} placeholder="Ej.: Gimnasio" /></Campo>
          </div>
          <Campo etiqueta="Palabras que la reconocen" ayuda="Separadas por coma. Si escribes o dices una de estas, Orbi elige esta categoría."><Entrada value={ed.palabras} onChange={(e) => setEd({ ...ed, palabras: e.target.value })} placeholder="gym, gimnasio, smartfit" /></Campo>
          <div className="flex gap-2">
            {ed.id && <Boton variante="peligro" icono="borrar" aria-label="Borrar categoría" onClick={async () => { if (await confirmar(`¿Borrar «${ed.nombre}»?`, 'Solo se puede si no tiene movimientos.', 'Borrar')) correr(async () => { await D.borrarCategoria(ed.id!); setEd(null) }, 'Categoría borrada') }} />}
            <Boton variante="fantasma" onClick={() => setEd(null)}>Cancelar</Boton>
            <Boton variante="secundario" className="flex-1" cargando={ocupado} onClick={guardar}>Guardar</Boton>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <Pastillas etiqueta="Tipo" opciones={{ gasto: 'Gastos', ingreso: 'Ingresos' }} valor={tipo} cambiar={setTipo} />
            <Boton variante="suave" icono="mas2" onClick={() => setEd({ nombre: '', emoji: '📦', palabras: '', presupuesto: null })}>Nueva</Boton>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(cats ?? []).filter((c) => c.tipo === tipo).map((c) => (
              <li key={c.id}><button onClick={() => setEd({ id: c.id, nombre: c.nombre, emoji: c.emoji, palabras: c.palabras ?? '', presupuesto: c.presupuesto })}
                className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-line hover:ring-app">
                <span className="text-2xl" aria-hidden>{c.emoji}</span><span className="min-w-0 flex-1"><b className="block">{c.nombre}</b><span className="block truncate text-[13px] text-muted">{c.palabras || 'Sin palabras'}</span></span><Icono n="editar" size={18} className="text-muted" />
              </button></li>
            ))}
          </ul>
        </>
      )}
      {dialogo}
    </Hoja>
  )
}
