import { useEffect, useRef, useState } from 'react'
import { Boton, Campo, Entrada, Hoja, Titulo, useAccion, useConfirmar } from '../components/ui'
import { Icono, type NombreIcono } from '../components/iconos'
import * as D from '../db/datos'
import { useDatos } from '../lib/usar'
import { ir } from '../lib/ruta'
import { hoy } from '../lib/formato'
import { URL_MIORBITA, enAndroid, enEscritorio, guardarArchivo } from '../lib/plataforma'

export function Mas() {
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const [editar, setEditar] = useState(false)
  const [pinHoja, setPinHoja] = useState(false)
  const [p, setP] = useState({ nombre: '', firma: '', celular: '' })
  const [pin, setPin] = useState('')
  const archivo = useRef<HTMLInputElement>(null)
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  useEffect(() => { if (perfil) setP({ nombre: perfil.nombre, firma: perfil.firma ?? '', celular: perfil.celular ?? '' }) }, [perfil, editar])

  const respaldar = () => correr(async () => {
    const r = await D.exportarRespaldo()
    await guardarArchivo(`orbi-rentas-respaldo-${hoy()}.json`, JSON.stringify(r, null, 1))
  }, enAndroid() ? undefined : 'Respaldo descargado')

  const restaurar = async (f: File) => {
    if (!(await confirmar('¿Restaurar este respaldo?', `Se reemplazará TODO lo que hay ahora en este equipo por el contenido de «${f.name}». Si no estás seguro, descarga primero un respaldo de lo actual.`, 'Sí, restaurar'))) return
    correr(async () => D.importarRespaldo(JSON.parse(await f.text())), 'Respaldo restaurado')
  }

  const Opcion = ({ icono, titulo, texto, onClick, href }: { icono: NombreIcono; titulo: string; texto: string; onClick?: () => void; href?: string }) => {
    const cuerpo = (
      <>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ren-tint text-ren"><Icono n={icono} size={22} /></span>
        <span className="min-w-0 flex-1"><b className="block text-[16px]">{titulo}</b><span className="text-sm text-muted">{texto}</span></span>
        <Icono n="der" size={20} className="text-muted" />
      </>
    )
    const cls = 'flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 ring-line hover:ring-ren'
    return <li>{href ? <a href={href} className={cls}>{cuerpo}</a> : <button onClick={onClick} className={cls}>{cuerpo}</button>}</li>
  }

  return (
    <div>
      <Titulo titulo="Más" />
      <h2 className="mb-3 text-[15px] font-bold text-muted">Herramientas</h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Opcion icono="campana" titulo="Avisos" texto="Deudas, contratos por vencer, lecturas y más." onClick={() => ir('avisos')} />
        <Opcion icono="medidor" titulo="Lecturas de medidor" texto="Luz y agua por consumo, sin calculadora." onClick={() => ir('lecturas')} />
        <Opcion icono="herramienta" titulo="Mantenimiento" texto="Arreglos pendientes y lo que costaron." onClick={() => ir('mantenimiento')} />
        <Opcion icono="gastos" titulo="Gastos" texto="Reparaciones, arbitrios, limpieza." onClick={() => ir('gastos')} />
        <Opcion icono="reportes" titulo="Reportes e impuesto" texto="Cuánto ganas, por propiedad, y el 5% de SUNAT." onClick={() => ir('reportes')} />
      </ul>
      <h2 className="mb-3 mt-8 text-[15px] font-bold text-muted">Ajustes y respaldo</h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Opcion icono="inquilinos" titulo="Tu perfil" texto={perfil ? `${perfil.nombre} · firma: ${perfil.firma || perfil.nombre}` : ''} onClick={() => setEditar(true)} />
        <Opcion icono="candado" titulo={perfil?.pinHash ? 'Cambiar o quitar PIN' : 'Proteger con PIN'} texto={perfil?.pinHash ? 'La app pide tu PIN al abrir.' : 'Pide 4 números al abrir la app.'} onClick={() => { setPin(''); setPinHoja(true) }} />
        <Opcion icono="respaldo" titulo="Descargar copia de seguridad" texto={enAndroid() ? 'Guárdala en Drive o envíatela por WhatsApp.' : 'Un archivo con todos tus datos.'} onClick={respaldar} />
        <Opcion icono="restaurar" titulo="Restaurar copia de seguridad" texto="Trae tus datos desde otro equipo." onClick={() => archivo.current?.click()} />
        {!enEscritorio() && !enAndroid() && <Opcion icono="orbita" titulo="Volver a MiÓrbita" texto="Tus otras apps." href={URL_MIORBITA} />}
      </ul>
      <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) restaurar(f); e.target.value = '' }} />

      <div className="mt-8 flex items-start gap-3 rounded-3xl bg-white/60 p-5 text-[15px] text-muted ring-1 ring-line">
        <Icono n="candado" size={22} className="mt-0.5 shrink-0 text-ren" />
        <p>Tus datos se guardan <b className="text-ink">solo en este equipo</b> y la app funciona sin internet. Descarga una copia de seguridad de vez en cuando: si cambias de celular o borras los datos de la app, con ella los recuperas. <span className="block pt-2 text-sm">Orbi Rentas {__VERSION__}</span></p>
      </div>

      <Hoja abierta={editar} cerrar={() => setEditar(false)} titulo="Tu perfil"
        pie={<Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
          if (p.nombre.trim().length < 2) throw new Error('Escribe tu nombre.')
          await D.guardarPerfil({ nombre: p.nombre.trim(), firma: p.firma.trim() || null, celular: p.celular.trim() || null }); setEditar(false)
        }, 'Perfil guardado')}>Guardar</Boton>}>
        <div className="flex flex-col gap-5">
          <Campo etiqueta="Tu nombre"><Entrada value={p.nombre} onChange={(e) => setP({ ...p, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Firma de mensajes y recibos"><Entrada value={p.firma} onChange={(e) => setP({ ...p, firma: e.target.value })} /></Campo>
          <Campo etiqueta="Tu celular"><Entrada value={p.celular} inputMode="tel" onChange={(e) => setP({ ...p, celular: e.target.value })} /></Campo>
        </div>
      </Hoja>

      <Hoja abierta={pinHoja} cerrar={() => setPinHoja(false)} titulo={perfil?.pinHash ? 'Cambiar PIN' : 'Poner PIN'}
        pie={<div className="flex flex-col gap-2">
          <Boton variante="secundario" tam="lg" className="w-full" cargando={ocupado} onClick={() => correr(async () => {
            if (!/^\d{4}$/.test(pin)) throw new Error('El PIN tiene 4 números.')
            await D.ponerPin(pin); setPinHoja(false)
          }, 'PIN guardado')}>Guardar PIN</Boton>
          {perfil?.pinHash && <Boton variante="fantasma" onClick={() => correr(async () => { await D.ponerPin(null); setPinHoja(false) }, 'PIN quitado')}>Quitar PIN</Boton>}
        </div>}>
        <Campo etiqueta="Nuevo PIN de 4 números" ayuda="El PIN evita que otra persona abra la app en este equipo.">
          <Entrada value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" type="password" autoComplete="new-password" className="text-center text-2xl tracking-[.6em]" placeholder="••••" />
        </Campo>
      </Hoja>
      {dialogo}
    </div>
  )
}
