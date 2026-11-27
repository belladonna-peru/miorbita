import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { gsap } from 'gsap'
import { OrbiMini } from '../components/OrbiMini'
import { Magnetic } from '../components/ui'
import { useA11y } from '../lib/a11y'
import type { Mood } from '../data/content'
import { enter } from '../lib/router'

/** Cierre: tipografía que crece con el scroll (scrubbing) y Orbi celebrando. */
export function Finale() {
  const ref = useRef<HTMLElement>(null)
  const { motionOK } = useA11y()
  useLayoutEffect(() => {
    if (!motionOK || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-big]', { scale: 0.55, opacity: 0.2 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 85%', end: 'top 15%', scrub: true } })
    }, ref)
    return () => ctx.revert()
  }, [motionOK])
  return (
    <section ref={ref} className="mesh grain relative overflow-hidden py-32 text-white" data-orbi-mood="celebra" data-orbi-say="¡Te espero en órbita!" data-orbi-color="#fbbf24">
      <div className="relative mx-auto flex w-[min(1180px,calc(100%-40px))] flex-col items-center gap-10 text-center">
        <h2 data-big className="origin-center font-display text-[clamp(64px,13vw,200px)] font-bold leading-[.85] tracking-[-.06em]">Tu vida,<br /><span className="text-gold">en órbita.</span></h2>
        <OrbiMini size={150} mood="celebra" follow />
        <Magnetic onClick={() => enter()} className="rounded-2xl bg-white px-8 py-4 text-base font-extrabold text-space">Empezar gratis</Magnetic>
      </div>
    </section>
  )
}

const TIPS = ['¿Te leo la página? Toca el ícono de accesibilidad arriba.', 'Arrastra el comparador del cuaderno.', 'Apaga una app en la prueba de resistencia.', 'El plan anual te regala 3 meses.']

type Scene = { mood: Mood; say: string; color: string }
const DEFAULT_SCENE: Scene = { mood: 'feliz', say: '¡Aquí estoy si me necesitas!', color: '#6366f1' }

/** Lee la sección que está al centro de la pantalla (data-orbi-mood / data-orbi-say / data-orbi-color). */
function useScene() {
  const [scene, setScene] = useState<Scene>(DEFAULT_SCENE)
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2
      let found: Scene | null = null
      document.querySelectorAll<HTMLElement>('[data-orbi-mood]').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.left <= cx && r.right >= cx && r.top <= cy && r.bottom >= cy) {
          found = { mood: el.dataset.orbiMood as Mood, say: el.dataset.orbiSay ?? '', color: el.dataset.orbiColor ?? DEFAULT_SCENE.color }
        }
      })
      setScene((prev) => {
        if (!found) return prev // entre páginas no hay sección: conserva la última
        const next: Scene = found
        return prev.say === next.say && prev.mood === next.mood ? prev : next
      })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(read) }
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    const id = window.setInterval(on, 600) // también detecta el avance horizontal de la sección fijada
    read()
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); clearInterval(id); cancelAnimationFrame(raf) }
  }, [])
  return scene
}

/** Orbi acompañante: se mueve solo, cambia de carita según la app o sección que estás viendo y habla al cambiar. */
export function Buddy() {
  const scene = useScene()
  const { motionOK } = useA11y()
  const [open, setOpen] = useState(false)
  const [tip, setTip] = useState<string | null>(null)
  const [n, setN] = useState(0)
  const [hop, setHop] = useState(0)

  // al cambiar de sección: saltito y dice su frase unos segundos
  useEffect(() => {
    setHop((h) => h + 1)
    setTip(null)
    setOpen(true)
    const t = setTimeout(() => setOpen(false), 3200)
    return () => clearTimeout(t)
  }, [scene.say])

  const text = tip ?? scene.say
  return (
    <motion.div className="fixed bottom-4 right-4 z-40 flex items-end gap-2"
      initial={{ opacity: 0, y: 40, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
      <AnimatePresence mode="wait">
        {open && text && (
          <motion.div key={text} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }} role="status"
            className="glass-light mb-8 max-w-[220px] rounded-[18px_18px_4px_18px] px-4 py-3 text-sm font-semibold text-ink shadow-xl"
            style={{ borderLeft: `4px solid ${scene.color}` }}>{text}</motion.div>
        )}
      </AnimatePresence>
      {/* deambula solo: flota en un pequeño recorrido y de vez en cuando se asoma */}
      <motion.div animate={motionOK ? { x: [0, -10, 4, -6, 0], y: [0, -8, -2, -12, 0], rotate: [0, -6, 3, -3, 0] } : {}}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}>
        <motion.button key={hop} initial={motionOK ? { y: 0 } : false} animate={motionOK ? { y: [0, -22, 0, -8, 0], scale: [1, 1.08, 0.95, 1.02, 1] } : {}}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.9 }} aria-label="Hablar con Orbi" aria-expanded={open}
          onClick={() => { setTip(TIPS[n % TIPS.length]); setN((v) => v + 1); setOpen(true) }}
          className="relative grid place-items-center rounded-full">
          <motion.span aria-hidden className="absolute inset-2 rounded-full blur-xl" animate={{ backgroundColor: scene.color, opacity: [0.35, 0.6, 0.35] }} transition={{ opacity: { duration: 3, repeat: Infinity } }} />
          <OrbiMini size={82} mood={scene.mood} follow className="relative" />
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
