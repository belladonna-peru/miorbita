import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Boton, Campo, Entrada, Hoja, Icono, Monto, Pastillas, hoy, soles, sumarDias, useAccion, useConfirmar } from '@miorbita/ui'
import * as D from '../db/datos'
import { useDatos } from '../lib/app'
import { interpretar, reconocedorDeVoz } from '../lib/frases'

type Prefill = Partial<D.NuevoMovimiento> & { frase?: string }
const Ctx = createContext<(p?: Prefill) => void>(() => {})
/** Abre la hoja de anotar desde cualquier pantalla: useAnotar()({ tipo: 'gasto' }). */
export const useAnotar = () => useContext(Ctx)

export function ProveedorAnotar({ children }: { children: ReactNode }) {
  const [prefill, setPrefill] = useState<Prefill | null>(null)
  const abrir = useCallback((p: Prefill = {}) => setPrefill(p), [])
  return (
    <Ctx.Provider value={abrir}>
      {children}
      <HojaAnotar prefill={prefill} cerrar={() => setPrefill(null)} />
    </Ctx.Provider>
  )
}

const TIPOS = { gasto: 'Gasto', ingreso: 'Ingreso', traspaso: 'Mover' }

/** Elegir cuenta con botones que muestran el saldo (más claro que un desplegable). */
export function ElegirCuenta({ cuentas, valor, cambiar, etiqueta, excluir }: { cuentas: D.CuentaVista[]; valor: string | null; cambiar: (id: string) => void; etiqueta: string; excluir?: string | null }) {
  const lista = cuentas.filter((c) => c.id !== excluir)
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {lista.map((c) => {
        const on = valor === c.id
        return (
          <button type="button" key={c.id} role="radio" aria-checked={on} onClick={() => cambiar(c.id)}
            className={`flex min-h-12 flex-col items-start justify-center rounded-2xl border-2 px-3 py-1.5 text-left transition-colors ${on ? 'border-app bg-app-tint' : 'border-line bg-white hover:border-black/15'}`}>
            <b className="text-[14px] leading-tight">{c.nombre}</b>
            <span className={`num text-[12px] ${c.saldo < 0 ? 'text-bad' : 'text-muted'}`}>{c.tipo === 'tarjeta' ? `Debes ${soles(-c.saldo)}` : soles(c.saldo)}{c.persona && cuentas.some((x) => x.persona && x.persona !== c.persona) ? ` · ${c.persona.split(' ')[0]}` : ''}</span>
          </button>
        )
      })}
    </div>
  )
}

function HojaAnotar({ prefill, cerrar }: { prefill: Prefill | null; cerrar: () => void }) {
  const abierta = !!prefill
  const { datos: cuentas } = useDatos(() => D.listaCuentas(), [abierta])
  const { datos: categorias } = useDatos(() => D.listaCategorias(), [abierta])
  const { datos: personas } = useDatos(() => D.listaPersonas(), [abierta])
  const { datos: ultimas } = useDatos(() => D.ultimasElecciones(), [abierta])
  const [tipo, setTipo] = useState<'gasto' | 'ingreso' | 'traspaso'>('gasto')
  const [monto, setMonto] = useState<number | null>(null)
  const [cuentaId, setCuentaId] = useState<string | null>(null)
  const [destinoId, setDestinoId] = useState<string | null>(null)
  const [categoriaId, setCategoriaId] = useState<string | null>(null)
  const [personaId, setPersonaId] = useState<string | null>(null)
  const [fecha, setFecha] = useState(hoy())
  const [nota, setNota] = useState('')
  const [frase, setFrase] = useState('')
  const [escuchando, setEscuchando] = useState(false)
  const [entendido, setEntendido] = useState<string | null>(null)
  const parar = useRef<(() => void) | null>(null)
  const voz = useMemo(() => (typeof window !== 'undefined' ? reconocedorDeVoz() : null), [])
  const { correr, ocupado } = useAccion()
  const { confirmar, dialogo } = useConfirmar()
  const editando = !!prefill?.id

  // Al abrir: valores por defecto (lo último que usaste) o lo que llega para editar.
  // Solo una vez por apertura: si los datos se recargan mientras escribes, no se borra lo que pusiste.
  const iniciado = useRef<Prefill | null>(null)
  const pendiente = useRef<string | null>(null)
  useEffect(() => {
    if (!prefill) { iniciado.current = null; return }
    if (!cuentas || !personas || !ultimas || !categorias || iniciado.current === prefill) return
    iniciado.current = prefill
    const t = (prefill.tipo === 'ingreso' || prefill.tipo === 'traspaso' ? prefill.tipo : 'gasto') as typeof tipo
    setTipo(t); setMonto(prefill.monto ?? null); setFecha(prefill.fecha ?? hoy()); setNota(prefill.nota ?? '')
    setCuentaId(prefill.cuentaId ?? ultimas.cuentaId ?? cuentas.find((c) => c.tipo !== 'tarjeta' && !c.es_meta)?.id ?? null)
    setDestinoId(prefill.cuentaDestinoId ?? null); setCategoriaId(prefill.categoriaId ?? null)
    setPersonaId(prefill.personaId ?? personas.find((p) => p.es_yo)?.id ?? null)
    setFrase(''); setEntendido(null)
    const f = pendiente.current ?? prefill.frase
    pendiente.current = null
    if (f) { setFrase(f); aplicarFrase(f) }
  }, [prefill, cuentas, personas, ultimas, categorias]) // eslint-disable-line react-hooks/exhaustive-deps

  const aplicarFrase = (texto: string) => {
    if (!texto.trim()) return
    if (!categorias || !cuentas || !personas || !iniciado.current) { pendiente.current = texto; return }
    const r = interpretar(texto, { categorias, cuentas, personas })
    setTipo(r.tipo)
    if (r.monto) setMonto(r.monto)
    if (r.cuentaId) setCuentaId(r.cuentaId)
    if (r.cuentaDestinoId) setDestinoId(r.cuentaDestinoId)
    setCategoriaId(r.categoriaId)
    if (r.personaId) setPersonaId(r.personaId)
    setFecha(r.fecha); if (r.nota) setNota(r.nota)
    const cat = categorias.find((c) => c.id === r.categoriaId)
    setEntendido([TIPOS[r.tipo], r.monto ? soles(r.monto) : null, cat ? `${cat.emoji} ${cat.nombre}` : null,
      cuentas.find((c) => c.id === r.cuentaId)?.nombre, r.fecha !== hoy() ? 'ayer' : null].filter(Boolean).join(' · '))
  }

  const escuchar = () => {
    if (!voz) return
    if (escuchando) { parar.current?.(); return }
    setEscuchando(true); setFrase('')
    parar.current = voz.escuchar((t, final) => { setFrase(t); if (final) aplicarFrase(t) }, () => setEscuchando(false))
  }

  const cats = (categorias ?? []).filter((c) => c.tipo === tipo)
  const frecuentes = ultimas?.frecuentes ?? []
  const ordenadas = [...cats].sort((a, b) => {
    const ia = frecuentes.indexOf(a.id), ib = frecuentes.indexOf(b.id)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
  const cuentasOrigen = (cuentas ?? []).filter((c) => tipo === 'traspaso' || tipo === 'gasto' || c.tipo !== 'tarjeta')

  const guardar = (otro = false) => correr(async () => {
    if (!monto) throw new Error('¿Cuánto fue? Escribe el monto.')
    if (tipo !== 'traspaso' && !categoriaId) throw new Error('Elige una categoría.')
    await D.guardarMovimiento({ id: prefill?.id, tipo, monto, fecha, cuentaId, cuentaDestinoId: destinoId, categoriaId, personaId, nota,
      prestamoId: prefill?.prestamoId, fijoId: prefill?.fijoId })
    if (otro) { setMonto(null); setNota(''); setFrase(''); setEntendido(null); setCategoriaId(null) } else cerrar()
  }, editando ? 'Cambios guardados' : tipo === 'gasto' ? 'Gasto anotado' : tipo === 'ingreso' ? 'Ingreso anotado' : 'Movimiento anotado')

  const esPrestamo = !!prefill?.prestamoId
  return (
    <Hoja abierta={abierta} cerrar={cerrar} titulo={editando ? 'Editar movimiento' : 'Anotar'} ancha
      pie={<div className="flex gap-2">
        {editando ? (
          <Boton variante="peligro" icono="borrar" aria-label="Borrar movimiento" onClick={async () => {
            if (await confirmar('¿Borrar este movimiento?', 'Los saldos de tus cuentas se recalculan solos.', 'Borrar')) correr(async () => { await D.borrarMovimiento(prefill!.id!); cerrar() }, 'Movimiento borrado')
          }} />
        ) : <Boton variante="fantasma" onClick={() => guardar(true)} disabled={ocupado}>Guardar y otro</Boton>}
        <Boton variante="secundario" tam="lg" className="flex-1" icono="check" cargando={ocupado} onClick={() => guardar()}>{monto ? `Guardar ${soles(monto)}` : 'Guardar'}</Boton>
      </div>}>
      <div className="flex flex-col gap-5">
        {!editando && !esPrestamo && (
          <div className="rounded-3xl bg-white p-3 ring-1 ring-line">
            <div className="flex items-center gap-2">
              <input value={frase} onChange={(e) => setFrase(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarFrase(frase) } }}
                placeholder={voz ? 'Dilo o escríbelo: «gasté 12 en menú con Yape»' : 'Escríbelo así: «gasté 12 en menú con Yape»'} aria-label="Frase del movimiento"
                className="h-12 min-w-0 flex-1 rounded-2xl bg-paper px-4 text-[15px] outline-none focus:ring-2 focus:ring-app" />
              {frase.trim() && <Boton tam="sm" variante="suave" onClick={() => aplicarFrase(frase)}>Entender</Boton>}
              {voz && (
                <button type="button" onClick={escuchar} aria-label={escuchando ? 'Dejar de escuchar' : 'Dictar por voz'} aria-pressed={escuchando}
                  className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${escuchando ? 'bg-bad text-white' : 'bg-app text-white'}`}>
                  {escuchando && <motion.span className="absolute inset-0 rounded-2xl bg-bad" animate={{ scale: [1, 1.35], opacity: [0.5, 0] }} transition={{ duration: 1.1, repeat: Infinity }} />}
                  <Icono n="microfono" size={22} className="relative" />
                </button>
              )}
            </div>
            {entendido && <p className="mt-2 px-1 text-sm text-app-ink" aria-live="polite">Entendí: <b>{entendido}</b>. Revisa y guarda.</p>}
          </div>
        )}

        {!esPrestamo && <Pastillas etiqueta="Tipo de movimiento" opciones={TIPOS} valor={tipo} cambiar={(v) => { setTipo(v); setCategoriaId(null) }} />}

        <Campo etiqueta={tipo === 'ingreso' ? '¿Cuánto entró?' : tipo === 'traspaso' ? '¿Cuánto mueves?' : '¿Cuánto gastaste?'}>
          <Monto valor={monto} cambiar={setMonto} aria-label="Monto" className="h-16 text-2xl" />
        </Campo>

        {tipo !== 'traspaso' && !esPrestamo && (
          <Campo etiqueta="¿En qué?" grupo>
            <div role="radiogroup" aria-label="Categoría" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {ordenadas.map((c) => (
                <button type="button" key={c.id} role="radio" aria-checked={categoriaId === c.id} onClick={() => setCategoriaId(c.id)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-1 py-2.5 text-center text-[13px] font-semibold leading-tight transition-colors ${categoriaId === c.id ? 'border-app bg-app-tint text-app-ink' : 'border-line bg-white hover:border-black/15'}`}>
                  <span className="text-2xl" aria-hidden>{c.emoji}</span>{c.nombre}
                </button>
              ))}
            </div>
          </Campo>
        )}

        <Campo etiqueta={tipo === 'ingreso' ? '¿A qué cuenta entró?' : tipo === 'traspaso' ? '¿De qué cuenta sale?' : '¿Con qué pagaste?'} grupo>
          <ElegirCuenta cuentas={tipo === 'ingreso' ? (cuentas ?? []).filter((c) => c.tipo !== 'tarjeta') : cuentasOrigen} valor={cuentaId} cambiar={setCuentaId} etiqueta="Cuenta" />
        </Campo>
        {tipo === 'traspaso' && (
          <Campo etiqueta="¿A qué cuenta entra?" ayuda="Para pagar tu tarjeta, elige la tarjeta aquí." grupo>
            <ElegirCuenta cuentas={cuentas ?? []} valor={destinoId} cambiar={setDestinoId} etiqueta="Cuenta de destino" excluir={cuentaId} />
          </Campo>
        )}

        {(personas?.length ?? 0) > 1 && (
          <Campo etiqueta="¿Quién?" grupo>
            <Pastillas etiqueta="Persona" opciones={Object.fromEntries((personas ?? []).map((p) => [p.id, p.nombre.split(' ')[0]]))} valor={personaId ?? ''} cambiar={setPersonaId} />
          </Campo>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Campo etiqueta="¿Cuándo?" grupo>
            <div className="flex flex-wrap gap-2">
              {[['Hoy', hoy()], ['Ayer', sumarDias(hoy(), -1)]].map(([t, f]) => (
                <button type="button" key={t} onClick={() => setFecha(f)} aria-pressed={fecha === f}
                  className={`h-11 rounded-full border-2 px-4 text-[15px] font-semibold ${fecha === f ? 'border-app bg-app-tint text-app-ink' : 'border-line bg-white'}`}>{t}</button>
              ))}
              <input type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} aria-label="Otra fecha"
                className="h-11 rounded-full border-2 border-line bg-white px-3 text-[15px] outline-none focus:border-app" />
            </div>
          </Campo>
          <Campo etiqueta="Nota (opcional)"><Entrada value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: menú del día" maxLength={140} /></Campo>
        </div>
      </div>
      {dialogo}
    </Hoja>
  )
}
