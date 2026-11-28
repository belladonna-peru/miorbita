import { useState } from 'react'
import { motion } from 'motion/react'
import { Orbi, type Animo } from '../components/Orbi'
import { Boton, Campo, Entrada, Interruptor, useAccion } from '../components/ui'
import { Icono } from '../components/iconos'
import * as D from '../db/datos'

/** Primera vez: nombre, cómo firma los mensajes y, si quiere, un PIN. */
export function Bienvenida() {
  const [nombre, setNombre] = useState('')
  const [firma, setFirma] = useState('')
  const [celular, setCelular] = useState('')
  const [conPin, setConPin] = useState(false)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const { correr, ocupado } = useAccion()
  const primer = nombre.trim().split(' ')[0]

  const empezar = () => {
    if (nombre.trim().length < 2) return setError('Escribe tu nombre para empezar.')
    if (conPin && !/^\d{4}$/.test(pin)) return setError('El PIN tiene 4 números.')
    setError('')
    correr(async () => {
      await D.guardarPerfil({ nombre: nombre.trim(), firma: firma.trim() || nombre.trim(), celular: celular.trim() || null })
      if (conPin) await D.ponerPin(pin)
    })
  }

  return (
    <div className="calido grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="flex flex-col justify-center gap-6 px-6 pb-4 pt-10 lg:px-16">
        <div className="flex items-center gap-3 text-ren-ink"><Icono n="espacios" size={26} /><b className="font-display text-lg">Orbi Rentas</b></div>
        <Orbi size={120} animo={primer ? 'celebra' : 'feliz'} />
        <h1 className="font-display text-[clamp(34px,5vw,58px)] font-bold leading-[0.98] tracking-[-.035em]">
          {primer ? <>¡Hola, {primer}!<br />Cobremos sin perseguir a nadie.</> : <>Hola, soy Orbi.<br />Te ayudo a cobrar tus alquileres.</>}
        </h1>
        <ul className="flex flex-col gap-2 text-[16px] text-muted">
          {['Funciona sin internet: todo se guarda en este equipo.', 'Recordatorios amables por WhatsApp en un toque.', 'Agua y luz repartidas sin calculadora.'].map((t) => (
            <li key={t} className="flex items-start gap-2"><span className="mt-0.5 text-ren"><Icono n="check" size={20} /></span>{t}</li>
          ))}
        </ul>
      </aside>
      <main className="flex items-center justify-center px-5 pb-10 lg:py-10">
        <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onSubmit={(e) => { e.preventDefault(); empezar() }}
          className="flex w-full max-w-md flex-col gap-5 rounded-[32px] bg-white p-6 shadow-[0_30px_80px_rgba(154,52,18,.12)] ring-1 ring-line sm:p-8" noValidate>
          <h2 className="font-display text-2xl font-bold">Empecemos</h2>
          <Campo etiqueta="¿Cómo te llamas?" error={error && nombre.trim().length < 2 ? error : undefined}>
            <Entrada value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Tu nombre" autoFocus />
          </Campo>
          <Campo etiqueta="¿Cómo firmas tus mensajes?" ayuda="Así aparecerás en los recordatorios y recibos.">
            <Entrada value={firma} onChange={(e) => setFirma(e.target.value)} placeholder={nombre ? `${nombre} – Alquileres` : 'Ej.: Miguel – Casas Santa Anita'} />
          </Campo>
          <Campo etiqueta="Tu celular (opcional)"><Entrada value={celular} onChange={(e) => setCelular(e.target.value)} inputMode="tel" placeholder="987 654 321" /></Campo>
          <Interruptor activo={conPin} cambiar={setConPin} etiqueta="Proteger con PIN" ayuda="Pide 4 números al abrir la app." />
          {conPin && (
            <Campo etiqueta="Elige tu PIN" error={error && conPin && !/^\d{4}$/.test(pin) ? error : undefined}>
              <Entrada value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" type="password" autoComplete="new-password" placeholder="••••" className="text-center text-2xl tracking-[.6em]" />
            </Campo>
          )}
          <Boton type="submit" variante="secundario" tam="lg" cargando={ocupado}>Empezar</Boton>
        </motion.form>
      </main>
    </div>
  )
}

/** Pantalla de PIN: teclado grande, fácil de tocar. */
export function Bloqueo({ nombre, abrir }: { nombre: string; abrir: () => void }) {
  const [pin, setPin] = useState('')
  const [animo, setAnimo] = useState<Animo>('dormido')
  const [mal, setMal] = useState(false)

  const tecla = async (t: string) => {
    if (t === '⌫') { setPin((p) => p.slice(0, -1)); return }
    const nuevo = (pin + t).slice(0, 4)
    setPin(nuevo); setAnimo('guino'); setMal(false)
    if (nuevo.length === 4) {
      if (await D.pinCorrecto(nuevo)) { setAnimo('celebra'); setTimeout(abrir, 250) }
      else { setAnimo('preocupado'); setMal(true); setTimeout(() => setPin(''), 350) }
    }
  }
  return (
    <div className="calido flex min-h-dvh flex-col items-center justify-center gap-6 px-6 py-10">
      <Orbi size={110} animo={animo} />
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold">Hola, {nombre.split(' ')[0]}</h1>
        <p className={`mt-1 text-[16px] ${mal ? 'font-semibold text-bad' : 'text-muted'}`} role={mal ? 'alert' : undefined}>{mal ? 'Ese no es tu PIN. Inténtalo otra vez.' : 'Escribe tu PIN para entrar'}</p>
      </div>
      <motion.div className="flex gap-4" animate={mal ? { x: [0, -10, 10, -6, 6, 0] } : {}} aria-label={`${pin.length} de 4 números`}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={`h-4 w-4 rounded-full transition-colors ${i < pin.length ? 'bg-ren' : 'bg-black/15'}`} />)}
      </motion.div>
      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((t, i) => t ? (
          <button key={i} onClick={() => tecla(t)} aria-label={t === '⌫' ? 'Borrar' : t}
            className="grid h-[72px] w-[72px] place-items-center rounded-full bg-white font-display text-2xl font-bold shadow-sm ring-1 ring-line active:bg-ren-tint">{t}</button>
        ) : <span key={i} />)}
      </div>
    </div>
  )
}
