import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { APPS, type AppId } from '../data/content'
import { OrbiMini } from '../components/OrbiMini'
import { Icon, ICONS } from '../components/ui'
import { useA11y } from '../lib/a11y'
import { ComDemo, FamDemo, FinDemo, RenDemo } from './demos'
import { go, ROUTE_OF_APP } from '../lib/router'

const DEMO: Record<AppId, () => React.JSX.Element> = { fin: FinDemo, ren: RenDemo, com: ComDemo, fam: FamDemo }

/** Cada app tiene su propia textura de fondo: cuaderno de cuentas, plano, confeti de tienda, curvas de mapa. */
const PATTERN: Record<AppId, string> = {
  fin: 'linear-gradient(#10b98114 1px, transparent 1px), linear-gradient(90deg, #10b98114 1px, transparent 1px)',
  ren: 'linear-gradient(#f9731618 2px, transparent 2px), linear-gradient(90deg, #f9731618 2px, transparent 2px)',
  com: 'radial-gradient(#ec489930 2px, transparent 2.5px)',
  fam: 'repeating-radial-gradient(circle at 80% 40%, transparent 0 38px, #0ea5e91c 38px 40px)',
}
const PATTERN_SIZE: Record<AppId, string> = { fin: '28px 28px', ren: '96px 96px', com: '26px 26px', fam: 'auto' }

/**
 * Problema → solución. En escritorio la sección se fija y avanza en horizontal con el scroll
 * (GSAP ScrollTrigger + containerAnimation). En celular o con movimiento reducido, es una columna normal.
 */
export function Problems() {
  const section = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const { motionOK, speak } = useA11y()

  useLayoutEffect(() => {
    if (!section.current || !track.current) return
    const mm = gsap.matchMedia()
    mm.add({ desktop: '(min-width: 1024px)' }, (c) => {
      if (!c.conditions?.desktop || !motionOK) return
      const t = track.current!
      const tween = gsap.to(t, {
        x: () => -(t.scrollWidth - window.innerWidth),
        ease: 'none',
        scrollTrigger: {
          trigger: section.current,
          pin: true,
          scrub: 0.8,
          end: () => '+=' + (t.scrollWidth - window.innerWidth),
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            gsap.set(bar.current, { scaleX: self.progress })
            setActive(Math.min(APPS.length - 1, Math.round(self.progress * APPS.length - 0.35)))
          },
        },
      })
      gsap.utils.toArray<HTMLElement>('[data-panel]', t).forEach((panel) => {
        gsap.from(panel.querySelectorAll('[data-in]'), {
          y: 60, opacity: 0, rotate: 2, stagger: 0.08, ease: 'expo.out',
          scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left 75%', end: 'left 25%', scrub: true },
        })
        const strike = panel.querySelector('[data-strike]')
        if (strike) gsap.fromTo(strike, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left 35%', end: 'left 0%', scrub: true } })
      })
      return () => tween.scrollTrigger?.kill()
    })
    mm.add('(max-width: 1023px)', () => {
      if (!motionOK) return
      gsap.utils.toArray<HTMLElement>('[data-strike]', section.current!).forEach((el) => {
        gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 75%', end: 'top 45%', scrub: true } })
      })
    })
    ScrollTrigger.refresh()
    return () => mm.revert()
  }, [motionOK])

  return (
    <div>{/* contenedor estable: GSAP envuelve la sección fijada y React necesita un padre propio */}
    <section id="problemas" ref={section} className="relative overflow-hidden bg-paper lg:h-screen" aria-label="Problemas y soluciones">
      <div className="pointer-events-none absolute inset-x-0 top-24 z-10 mx-auto hidden w-[min(1180px,calc(100%-48px))] items-center gap-4 lg:flex">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line"><div ref={bar} className="h-full origin-left scale-x-0 rounded-full bg-ink" /></div>
        <ol className="flex gap-2">
          {APPS.map((a, i) => (
            <li key={a.id} className="rounded-full px-3 py-1 text-xs font-bold transition-all duration-500"
              style={{ background: i === active ? a.color : 'transparent', color: i === active ? '#fff' : 'var(--color-muted)' }}>{a.short}</li>
          ))}
        </ol>
      </div>

      <div ref={track} className="flex flex-col lg:h-full lg:w-max lg:flex-row">
        <div className="flex flex-col justify-center gap-6 px-6 pb-8 pt-28 lg:h-full lg:w-[42vw] lg:pl-[max(24px,calc((100vw-1180px)/2))] lg:pt-20">
          <p className="text-sm font-bold uppercase tracking-[.14em] text-muted">Las primeras 4 apps, por dentro</p>
          <h2 className="font-display text-[clamp(44px,6vw,92px)] font-bold leading-[.92] tracking-[-.045em]">¿Qué te<br />quita el<br /><span className="text-orbi">sueño?</span></h2>
          <p className="max-w-sm text-lg text-muted">Cada app nace de un problema real. Pruébalas aquí mismo, sin crear cuenta.</p>
          <span className="hidden items-center gap-2 text-sm font-bold text-ink lg:flex">Sigue bajando <Icon d={ICONS.arrow} size={18} /></span>
        </div>

        {APPS.map((a, i) => {
          const Demo = DEMO[a.id]
          return (
            <article key={a.id} data-panel aria-labelledby={`p-${a.id}`} data-orbi-mood={a.mood} data-orbi-say={a.orbi} data-orbi-color={a.color}
              className="relative flex min-h-screen w-full shrink-0 items-center px-6 py-16 lg:h-full lg:w-[100vw] lg:px-[max(24px,calc((100vw-1180px)/2))] lg:py-0"
              style={{ backgroundColor: a.tint, backgroundImage: PATTERN[a.id], backgroundSize: PATTERN_SIZE[a.id] }}>
              <span aria-hidden className="pointer-events-none absolute -right-10 bottom-[-6vw] font-display text-[34vw] font-bold leading-none opacity-[.06] lg:text-[26vw]" style={{ color: a.color }}>0{i + 1}</span>
              <div className={`relative grid w-full items-center gap-10 ${i % 2 ? 'lg:grid-cols-[1fr_1.05fr]' : 'lg:grid-cols-[1.05fr_1fr]'}`}>
                <div className="flex flex-col gap-5">
                  <span data-in className="self-start rounded-full bg-white px-3 py-1.5 text-xs font-extrabold tracking-[.08em]" style={{ color: a.ink }}>{a.name.toUpperCase()}</span>
                  <h3 id={`p-${a.id}`} data-in className="relative self-start font-hand text-[clamp(40px,5vw,72px)] leading-[.95] text-[#292524]">
                    “{a.problem}”
                    <span data-strike aria-hidden className="absolute -bottom-1 left-0 h-[5px] w-full origin-left rounded-full" style={{ background: a.color, transform: motionOK ? 'scaleX(0)' : 'scaleX(1)' }} />
                  </h3>
                  <p data-in className="max-w-lg font-display text-[clamp(22px,2.2vw,30px)] font-semibold leading-snug tracking-tight">{a.solution}</p>
                  <div data-in className="flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-extrabold text-white" style={{ background: a.color }}><Icon d={ICONS.check} size={16} /> {a.result}</span>
                    {a.inclusion.map((t) => <span key={t} className="rounded-full bg-white px-3 py-2 text-xs font-bold" style={{ color: a.ink }}>{t}</span>)}
                  </div>
                  <div data-in className="flex items-center gap-3">
                    <OrbiMini size={84} mood={a.mood} />
                    <span className="glass-light rounded-[18px_18px_18px_4px] px-4 py-2.5 text-sm font-bold shadow-sm">{a.orbi}</span>
                    <button onClick={() => speak(`${a.problem}. ${a.solution}`)} aria-label={`Escuchar: ${a.problem}`}
                      className="ml-1 grid h-10 w-10 place-items-center rounded-full bg-ink text-white"><Icon d={ICONS.speaker} size={18} /></button>
                  </div>
                  <button data-in onClick={() => go(ROUTE_OF_APP[a.id])}
                    className="group flex items-center gap-3 self-start rounded-full bg-ink py-2 pl-5 pr-2 text-sm font-extrabold text-white transition-transform hover:-translate-y-0.5">
                    Ver todo lo que hará {a.name}
                    <span className="grid h-9 w-9 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-[-45deg]" style={{ background: a.color }}><Icon d={ICONS.arrow} size={18} /></span>
                  </button>
                </div>
                <div data-in className={`flex justify-center ${i % 2 ? 'lg:order-first lg:justify-start' : 'lg:justify-end'}`}><Demo /></div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
    </div>
  )
}
