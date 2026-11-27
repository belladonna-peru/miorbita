'use client'
import { motion } from 'motion/react'
import { OrbiMini } from '@/landing/components/OrbiMini'
import type { Mood } from '@/landing/data/content'

type Props = { mood: Mood; say: string; sub?: string; step?: { n: number; of: number }; children: React.ReactNode }

/** Marco de las pantallas de cuenta: Orbi a un lado (arriba en el celular), el formulario al otro. */
export function Frame({ mood, say, sub, step, children }: Props) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(380px,0.9fr)_1.1fr]">
      <aside className="mesh grain relative flex flex-col justify-between gap-6 overflow-hidden px-6 pb-8 pt-6 text-white lg:px-12 lg:py-10">
        <a href="/" className="relative z-10 flex items-center gap-2.5 self-start" aria-label="MiÓrbita, volver al inicio">
          <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden><circle cx="17" cy="17" r="8" fill="#6366F1" /><ellipse cx="17" cy="17" rx="15" ry="6" fill="none" stroke="#FBBF24" strokeWidth="1.8" transform="rotate(-20 17 17)" /></svg>
          <span className="font-display text-lg font-bold tracking-tight">MiÓrbita</span>
        </a>
        <div className="relative z-10 flex items-center gap-5 lg:flex-col lg:items-start lg:gap-8">
          <OrbiMini size={96} mood={mood} follow className="shrink-0 lg:hidden" />
          <OrbiMini size={180} mood={mood} follow className="hidden lg:block" />
          <div className="min-w-0">
            <motion.p key={say} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="font-display text-[clamp(26px,3.4vw,46px)] font-bold leading-[1.02] tracking-[-.03em]" aria-live="polite">
              {say}
            </motion.p>
            {sub && <p className="mt-3 max-w-md text-base text-white/70 [overflow-wrap:anywhere]">{sub}</p>}
          </div>
        </div>
        {step && (
          <div className="relative z-10 hidden items-center gap-2 lg:flex" aria-label={`Paso ${step.n} de ${step.of}`}>
            {Array.from({ length: step.of }, (_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i < step.n ? 'w-10 bg-gold' : 'w-5 bg-white/25'}`} />
            ))}
            <span className="ml-2 text-sm text-white/60">Paso {step.n} de {step.of}</span>
          </div>
        )}
      </aside>
      <main id="contenido" className="flex items-start justify-center bg-paper px-5 py-10 sm:px-10 lg:items-center lg:py-16">
        <div className="w-full max-w-[520px]">{children}</div>
      </main>
    </div>
  )
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'info'; children: React.ReactNode }) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl px-4 py-3 text-[15px] font-semibold ${kind === 'error' ? 'bg-[#fdecec] text-[#9b1c1c]' : 'bg-[#e8fbf2] text-[#047857]'}`}>
      {children}
    </p>
  )
}

export function Submit({ pending, children, className = '' }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" disabled={pending} aria-busy={pending}
      className={`relative flex w-full items-center justify-center gap-2 rounded-2xl bg-space px-6 py-4 text-base font-extrabold text-white transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-70 ${className}`}>
      {pending && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
      {children}
    </button>
  )
}
