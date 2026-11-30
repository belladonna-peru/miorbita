import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Boton, Campo, Entrada, Hoja, Monto, Pastillas, Seleccion, useAccion } from './ui'
import { Icono } from './iconos'
import * as D from '../db/datos'
import { BANOS, TIPOS_PROPIEDAD, TIPOS_UNIDAD, nombrePiso, soles } from '../lib/formato'

type Espacio = D.EspacioNuevo & { clave: number }
type Piso = { espacios: Espacio[] }
let clave = 0
const nuevoEspacio = (e: Partial<D.EspacioNuevo> = {}): Espacio => ({ clave: ++clave, nombre: '', tipo: 'cuarto', bano: 'compartido', renta: 0, ...e })
const SIN_BANO = '—'

/** Contador grande: − 2 + */
export function Contador({ valor, cambiar, min = 1, max = 20, etiqueta }: { valor: number; cambiar: (n: number) => void; min?: number; max?: number; etiqueta: string }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-2xl bg-white p-1 ring-1 ring-line" role="group" aria-label={etiqueta}>
      <button type="button" onClick={() => cambiar(Math.max(min, valor - 1))} disabled={valor <= min} aria-label={`Menos ${etiqueta.toLowerCase()}`}
        className="grid h-11 w-11 place-items-center rounded-xl text-2xl font-bold hover:bg-black/5 disabled:opacity-30">−</button>
      <output className="num min-w-10 text-center font-display text-2xl font-bold" aria-live="polite">{valor}</output>
      <button type="button" onClick={() => cambiar(Math.min(max, valor + 1))} disabled={valor >= max} aria-label={`Más ${etiqueta.toLowerCase()}`}
        className="grid h-11 w-11 place-items-center rounded-xl text-2xl font-bold hover:bg-black/5 disabled:opacity-30">+</button>
    </div>
  )
}

/**
 * Nueva propiedad en dos pasos:
 * 1) nombre, tipo, dirección y cuántos pisos tiene;
 * 2) piso por piso, sus cuartos o departamentos (con baño propio o compartido y la renta).
 */
export function HojaNuevaPropiedad({ abierta, cerrar }: { abierta: boolean; cerrar: () => void }) {
  const [paso, setPaso] = useState<1 | 2>(1)
  const [f, setF] = useState({ nombre: '', tipo: 'casa', direccion: '' })
  const [pisos, setPisos] = useState<Piso[]>([{ espacios: [] }])
  const [varios, setVarios] = useState<number | null>(null) // piso (índice) donde se abre «agregar varios»
  const [error, setError] = useState('')
  const { correr, ocupado } = useAccion()

  useEffect(() => {
    if (!abierta) return
    setPaso(1); setF({ nombre: '', tipo: 'casa', direccion: '' }); setPisos([{ espacios: [] }]); setVarios(null); setError('')
  }, [abierta])

  const nPisos = (n: number) => setPisos((l) => (n > l.length ? [...l, ...Array.from({ length: n - l.length }, () => ({ espacios: [] }))] : l.slice(0, n)))
  const cambiarEspacio = (p: number, k: number, c: Partial<Espacio>) =>
    setPisos((l) => l.map((x, i) => (i === p ? { espacios: x.espacios.map((e) => (e.clave === k ? { ...e, ...c } : e)) } : x)))
  const quitar = (p: number, k: number) => setPisos((l) => l.map((x, i) => (i === p ? { espacios: x.espacios.filter((e) => e.clave !== k) } : x)))
  const agregar = (p: number, nuevos: Espacio[]) => setPisos((l) => l.map((x, i) => (i === p ? { espacios: [...x.espacios, ...nuevos] } : x)))
  /** Copia el piso de abajo cambiando la numeración: Cuarto 101 → Cuarto 201. */
  const copiarAnterior = (p: number) => agregar(p, pisos[p - 1].espacios.map((e) => nuevoEspacio({
    ...e, nombre: e.nombre.replace(new RegExp(`\\b${p}(\\d{2})\\b`), `${p + 1}$1`),
  })))

  const total = pisos.reduce((s, p) => s + p.espacios.length, 0)
  const rentaTotal = pisos.reduce((s, p) => s + p.espacios.reduce((t, e) => t + e.renta, 0), 0)

  const seguir = () => {
    if (!f.nombre.trim()) return setError('Ponle un nombre, por ejemplo «Casa Chavín».')
    setError(''); setPaso(2)
  }
  const guardar = () => correr(async () => {
    await D.crearPropiedadConEspacios({ ...f, nombre: f.nombre.trim(), direccion: f.direccion.trim() || null,
      pisos: pisos.map((p) => ({ espacios: p.espacios.map((e) => ({ ...e, bano: e.bano === SIN_BANO ? null : e.bano })) })) })
    cerrar()
  }, total ? `Propiedad guardada con ${total} espacio${total === 1 ? '' : 's'}` : 'Propiedad guardada')

  return (
    <Hoja abierta={abierta} cerrar={cerrar} ancha titulo="Nueva propiedad" sub={paso === 1 ? 'Paso 1 de 2 · La propiedad' : `Paso 2 de 2 · Lo que alquilas en ${f.nombre.trim()}`}
      pie={paso === 1
        ? <Boton variante="secundario" tam="lg" className="w-full" onClick={seguir}>Seguir: cuartos y departamentos</Boton>
        : <div className="flex flex-wrap items-center gap-2">
            <Boton variante="fantasma" onClick={() => setPaso(1)}>Atrás</Boton>
            <span className="num flex-1 text-sm text-muted">{total} espacio{total === 1 ? '' : 's'}{rentaTotal ? ` · hasta ${soles(rentaTotal)} al mes` : ''}</span>
            <Boton variante="secundario" tam="lg" cargando={ocupado} onClick={guardar}>Guardar propiedad</Boton>
          </div>}>
      {paso === 1 ? (
        <div className="flex flex-col gap-5">
          <Campo etiqueta="Nombre" ayuda="Como tú la llamas: «Casa Chavín», «Edificio Los Olivos»." error={error || undefined}>
            <Entrada value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} autoFocus />
          </Campo>
          <Campo etiqueta="Tipo" grupo><Pastillas etiqueta="Tipo de propiedad" opciones={TIPOS_PROPIEDAD} valor={f.tipo as keyof typeof TIPOS_PROPIEDAD} cambiar={(v) => setF({ ...f, tipo: v })} /></Campo>
          <Campo etiqueta="Dirección (opcional)"><Entrada value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} placeholder="Ej.: Jr. Chavín 310, Santa Anita" /></Campo>
          <Campo etiqueta="¿Cuántos pisos tiene?" ayuda="Luego agregas los cuartos o departamentos de cada piso." grupo>
            <Contador valor={pisos.length} cambiar={nPisos} etiqueta="Pisos" />
          </Campo>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {error && <p className="rounded-2xl bg-bad-tint p-3 text-sm font-semibold text-bad" role="alert">{error}</p>}
          {pisos.map((p, i) => (
            <section key={i} aria-label={nombrePiso(i + 1)} className="rounded-3xl bg-white p-4 ring-1 ring-line">
              <header className="mb-3 flex flex-wrap items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-ren text-white font-display font-bold">{i + 1}</span>
                <h3 className="flex-1 font-display text-lg font-bold">{nombrePiso(i + 1)}</h3>
                <span className="text-sm text-muted">{p.espacios.length ? `${p.espacios.length} espacio${p.espacios.length === 1 ? '' : 's'}` : 'Vacío'}</span>
              </header>
              <ul className="flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {p.espacios.map((e) => (
                    <motion.li key={e.clave} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                      className="grid grid-cols-2 gap-2 rounded-2xl bg-paper p-2.5 sm:grid-cols-2">
                      <Entrada value={e.nombre} onChange={(x) => cambiarEspacio(i, e.clave, { nombre: x.target.value })} aria-label={`Nombre del espacio en el ${nombrePiso(i + 1)}`} placeholder="Cuarto 101" className="col-span-2 sm:col-span-1" />
                      <Seleccion value={e.tipo} onChange={(x) => cambiarEspacio(i, e.clave, { tipo: x.target.value, bano: x.target.value === 'local' || x.target.value === 'cochera' ? SIN_BANO : e.bano })} aria-label="Tipo">
                        {Object.entries(TIPOS_UNIDAD).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                      </Seleccion>

                      <Monto valor={e.renta || null} cambiar={(v) => cambiarEspacio(i, e.clave, { renta: v ?? 0 })} aria-label={`Renta de ${e.nombre || 'este espacio'}`} />
                      <div className="col-span-2 flex gap-2 sm:col-span-1">
                      <Seleccion value={e.bano ?? SIN_BANO} onChange={(x) => cambiarEspacio(i, e.clave, { bano: x.target.value })} aria-label="Baño" className="flex-1">
                        <option value="propio">Baño propio</option><option value="compartido">Baño compartido</option><option value={SIN_BANO}>Sin baño / no aplica</option>
                      </Seleccion>
                      <button type="button" onClick={() => quitar(i, e.clave)} aria-label={`Quitar ${e.nombre || 'espacio'}`}
                        className="grid h-13 w-12 shrink-0 place-items-center rounded-2xl text-muted hover:bg-bad-tint hover:text-bad sm:w-12"><Icono n="borrar" size={20} /></button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {varios === i
                ? <AgregarVarios piso={i + 1} desde={p.espacios.length + 1} cancelar={() => setVarios(null)} listo={(l) => { agregar(i, l); setVarios(null) }} />
                : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Boton tam="sm" variante="suave" icono="mas2" onClick={() => agregar(i, [nuevoEspacio({ nombre: D.nombresSugeridos(i + 1, 'cuarto', p.espacios.length + 1, 1)[0] })])}>Agregar uno</Boton>
                    <Boton tam="sm" variante="suave" icono="mas2" onClick={() => setVarios(i)}>Agregar varios</Boton>
                    {i > 0 && pisos[i - 1].espacios.length > 0 && !p.espacios.length && (
                      <Boton tam="sm" variante="fantasma" icono="copiar" onClick={() => copiarAnterior(i)}>Igual que el {nombrePiso(i).toLowerCase()}</Boton>
                    )}
                  </div>
                )}
            </section>
          ))}
          <Boton variante="fantasma" icono="mas2" className="self-start" onClick={() => nPisos(pisos.length + 1)}>Agregar otro piso</Boton>
          {!total && <p className="text-sm text-muted">Puedes guardar sin espacios y agregarlos después desde «Espacios».</p>}
        </div>
      )}
    </Hoja>
  )
}

/** «Agregar varios»: 4 cuartos con baño compartido a S/ 350 → Cuarto 201, 202, 203, 204. */
function AgregarVarios({ piso, desde, listo, cancelar }: { piso: number; desde: number; listo: (l: Espacio[]) => void; cancelar: () => void }) {
  const [n, setN] = useState(3)
  const [tipo, setTipo] = useState('cuarto')
  const [bano, setBano] = useState('compartido')
  const [renta, setRenta] = useState<number | null>(null)
  const nombres = D.nombresSugeridos(piso, tipo, desde, n)
  return (
    <div className="mt-3 flex flex-col gap-4 rounded-2xl bg-ren-tint/60 p-4">
      <div className="flex flex-wrap items-end gap-4">
        <Campo etiqueta="¿Cuántos?" grupo><Contador valor={n} cambiar={setN} max={30} etiqueta="Cantidad" /></Campo>
        <div className="min-w-40 flex-1"><Campo etiqueta="Tipo"><Seleccion value={tipo} onChange={(e) => setTipo(e.target.value)}>
          {Object.entries(TIPOS_UNIDAD).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </Seleccion></Campo></div>
      </div>
      <Campo etiqueta="Baño" grupo><Pastillas etiqueta="Baño" opciones={{ propio: BANOS.propio, compartido: BANOS.compartido, [SIN_BANO]: 'No aplica' }} valor={bano} cambiar={setBano} /></Campo>
      <Campo etiqueta="Renta de cada uno (opcional)"><Monto valor={renta} cambiar={setRenta} aria-label="Renta de cada uno" /></Campo>
      <p className="text-sm text-ren-ink">Se crearán: <b>{nombres.length > 4 ? `${nombres.slice(0, 3).join(', ')} … ${nombres.at(-1)}` : nombres.join(', ')}</b>. Luego puedes cambiar cualquier nombre.</p>
      <div className="flex gap-2">
        <Boton variante="fantasma" onClick={cancelar}>Cancelar</Boton>
        <Boton variante="secundario" className="flex-1" onClick={() => listo(nombres.map((nombre) => nuevoEspacio({ nombre, tipo, bano, renta: renta ?? 0 })))}>Agregar {n}</Boton>
      </div>
    </div>
  )
}
