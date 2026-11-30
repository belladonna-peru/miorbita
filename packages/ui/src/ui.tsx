import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Icono, type NombreIcono } from './iconos'
import { enAndroid } from './plataforma'
import { aCentimos, aTexto, iniciales, nombreMes, periodoActual, sumarMeses, Mayus } from './formato'

// ── Botones ────────────────────────────────────────────────────────────────
type BotonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'primario' | 'secundario' | 'suave' | 'peligro' | 'fantasma'
  icono?: NombreIcono; cargando?: boolean; tam?: 'md' | 'lg' | 'sm'
}
export function Boton({ variante = 'primario', icono, cargando, tam = 'md', className = '', children, disabled, ...p }: BotonProps) {
  const v = {
    primario: 'bg-ink text-white hover:bg-black',
    secundario: 'bg-app text-white hover:bg-app-deep',
    suave: 'bg-app-tint text-app-ink hover:brightness-95',
    peligro: 'bg-bad-tint text-bad hover:bg-[#fbd5d5]',
    fantasma: 'bg-transparent text-ink hover:bg-black/5',
  }[variante]
  const t = { sm: 'h-9 px-3 text-sm rounded-xl gap-1.5', md: 'h-12 px-5 text-[15px] rounded-2xl gap-2', lg: 'h-14 px-6 text-base rounded-2xl gap-2' }[tam]
  return (
    <button {...p} disabled={disabled || cargando} aria-busy={cargando}
      className={`inline-flex shrink-0 items-center justify-center font-bold transition-colors disabled:opacity-50 ${v} ${t} ${className}`}>
      {cargando ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" aria-hidden /> : icono && <Icono n={icono} size={tam === 'sm' ? 17 : 20} />}
      {children}
    </button>
  )
}

// ── Campos ─────────────────────────────────────────────────────────────────
/**
 * Etiqueta + control. Con `grupo` (pastillas, varias opciones) no usa <label>, porque un <label>
 * nombraría solo al primer botón y los lectores de pantalla leerían mal las opciones.
 */
export function Campo({ etiqueta, ayuda, error, children, grupo }: { etiqueta: string; ayuda?: string; error?: string; children: ReactNode; grupo?: boolean }) {
  const pie = error ? <span className="text-sm font-semibold text-bad" role="alert">{error}</span> : ayuda && <span className="text-sm text-muted">{ayuda}</span>
  if (grupo) return (
    <div className="flex flex-col gap-1.5" role="group" aria-label={etiqueta}>
      <span className="text-[15px] font-bold" aria-hidden>{etiqueta}</span>{children}{pie}
    </div>
  )
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[15px] font-bold">{etiqueta}</span>
      {children}
      {pie}
    </label>
  )
}
const caja = 'h-13 w-full rounded-2xl border-2 border-line bg-white px-4 text-base outline-none transition-colors placeholder:text-muted/60 focus:border-app'
export function Entrada(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={`${caja} ${p.className ?? ''}`} />
}
export function AreaTexto(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...p} className={`${caja} h-auto py-3 ${p.className ?? ''}`} />
}
export function Seleccion({ children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={`${caja} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' fill='none' stroke='%236b625b' stroke-width='2'%3E%3Cpath d='m5 8 5 5 5-5'/%3E%3C/svg%3E")] bg-[right_14px_center] bg-no-repeat pr-11 ${p.className ?? ''}`}>{children}</select>
}

/** Monto en soles: se escribe "450" o "450.50" y se guarda en céntimos. */
export function Monto({ valor, cambiar, ...p }: { valor: number | null; cambiar: (c: number | null) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [texto, setTexto] = useState(valor != null ? aTexto(valor) : '')
  const ultimo = useRef(valor)
  useEffect(() => { if (valor !== ultimo.current) { setTexto(valor != null ? aTexto(valor) : ''); ultimo.current = valor } }, [valor])
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted">S/</span>
      <input {...p} inputMode="decimal" value={texto} placeholder="0.00"
        onFocus={(e) => { const el = e.currentTarget; requestAnimationFrame(() => el.select()); p.onFocus?.(e) }}
        onChange={(e) => { setTexto(e.target.value); const c = aCentimos(e.target.value); ultimo.current = c; cambiar(c) }}
        className={`${caja} num pl-11 font-bold ${p.className ?? ""}`} />
    </div>
  )
}

/** Opciones en pastillas grandes (más fácil que un desplegable en el celular). */
export function Pastillas<T extends string>({ opciones, valor, cambiar, etiqueta }: { opciones: Record<T, string>; valor: T; cambiar: (v: T) => void; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {(Object.keys(opciones) as T[]).map((k) => (
        <button type="button" key={k} role="radio" aria-checked={valor === k} onClick={() => cambiar(k)}
          className={`h-11 rounded-full border-2 px-4 text-[15px] font-semibold transition-colors ${valor === k ? 'border-app bg-app-tint text-app-ink' : 'border-line bg-white hover:border-black/15'}`}>
          {opciones[k]}
        </button>
      ))}
    </div>
  )
}

export function Interruptor({ activo, cambiar, etiqueta, ayuda }: { activo: boolean; cambiar: (v: boolean) => void; etiqueta: string; ayuda?: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} onClick={() => cambiar(!activo)} className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-line">
      <span className="flex-1"><b className="block text-[15px]">{etiqueta}</b>{ayuda && <span className="text-sm text-muted">{ayuda}</span>}</span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${activo ? 'bg-app' : 'bg-black/15'}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${activo ? 'left-7' : 'left-1'}`} />
      </span>
    </button>
  )
}

// ── Hoja (panel que sube en el celular, ventana centrada en la PC) ─────────
export function Hoja({ abierta, cerrar, titulo, sub, children, pie, ancha }: { abierta: boolean; cerrar: () => void; titulo: string; sub?: string; children: ReactNode; pie?: ReactNode; ancha?: boolean }) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierta) return
    const antes = document.activeElement as HTMLElement | null
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    setTimeout(() => panel.current?.querySelector<HTMLElement>('input,select,textarea,button:not([data-cerrar])')?.focus(), 60)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; antes?.focus?.() }
  }, [abierta, cerrar])
  return createPortal(
    <AnimatePresence>
      {abierta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-space/45 backdrop-blur-[2px]" onClick={cerrar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby={id}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-2xl sm:rounded-[28px] ${ancha ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" aria-hidden />
            <header className="flex items-start gap-3 px-5 pb-3 pt-4 sm:px-7 sm:pt-6">
              <div className="min-w-0 flex-1">
                <h2 id={id} className="font-display text-2xl font-bold tracking-tight">{titulo}</h2>
                {sub && <p className="mt-0.5 text-[15px] text-muted">{sub}</p>}
              </div>
              <button data-cerrar onClick={cerrar} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/5 hover:bg-black/10" aria-label="Cerrar"><Icono n="cerrar" size={20} /></button>
            </header>
            <div className="flex-1 overflow-y-auto px-5 pb-5 sm:px-7">{children}</div>
            {pie && <footer className="border-t border-line bg-white/70 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-7">{pie}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

// ── Avisos (toasts) ────────────────────────────────────────────────────────
type Aviso = { id: number; texto: string; tipo: 'ok' | 'error' }
const Ctx = createContext<(texto: string, tipo?: Aviso['tipo']) => void>(() => {})
export const useAviso = () => useContext(Ctx)
export function Avisos({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Aviso[]>([])
  const avisar = useCallback((texto: string, tipo: Aviso['tipo'] = 'ok') => {
    const id = Date.now() + Math.random()
    setLista([{ id, texto, tipo }])
    setTimeout(() => setLista((l) => l.filter((a) => a.id !== id)), tipo === 'error' ? 5000 : 2800)
  }, [])
  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        <AnimatePresence>
          {lista.map((a) => (
            <motion.div key={a.id} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}
              role={a.tipo === 'error' ? 'alert' : 'status'}
              className={`flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-semibold shadow-lg ${a.tipo === 'error' ? 'bg-bad text-white' : 'bg-ink text-white'}`}>
              <Icono n={a.tipo === 'error' ? 'alerta' : 'check'} size={18} />{a.texto}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

/** Ejecuta una acción mostrando el error en un aviso (sin que la app se rompa). */
export function useAccion() {
  const avisar = useAviso()
  const [ocupado, setOcupado] = useState(false)
  const correr = useCallback(async (fn: () => Promise<unknown>, ok?: string) => {
    setOcupado(true)
    try { await fn(); if (ok) avisar(ok); return true }
    catch (e) { avisar(e instanceof Error ? e.message : 'Algo salió mal. Inténtalo otra vez.', 'error'); return false }
    finally { setOcupado(false) }
  }, [avisar])
  return { correr, ocupado }
}

// ── Piezas visuales ────────────────────────────────────────────────────────
export function Avatar({ nombre, tam = 44, tono = 'app' }: { nombre: string; tam?: number; tono?: 'app' | 'ren' | 'gris' }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-2xl font-display font-bold ${tono !== 'gris' ? 'bg-app-tint text-app-ink' : 'bg-black/5 text-muted'}`}
      style={{ width: tam, height: tam, fontSize: tam * 0.36 }}>{iniciales(nombre) || '?'}</span>
  )
}

export function Chip({ tono, children }: { tono: 'ok' | 'bad' | 'warn' | 'neutro' | 'app' | 'ren'; children: ReactNode }) {
  const c = { ok: 'bg-ok-tint text-ok', bad: 'bg-bad-tint text-bad', warn: 'bg-warn-tint text-warn', neutro: 'bg-black/5 text-muted', app: 'bg-app-tint text-app-ink', ren: 'bg-app-tint text-app-ink' }[tono]
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-bold ${c}`}>{children}</span>
}

export function Titulo({ titulo, sub, accion }: { titulo: string; sub?: string; accion?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-[clamp(28px,4vw,40px)] font-bold leading-none tracking-[-.03em]">{titulo}</h1>
        {sub && <p className="mt-2 text-[15px] text-muted">{sub}</p>}
      </div>
      {accion}
    </div>
  )
}

export function Vacio({ icono, titulo, texto, accion }: { icono: NombreIcono; titulo: string; texto: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[28px] border-2 border-dashed border-line px-6 py-12 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-app-tint text-app"><Icono n={icono} size={26} /></span>
      <b className="font-display text-xl">{titulo}</b>
      <p className="max-w-sm text-[15px] text-muted">{texto}</p>
      {accion}
    </div>
  )
}

/** Selector de mes: ‹ noviembre 2026 › */
export function SelectorMes({ periodo, cambiar }: { periodo: string; cambiar: (p: string) => void }) {
  const actual = periodoActual()
  return (
    <div className="inline-flex items-center gap-1 rounded-2xl bg-white p-1 ring-1 ring-line">
      <button onClick={() => cambiar(sumarMeses(periodo, -1))} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-black/5" aria-label="Mes anterior"><Icono n="izq" size={20} /></button>
      <button onClick={() => cambiar(actual)} className="min-w-[150px] px-2 text-center text-[15px] font-bold" aria-live="polite" title="Volver al mes actual">
        {Mayus(nombreMes(periodo, true))}
      </button>
      <button onClick={() => cambiar(sumarMeses(periodo, 1))} disabled={periodo >= sumarMeses(actual, 1)} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-black/5 disabled:opacity-30" aria-label="Mes siguiente"><Icono n="der" size={20} /></button>
    </div>
  )
}

/** Confirmación con texto claro (en vez del confirm() del navegador, que no funciona igual en Android). */
export function useConfirmar() {
  const [estado, setEstado] = useState<{ titulo: string; texto: string; boton: string; resolver: (v: boolean) => void } | null>(null)
  const confirmar = useCallback((titulo: string, texto: string, boton = 'Sí, continuar') =>
    new Promise<boolean>((resolver) => setEstado({ titulo, texto, boton, resolver })), [])
  const cerrar = (v: boolean) => { estado?.resolver(v); setEstado(null) }
  const dialogo = (
    <Hoja abierta={!!estado} cerrar={() => cerrar(false)} titulo={estado?.titulo ?? ''}
      pie={<div className="flex gap-3"><Boton variante="fantasma" className="flex-1" onClick={() => cerrar(false)}>Cancelar</Boton><Boton variante="peligro" className="flex-1" onClick={() => cerrar(true)}>{estado?.boton}</Boton></div>}>
      <p className="text-[15px] leading-relaxed text-muted">{estado?.texto}</p>
    </Hoja>
  )
  return { confirmar, dialogo }
}

/** Varias opciones a la vez (servicios incluidos, características, etc.). */
export function Etiquetas({ opciones, valor, cambiar, etiqueta }: { opciones: Record<string, string>; valor: string[]; cambiar: (v: string[]) => void; etiqueta: string }) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {Object.entries(opciones).map(([k, t]) => {
        const on = valor.includes(k)
        return (
          <button type="button" key={k} aria-pressed={on} onClick={() => cambiar(on ? valor.filter((x) => x !== k) : [...valor, k])}
            className={`flex h-11 items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-semibold transition-colors ${on ? 'border-app bg-app-tint text-app-ink' : 'border-line bg-white hover:border-black/15'}`}>
            {on && <Icono n="check" size={16} />}{t}
          </button>
        )
      })}
    </div>
  )
}

/** Imprime un documento (recibo, contrato, reporte) sin mostrar el resto de la app. */
export function useImprimir() {
  const [doc, setDoc] = useState<ReactNode>(null)
  const imprimir = (n: ReactNode) => { flushSync(() => setDoc(n)); window.print() }
  const destino = typeof document !== 'undefined' ? document.getElementById('imprimible') : null
  return { imprimir, portal: destino && doc ? createPortal(doc, destino) : null, puede: !enAndroid() }
}
