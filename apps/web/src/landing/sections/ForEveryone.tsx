import { useState } from 'react'
import { motion } from 'motion/react'
import { APPS, type AppId } from '../data/content'
import { OrbiMini } from '../components/OrbiMini'
import { Icon, spotlight, useTilt } from '../components/ui'
import { useA11y } from '../lib/a11y'

const reveal = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
}

/** Bento de inclusión + prueba de resiliencia: apaga una app y las demás siguen. */
export function ForEveryone() {
  const a11y = useA11y()
  const [off, setOff] = useState<Partial<Record<AppId, boolean>>>({})
  const anyOff = Object.values(off).some(Boolean)

  return (
    <section id="todos" className="mesh grain relative overflow-hidden py-28 text-white" data-orbi-mood="feliz" data-orbi-say="Hecho para todos, sin excepción." data-orbi-color="#fbbf24">
      <div className="relative mx-auto w-[min(1180px,calc(100%-40px))]">
        <motion.h2 {...reveal} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mb-12 max-w-3xl font-display text-[clamp(40px,5.5vw,80px)] font-bold leading-[.92] tracking-[-.045em]">
          Pensado para <span className="text-gold">todos</span>, no solo para expertos.
        </motion.h2>

        <div className="grid gap-4 md:grid-cols-6">
          <Tile className="md:col-span-3 md:row-span-2" glow="rgb(16 185 129 / .28)" delay={0}>
            <div className="flex h-full flex-col gap-5">
              <Tag>Habla, no escribas</Tag>
              <p className="font-display text-3xl font-bold leading-tight tracking-tight">“Gasté 12 en menú.”<br /><span className="text-emerald-300">Listo. Orbi lo anotó.</span></p>
              <div className="mt-auto flex items-end gap-1.5" aria-hidden>
                {Array.from({ length: 34 }).map((_, i) => (
                  <motion.span key={i} className="w-full rounded-full bg-emerald-300/80"
                    animate={a11y.motionOK ? { height: [8, 20 + ((i * 37) % 48), 10] } : { height: 14 }}
                    transition={{ duration: 1.2 + (i % 5) * 0.15, repeat: Infinity, ease: 'easeInOut' }} />
                ))}
              </div>
            </div>
          </Tile>

          <Tile className="md:col-span-3" glow="rgb(99 102 241 / .3)" delay={0.05}>
            <Tag>Hazlo a tu medida</Tag>
            <p className="mb-4 mt-3 text-indigo-100/80">Pruébalo ahora mismo en esta página:</p>
            <div className="flex flex-wrap gap-2">
              {([['big', 'Letra grande'], ['contrast', 'Alto contraste'], ['simple', 'Modo simple']] as const).map(([k, t]) => (
                <button key={k} role="switch" aria-checked={a11y[k]} onClick={() => a11y.toggle(k)}
                  className={`rounded-full px-4 py-2.5 text-sm font-bold transition-all duration-300 ${a11y[k] ? 'bg-gold text-space' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                  {a11y[k] ? '✓ ' : ''}{t}
                </button>
              ))}
              <button onClick={() => a11y.speak('Pensado para todos. Puedes hablarle a Orbi, usar letra grande y escuchar cada pantalla.')}
                className="rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold hover:bg-white/20">Escuchar</button>
            </div>
          </Tile>

          <Tile className="md:col-span-1" delay={0.1}><Big icon="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5v.01" t="Sin internet" s="Guarda y sincroniza luego" /></Tile>
          <Tile className="md:col-span-1" delay={0.14}><Big icon="M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" t="Sin banco" s="Efectivo, Yape o Plin" /></Tile>
          <Tile className="md:col-span-1" delay={0.18}><Big icon="M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2" t="Cualquier celular" s="Liviana, pocos datos" /></Tile>

          <Tile className="md:col-span-6" glow="rgb(251 191 36 / .22)" delay={0.1}>
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <OrbiMini size={96} mood={anyOff ? 'guino' : 'feliz'} />
                <div>
                  <Tag>Prueba de resistencia</Tag>
                  <p className="mt-2 font-display text-3xl font-bold tracking-tight">{anyOff ? 'Tranquilo, las demás siguen.' : 'Apaga una. Las demás siguen.'}</p>
                </div>
              </div>
              <div className="grid w-full grid-cols-2 gap-3 md:w-auto md:grid-cols-4">
                {APPS.map((x) => {
                  const on = !off[x.id]
                  return (
                    <button key={x.id} role="switch" aria-checked={on} aria-label={`${x.name}: ${on ? 'funcionando' : 'en pausa'}`}
                      onClick={() => setOff((o) => ({ ...o, [x.id]: on }))}
                      className="flex min-w-[140px] flex-col gap-3 rounded-2xl p-4 text-left transition-all duration-500"
                      style={{ background: on ? 'rgb(255 255 255 / .08)' : 'rgb(255 255 255 / .02)', boxShadow: on ? `0 0 0 1px ${x.color}66, 0 10px 40px ${x.color}33` : '0 0 0 1px rgb(255 255 255 / .1)', filter: on ? 'none' : 'grayscale(1)', opacity: on ? 1 : 0.55 }}>
                      <span className="flex items-center justify-between font-bold">{x.short}
                        <span className="relative h-6 w-11 rounded-full transition-colors" style={{ background: on ? x.color : '#4b4b66' }}>
                          <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white ${on ? 'right-[3px]' : 'left-[3px]'}`} />
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-xs font-bold">
                        <span className={`h-2 w-2 rounded-full ${on ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-white/40'}`} />{on ? 'Funcionando' : 'En pausa'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </Tile>
        </div>
      </div>
    </section>
  )
}

function Tile({ children, className = '', glow, delay = 0 }: { children: React.ReactNode; className?: string; glow?: string; delay?: number }) {
  const tilt = useTilt(4)
  return (
    <motion.div {...reveal} transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }} className={className}>
      <motion.div {...tilt} onMouseMove={(e) => { spotlight(e); tilt.onMouseMove(e) }}
        className="spotlight glass h-full rounded-[28px] p-6" style={{ ...tilt.style, ['--glow' as string]: glow ?? 'rgb(255 255 255 / .12)' }}>
        {children}
      </motion.div>
    </motion.div>
  )
}
function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-block self-start rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[.12em] text-indigo-100">{children}</span>
}
function Big({ icon, t, s }: { icon: string; t: string; s: string }) {
  return (
    <div className="flex h-full flex-col gap-3">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-gold"><Icon d={icon} size={24} /></span>
      <b className="font-display text-xl leading-tight">{t}</b>
      <span className="text-sm text-indigo-100/70">{s}</span>
    </div>
  )
}
