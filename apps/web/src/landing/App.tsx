'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { A11yProvider, useA11y } from './lib/a11y'
import { scrollTop, useSmoothScroll } from './lib/smooth-scroll'
import { useRouter } from 'next/navigation'
import { APP_OF_ROUTE, registerPush, useRoute, type Route } from './lib/router'
import { APPS } from './data/content'
import { isTouch, startTilt } from './lib/tilt'
import { Cursor } from './components/ui'
import { Nav } from './components/Nav'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { AppPage } from './pages/AppPage'
import { Pricing } from './sections/Pricing'
import { CommerceDemo } from './pages/CommerceDemo'
import { Buddy } from './sections/Finale'

const TITLES: Record<Route, string> = {
  inicio: 'MiÓrbita — Muchas apps que te ayudan, en una sola',
  finanzas: 'Orbi Finanzas — MiÓrbita',
  rentas: 'Orbi Rentas — MiÓrbita',
  comercio: 'Orbi Comercio — MiÓrbita',
  familia: 'Orbi Familia — MiÓrbita',
  planes: 'Planes y precios — MiÓrbita',
  'comercio-demo': 'Demo de Orbi Comercio — MiÓrbita',
}

function colorOf(route: Route) {
  const id = APP_OF_ROUTE[route]
  if (route === 'comercio-demo') return '#ec4899'
  return id ? APPS.find((a) => a.id === id)!.color : route === 'planes' ? '#fbbf24' : '#6366f1'
}

function Page() {
  const route = useRoute()
  const router = useRouter()
  useEffect(() => { registerPush((href) => router.push(href, { scroll: false })) }, [router])
  const { motionOK } = useA11y()
  useSmoothScroll(motionOK)
  const [buddy, setBuddy] = useState(false)
  const first = useRef(true)

  useEffect(() => { if (isTouch()) startTilt() }, [])
  useEffect(() => {
    const on = () => setBuddy(window.scrollY > window.innerHeight * 0.8)
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useLayoutEffect(() => {
    document.title = TITLES[route]
    if (first.current) { first.current = false; return }
    scrollTop()
    const t = setTimeout(() => ScrollTrigger.refresh(), 700)
    return () => clearTimeout(t)
  }, [route])

  const appId = APP_OF_ROUTE[route]

  return (
    <>
      <a href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-xl focus:bg-gold focus:px-4 focus:py-2 focus:font-bold focus:text-space">Saltar al contenido</a>
      <Cursor />
      <Nav route={route} />
      <AnimatePresence mode="wait">
        <motion.main key={route} id="contenido" tabIndex={-1} className="outline-none"
          initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: motionOK ? 0.35 : 0 } }} exit={{ opacity: 0, transition: { duration: motionOK ? 0.25 : 0 } }}>
          {route === 'inicio' && <Home />}
          {appId && <AppPage id={appId} />}
          {route === 'planes' && <Pricing />}
          {route === 'comercio-demo' && <CommerceDemo />}
        </motion.main>
      </AnimatePresence>
      <Footer />
      {motionOK && <Curtain route={route} />}
      {(buddy || route !== 'inicio') && <Buddy />}
    </>
  )
}

/** Telón de transición entre páginas, en el color de la página que llega. */
function Curtain({ route }: { route: Route }) {
  const [shown, setShown] = useState<Route | null>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setShown(route)
    const t = setTimeout(() => setShown(null), 650)
    return () => clearTimeout(t)
  }, [route])
  return (
    <AnimatePresence>
      {shown && (
        <motion.div key={shown} aria-hidden className="pointer-events-none fixed inset-0 z-[60] grid place-items-center"
          style={{ background: colorOf(shown) }}
          initial={{ clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}>
          <motion.span initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="font-display text-5xl font-bold text-white">
            {TITLES[shown].split(' — ')[0]}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function App() {
  return <A11yProvider><Page /></A11yProvider>
}
