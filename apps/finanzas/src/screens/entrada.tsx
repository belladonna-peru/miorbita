import { useState } from 'react'
import { motion } from 'motion/react'
import { Boton, Campo, Entrada, Icono, Interruptor, Monto, Orbi, Seleccion, useAccion, type Animo } from '@miorbita/ui'
import * as D from '../db/datos'

type CuentaInicial = { nombre: string; tipo: string; saldo: number | null; deDe: 'yo' | 'pareja' }
const SUGERIDAS: CuentaInicial[] = [
  { nombre: 'Efectivo', tipo: 'efectivo', saldo: null, deDe: 'yo' },
  { nombre: 'Yape', tipo: 'billetera', saldo: null, deDe: 'yo' },
]

/** Primera vez: tu nombre, con quién compartes la plata (opcional), tus cuentas con lo que tienes hoy y un PIN. */
export function Bienvenida() {
  const [paso, setPaso] = useState<1 | 2>(1)
  const [nombre, setNombre] = useState('')
  const [conPareja, setConPareja] = useState(false)
  const [pareja, setPareja] = useState('')
  const [cuentas, setCuentas] = useState<CuentaInicial[]>(SUGERIDAS)
  const [conPin, setConPin] = useState(false)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const { correr, ocupado } = useAccion()
  const primer = nombre.trim().split(' ')[0]

  const cambiar = (i: number, c: Partial<CuentaInicial>) => setCuentas((l) => l.map((x, j) => (j === i ? { ...x, ...c } : x)))

  const seguir = () => {
    if (nombre.trim().length < 2) return setError('Escribe tu nombre para empezar.')
    if (conPareja && pareja.trim().length < 2) return setError('Escribe el nombre de la otra persona.')
    setError(''); setPaso(2)
  }
  const empezar = () => {
    const validas = cuentas.filter((c) => c.nombre.trim())
    if (!validas.length) return setError('Agrega al menos una cuenta (por ejemplo, Efectivo).')
    if (conPin && !/^\d{4}$/.test(pin)) return setError('El PIN tiene 4 números.')
    setError('')
    correr(() => D.empezar({
      nombre: nombre.trim(), pareja: conPareja ? pareja.trim() : null, pin: conPin ? pin : null,
      cuentas: validas.map((c) => ({ nombre: c.nombre.trim(), tipo: c.tipo, saldo: c.saldo ?? 0, deDe: c.deDe })),
    }))
  }

  return (
    <div className="calido grid min-h-dvh grid-cols-1 lg:grid-cols-[1fr_1.1fr]">
      <aside className="flex flex-col justify-center gap-6 px-6 pb-4 pt-10 lg:px-16">
        <div className="flex items-center gap-3 text-app-ink"><Icono n="billetera" size={26} /><b className="font-display text-lg">Orbi Finanzas</b></div>
        <Orbi size={120} animo={primer ? 'celebra' : 'feliz'} />
        <h1 className="font-display text-[clamp(34px,5vw,58px)] font-bold leading-[0.98] tracking-[-.035em]">
          {primer ? <>¡Hola, {primer}!<br />Que tu plata te rinda.</> : <>Hola, soy Orbi.<br />Te ayudo con tu plata.</>}
        </h1>
        <ul className="flex flex-col gap-2 text-[16px] text-muted">
          {['Anota un gasto en 3 segundos, hasta con tu voz.', 'Sabes cuánto puedes gastar hoy sin pasarte.', 'Tarjetas, préstamos y metas en un solo lugar. Sin internet.'].map((t) => (
            <li key={t} className="flex items-start gap-2"><span className="mt-0.5 text-app"><Icono n="check" size={20} /></span>{t}</li>
          ))}
        </ul>
      </aside>
      <main className="flex items-center justify-center px-5 pb-10 lg:py-10">
        <motion.form key={paso} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} noValidate
          onSubmit={(e) => { e.preventDefault(); if (paso === 1) seguir(); else empezar() }}
          className="flex w-full max-w-lg flex-col gap-5 rounded-[32px] bg-white p-6 shadow-[0_30px_80px_rgba(6,95,70,.12)] ring-1 ring-line sm:p-8">
          <p className="text-sm font-bold text-app-ink">Paso {paso} de 2</p>
          {paso === 1 ? (
            <>
              <h2 className="-mt-3 font-display text-2xl font-bold">Empecemos</h2>
              <Campo etiqueta="¿Cómo te llamas?" error={error && nombre.trim().length < 2 ? error : undefined}>
                <Entrada value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Tu nombre" autoFocus />
              </Campo>
              <Interruptor activo={conPareja} cambiar={setConPareja} etiqueta="Llevo la plata con alguien más" ayuda="Tu pareja o familia: cada uno con sus cuentas y gastos." />
              {conPareja && (
                <Campo etiqueta="¿Cómo se llama?" error={error && pareja.trim().length < 2 ? error : undefined}>
                  <Entrada value={pareja} onChange={(e) => setPareja(e.target.value)} placeholder="Ej.: Yanely" />
                </Campo>
              )}
              <Boton type="submit" variante="secundario" tam="lg">Seguir</Boton>
            </>
          ) : (
            <>
              <div className="-mt-3">
                <h2 className="font-display text-2xl font-bold">¿Dónde tienes tu plata hoy?</h2>
                <p className="mt-1 text-[15px] text-muted">Escribe cuánto hay ahora en cada una. Si no sabes exacto, pon un aproximado: luego lo ajustas.</p>
              </div>
              <ul className="flex flex-col gap-3">
                {cuentas.map((c, i) => (
                  <li key={i} className="rounded-2xl bg-paper p-3 ring-1 ring-line">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px]">
                      <Entrada value={c.nombre} onChange={(e) => cambiar(i, { nombre: e.target.value })} aria-label={`Nombre de la cuenta ${i + 1}`} placeholder="Ej.: BCP, Interbank, Visa" />
                      <Seleccion value={c.tipo} onChange={(e) => cambiar(i, { tipo: e.target.value })} aria-label={`Tipo de la cuenta ${i + 1}`}>
                        {Object.entries(D.TIPOS_CUENTA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                      </Seleccion>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1"><Monto valor={c.saldo} cambiar={(v) => cambiar(i, { saldo: v })} aria-label={c.tipo === 'tarjeta' ? `Deuda de ${c.nombre || 'la tarjeta'}` : `Saldo de ${c.nombre || 'la cuenta'}`} /></div>
                      {conPareja && (
                        <Seleccion value={c.deDe} onChange={(e) => cambiar(i, { deDe: e.target.value as 'yo' | 'pareja' })} aria-label="De quién es" className="!w-36">
                          <option value="yo">{primer || 'Yo'}</option><option value="pareja">{pareja.split(' ')[0] || 'Pareja'}</option>
                        </Seleccion>
                      )}
                      <button type="button" onClick={() => setCuentas((l) => l.filter((_, j) => j !== i))} aria-label={`Quitar ${c.nombre || 'cuenta'}`}
                        className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-muted hover:bg-black/5"><Icono n="borrar" size={20} /></button>
                    </div>
                    {c.tipo === 'tarjeta' && <p className="mt-1.5 px-1 text-sm text-muted">En tarjetas escribe cuánto debes hoy.</p>}
                  </li>
                ))}
              </ul>
              <Boton type="button" variante="suave" icono="mas2" onClick={() => setCuentas((l) => [...l, { nombre: '', tipo: 'banco', saldo: null, deDe: 'yo' }])}>Agregar otra cuenta</Boton>
              <Interruptor activo={conPin} cambiar={setConPin} etiqueta="Proteger con PIN" ayuda="Pide 4 números al abrir la app." />
              {conPin && (
                <Campo etiqueta="Elige tu PIN">
                  <Entrada value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" type="password" autoComplete="new-password" placeholder="••••" className="text-center text-2xl tracking-[.6em]" />
                </Campo>
              )}
              {error && <p className="text-sm font-semibold text-bad" role="alert">{error}</p>}
              <div className="flex gap-2">
                <Boton type="button" variante="fantasma" onClick={() => setPaso(1)}>Atrás</Boton>
                <Boton type="submit" variante="secundario" tam="lg" className="flex-1" cargando={ocupado}>Empezar</Boton>
              </div>
            </>
          )}
        </motion.form>
      </main>
    </div>
  )
}

/** Pantalla de PIN con teclado grande. */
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
        {[0, 1, 2, 3].map((i) => <span key={i} className={`h-4 w-4 rounded-full transition-colors ${i < pin.length ? 'bg-app' : 'bg-black/15'}`} />)}
      </motion.div>
      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((t, i) => t ? (
          <button key={i} onClick={() => tecla(t)} aria-label={t === '⌫' ? 'Borrar' : t}
            className="grid h-[72px] w-[72px] place-items-center rounded-full bg-white font-display text-2xl font-bold shadow-sm ring-1 ring-line active:bg-app-tint">{t}</button>
        ) : <span key={i} />)}
      </div>
    </div>
  )
}
