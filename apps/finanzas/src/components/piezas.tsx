import type { ReactNode } from 'react'
import { Icono, fechaAmigable, soles, type NombreIcono } from '@miorbita/ui'
import * as D from '../db/datos'
import { TIPO_MOV, ir, type Ruta } from '../lib/app'
import { useAnotar } from './anotar'

export function Caja({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[28px] bg-white p-5 ring-1 ring-line sm:p-6 ${className}`}>{children}</section>
}

export function Subtitulo({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-display text-lg font-bold">{children}</h2>{accion}</div>
}

export function VerTodo({ a, texto = 'Ver todo' }: { a: Ruta; texto?: string }) {
  return <button onClick={() => ir(a)} className="inline-flex items-center gap-1 text-sm font-bold text-app-ink hover:underline">{texto}<Icono n="der" size={16} /></button>
}

/** Barra de avance: verde, ámbar al 80 %, roja al pasarse. */
export function Barra({ valor, total, etiqueta, invertir, neutro }: { valor: number; total: number; etiqueta: string; invertir?: boolean; neutro?: boolean }) {
  const r = total > 0 ? valor / total : 0
  const color = neutro ? 'bg-app' : invertir ? (r >= 1 ? 'bg-ok' : 'bg-app') : r >= 1 ? 'bg-bad' : r >= 0.8 ? 'bg-warn' : 'bg-app'
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[.06]" role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, r) * 100)}>
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.min(100, r * 100)}%` }} />
    </div>
  )
}

export function Dato({ etiqueta, valor, tono, icono }: { etiqueta: string; valor: string; tono?: 'ok' | 'bad' | 'muted'; icono?: NombreIcono }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center gap-1 text-[13px] font-semibold text-muted">{icono && <Icono n={icono} size={15} />}{etiqueta}</span>
      <b className={`num font-display text-xl ${tono === 'ok' ? 'text-ok' : tono === 'bad' ? 'text-bad' : ''}`}>{valor}</b>
    </div>
  )
}

const ENTRA = new Set(D.ENTRAN)
/** Una fila de movimiento; al tocarla se abre para editar. */
export function FilaMov({ m, conFecha }: { m: D.MovVista; conFecha?: boolean }) {
  const anotar = useAnotar()
  const entra = ENTRA.has(m.tipo)
  const traspaso = m.tipo === 'traspaso'
  const titulo = m.nota || m.categoria || (traspaso ? `${m.cuenta} → ${m.destino}` : m.contraparte ? `${TIPO_MOV[m.tipo]} · ${m.contraparte}` : TIPO_MOV[m.tipo])
  const detalle = [conFecha ? fechaAmigable(m.fecha) : null, m.nota && m.categoria ? m.categoria : null, traspaso ? (m.nota ? `${m.cuenta} → ${m.destino}` : null) : m.cuenta, m.persona && m.persona.split(' ')[0]]
    .filter(Boolean).join(' · ')
  const emoji = m.emoji ?? (traspaso ? '🔁' : m.prestamo_id ? '🤝' : '•')
  const editable = m.tipo === 'gasto' || m.tipo === 'ingreso' || (traspaso && !m.prestamo_id)
  const contenido = (
    <>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-paper text-xl" aria-hidden>{emoji}</span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[15px]">{titulo}</b>
        <span className="block truncate text-[13px] text-muted">{detalle}</span>
      </span>
      <b className={`num shrink-0 text-[15px] ${entra ? 'text-ok' : traspaso ? 'text-muted' : ''}`}>{entra ? '+' : traspaso ? '' : '−'}{soles(m.monto)}</b>
    </>
  )
  if (!editable) return <li className="flex items-center gap-3 py-2.5">{contenido}</li>
  return (
    <li>
      <button className="flex w-full items-center gap-3 rounded-2xl py-2.5 text-left hover:bg-black/[.025]" aria-label={`Editar: ${titulo}, ${soles(m.monto)}`}
        onClick={() => anotar({ id: m.id, tipo: m.tipo, monto: m.monto, fecha: m.fecha, cuentaId: m.cuenta_id, cuentaDestinoId: m.destino_id, categoriaId: m.categoria_id, personaId: m.persona_id, nota: m.nota, fijoId: m.fijo_id })}>
        {contenido}
      </button>
    </li>
  )
}

/** Mensaje de Orbi con un tono (bien / ojo / idea). */
export function TarjetaConsejo({ c }: { c: D.Consejo }) {
  const t = { bien: ['bg-ok-tint', 'text-ok', 'check'], ojo: ['bg-warn-tint', 'text-warn', 'alerta'], idea: ['bg-app-tint', 'text-app-ink', 'bombilla'] }[c.tono] as [string, string, NombreIcono]
  return (
    <li className={`flex gap-3 rounded-2xl p-4 ${t[0]}`}>
      <span className={`mt-0.5 ${t[1]}`}><Icono n={t[2]} size={20} /></span>
      <span><b className="block text-[15px]">{c.titulo}</b><span className="text-[14px] text-ink/75">{c.texto}</span></span>
    </li>
  )
}

export function TarjetaAviso({ a }: { a: D.Aviso }) {
  const t = a.nivel === 'urgente' ? 'bg-bad-tint text-bad' : a.nivel === 'atencion' ? 'bg-warn-tint text-warn' : 'bg-app-tint text-app-ink'
  return (
    <li>
      <button onClick={() => a.ir && ir(a.ir as Ruta)} className="flex w-full items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-line hover:ring-black/15">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${t}`}><Icono n="alerta" size={18} /></span>
        <span className="min-w-0 flex-1"><b className="block text-[15px]">{a.titulo}</b><span className="text-[14px] text-muted">{a.texto}</span></span>
        {a.ir && <span className="mt-2 text-muted"><Icono n="der" size={18} /></span>}
      </button>
    </li>
  )
}

/** Agrupa movimientos por día para las listas. */
export function porDia(movs: D.MovVista[]) {
  const g: { fecha: string; movs: D.MovVista[]; neto: number }[] = []
  for (const m of movs) {
    let d = g[g.length - 1]
    if (!d || d.fecha !== m.fecha) g.push((d = { fecha: m.fecha, movs: [], neto: 0 }))
    d.movs.push(m)
    d.neto += ENTRA.has(m.tipo) ? m.monto : m.tipo === 'traspaso' ? 0 : -m.monto
  }
  return g
}
