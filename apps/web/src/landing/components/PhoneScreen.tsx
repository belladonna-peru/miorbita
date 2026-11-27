import { motion } from 'motion/react'
import type { Screen } from '../data/apps-detail'
import type { AppInfo } from '../data/content'

const TONE = {
  ok: 'bg-[#dcfce7] text-[#166534]',
  warn: 'bg-[#fef3c7] text-[#92400e]',
  bad: 'bg-[#fee2e2] text-[#991b1b]',
  muted: 'bg-paper text-muted',
}

const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 320, damping: 26 } } }

/** Pantalla de ejemplo de la app, dibujada desde datos (KPIs, barras, progreso, lista y nota de Orbi). */
export function PhoneScreen({ app, screen }: { app: AppInfo; screen: Screen }) {
  return (
    <motion.div key={screen.tab} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}
      className="flex h-full flex-col gap-3 overflow-hidden p-4 text-ink">
      <motion.div variants={item} className="flex items-center justify-between">
        <div><p className="text-[11px] font-bold uppercase tracking-[.12em]" style={{ color: app.ink }}>{app.name}</p>
          <p className="font-display text-lg font-bold leading-tight">{screen.title}</p></div>
        <span className="grid h-9 w-9 place-items-center rounded-full font-display text-sm font-bold text-white" style={{ background: app.color }}>M</span>
      </motion.div>
      {screen.kpis && (
        <motion.div variants={item} className="grid grid-cols-2 gap-2">
          {screen.kpis.map(([k, v]) => (
            <div key={k} className="rounded-2xl p-3" style={{ background: app.tint }}>
              <p className="text-[11px] text-muted">{k}</p><p className="font-display text-lg font-bold" style={{ color: app.ink }}>{v}</p>
            </div>
          ))}
        </motion.div>
      )}
      {screen.bars && (
        <motion.div variants={item} className="flex h-20 items-end gap-1.5 rounded-2xl bg-paper p-3" aria-hidden>
          {screen.bars.map((b, i) => (
            <motion.span key={i} className="flex-1 rounded-md" style={{ background: i === screen.bars!.length - 1 ? app.color : `${app.color}55` }}
              initial={{ height: 0 }} animate={{ height: `${b}%` }} transition={{ type: 'spring', stiffness: 160, damping: 18, delay: 0.15 + i * 0.04 }} />
          ))}
        </motion.div>
      )}
      {screen.progress?.map(([k, v]) => (
        <motion.div key={k} variants={item}>
          <div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{k}</span><span className="text-muted">{v}%</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-paper">
            <motion.div className="h-full rounded-full" style={{ background: app.color }} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.2 }} />
          </div>
        </motion.div>
      ))}
      {screen.list && (
        <div className="flex flex-col gap-1.5">
          {screen.list.map((r) => (
            <motion.div key={r.l} variants={item} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2.5">
              <span className="min-w-0"><b className="block truncate text-[13px]">{r.l}</b>{r.s && <span className="block truncate text-[11px] text-muted">{r.s}</span>}</span>
              {r.tone ? <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE[r.tone]}`}>{r.r}</span> : <b className="shrink-0 text-[13px]">{r.r}</b>}
            </motion.div>
          ))}
        </div>
      )}
      {screen.note && (
        <motion.div variants={item} className="mt-auto flex items-start gap-2 rounded-2xl bg-space p-3 text-[12px] font-semibold leading-snug text-white">
          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-gold shadow-[0_0_8px_#fbbf24]" />{screen.note}
        </motion.div>
      )}
    </motion.div>
  )
}

/** Marco de celular. */
export function PhoneFrame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative h-[560px] w-[290px] rounded-[44px] border-[10px] border-ink bg-white shadow-[0_40px_90px_rgba(20,20,43,.3)] ${className}`}>
      <span aria-hidden className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-ink" />
      <div className="h-full overflow-hidden rounded-[34px] pt-6">{children}</div>
    </div>
  )
}
