import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { money, STATUSES, useCommerce, type Product } from '../../lib/commerce-store'
import { Icon } from '../ui'

type Step = 'shop' | 'cart' | 'checkout' | 'done'
const PAYS = ['Yape', 'Plin', 'Tarjeta', 'Contraentrega']

/** Catálogo web del negocio: lo que ve y usa el cliente para comprar. */
export function Storefront() {
  const s = useCommerce()
  const [step, setStep] = useState<Step>('shop')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todo')
  const [form, setForm] = useState({ name: 'Rosa Quispe', phone: '987 111 222', delivery: 'Delivery' as 'Recojo' | 'Delivery', pay: 'Yape' })
  const [doneId, setDoneId] = useState<number | null>(null)
  const service = s.rubroInfo.service
  const visible = s.products.filter((p) => p.visible)
  const cats = ['Todo', ...Array.from(new Set(visible.map((p) => p.cat)))]
  const list = useMemo(() => visible.filter((p) => (cat === 'Todo' || p.cat === cat) && p.name.toLowerCase().includes(q.toLowerCase())), [visible, cat, q])
  const delivery = service ? 'Recojo' : form.delivery
  const fee = delivery === 'Delivery' ? 5 : 0
  const slug = s.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'tutienda'

  const pay = () => {
    const id = s.nextId
    s.dispatch({ type: 'checkout', customer: form.name || 'Cliente', phone: form.phone, delivery, pay: form.pay })
    setDoneId(id); setStep('done')
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-white text-ink">
      <div className="flex items-center gap-1.5 bg-paper px-3 py-1.5 text-[10px] text-muted"><span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />{slug}.miorbita.com</div>
      <div className="relative min-h-0 flex-1 overflow-y-auto" data-lenis-prevent>
        <motion.header className="px-4 pb-5 pt-4 text-white" animate={{ backgroundColor: s.color }} transition={{ duration: 0.4 }}>
          <div className="flex items-center justify-between">
            <b className="font-display text-lg">{s.storeName}</b>
            <button onClick={() => setStep('cart')} aria-label={`Carrito: ${s.cartCount} productos`} className="relative grid h-10 w-10 place-items-center rounded-full bg-white/20">
              <Icon d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2" size={20} />
              <AnimatePresence>{s.cartCount > 0 && (
                <motion.span key={s.cartCount} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-black text-space">{s.cartCount}</motion.span>
              )}</AnimatePresence>
            </button>
          </div>
          <p className="mt-3 font-display text-xl font-bold leading-tight">{s.banner}</p>
          <label className="mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm text-ink">
            <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" size={16} />
            <span className="sr-only">Buscar en la tienda</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="w-full bg-transparent text-base outline-none" />
          </label>
        </motion.header>
        <div className="flex gap-2 overflow-x-auto px-4 py-3">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className="relative shrink-0 rounded-full px-3 py-1.5 text-xs font-bold">
              {cat === c && <motion.span layoutId="shop-cat" className="absolute inset-0 rounded-full" style={{ background: s.color }} />}
              <span className={`relative ${cat === c ? 'text-white' : 'text-ink'}`}>{c}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 px-4 pb-24">
          <AnimatePresence mode="popLayout">
            {list.map((p) => <Card key={p.id} p={p} />)}
          </AnimatePresence>
          {list.length === 0 && <p className="col-span-2 py-10 text-center text-sm text-muted">No encontramos “{q}”.</p>}
        </div>
      </div>

      <AnimatePresence>
        {s.cartCount > 0 && step === 'shop' && (
          <motion.button initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} onClick={() => setStep('cart')}
            className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-extrabold text-white shadow-xl" style={{ background: s.color }}>
            <span>Ver carrito · {s.cartCount}</span><span>{money(s.cartTotal)}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {step !== 'shop' && (
          <motion.div className="absolute inset-0 z-10 flex flex-col bg-white" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              {step !== 'done' && (
                <button onClick={() => setStep(step === 'checkout' ? 'cart' : 'shop')} aria-label="Volver" className="grid h-9 w-9 place-items-center rounded-full bg-paper">
                  <Icon d="M19 12H5M11 6l-6 6 6 6" size={18} />
                </button>
              )}
              <b className="font-display text-lg">{step === 'cart' ? 'Tu carrito' : step === 'checkout' ? (service ? 'Reservar' : 'Finalizar compra') : '¡Listo!'}</b>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4" data-lenis-prevent>
              {step === 'cart' && (
                s.cart.length === 0 ? <p className="py-16 text-center text-sm text-muted">Tu carrito está vacío.</p> : (
                  <div className="flex flex-col gap-2">
                    {s.cart.map((c) => {
                      const p = s.products.find((x) => x.id === c.id)!
                      return (
                        <motion.div layout key={c.id} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                          <Thumb p={p} size={44} />
                          <span className="min-w-0 flex-1 text-sm"><b className="block truncate">{p.name}</b><span className="text-muted">{money(p.price)}</span></span>
                          <span className="flex items-center gap-1">
                            <button onClick={() => s.dispatch({ type: 'qty', id: c.id, d: -1 })} aria-label="Quitar uno" className="h-8 w-8 rounded-full bg-white font-bold">−</button>
                            <b className="w-6 text-center text-sm">{c.qty}</b>
                            <button onClick={() => s.dispatch({ type: 'qty', id: c.id, d: 1 })} aria-label="Agregar uno" className="h-8 w-8 rounded-full bg-white font-bold">+</button>
                          </span>
                        </motion.div>
                      )
                    })}
                  </div>
                )
              )}
              {step === 'checkout' && (
                <div className="flex flex-col gap-4 text-sm">
                  <label className="flex flex-col gap-1 font-semibold">Tu nombre<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl bg-paper px-3 py-2.5 text-base font-normal" /></label>
                  <label className="flex flex-col gap-1 font-semibold">Celular<input value={form.phone} inputMode="tel" onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl bg-paper px-3 py-2.5 text-base font-normal" /></label>
                  <fieldset><legend className="mb-1.5 font-semibold">{service ? 'Dónde' : 'Entrega'}</legend>
                    <Seg options={service ? ['Recojo'] : ['Delivery', 'Recojo']} value={delivery} color={s.color} onChange={(v) => setForm({ ...form, delivery: v as 'Recojo' | 'Delivery' })} labels={{ Delivery: 'Delivery +S/ 5', Recojo: service ? 'En el local' : 'Recojo en tienda' }} />
                  </fieldset>
                  <fieldset><legend className="mb-1.5 font-semibold">Pago</legend>
                    <Seg options={PAYS} value={form.pay} color={s.color} onChange={(v) => setForm({ ...form, pay: v })} />
                  </fieldset>
                  <p className="rounded-xl bg-paper p-3 text-xs text-muted">Demostración: no se cobra nada. En la app real el pago va por la pasarela o el QR de Yape del negocio.</p>
                </div>
              )}
              {step === 'done' && (
                <div className="flex flex-col items-center gap-4 py-6 text-center">
                  <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                    className="grid h-20 w-20 place-items-center rounded-full text-white" style={{ background: s.color }}><Icon d="M5 12l5 5L20 7" size={40} /></motion.span>
                  <b className="font-display text-2xl">Pedido #{doneId}</b>
                  <p className="text-sm text-muted">{s.storeName} ya lo recibió en su panel. Te avisaremos por WhatsApp.</p>
                  <ol className="flex w-full justify-between text-[10px] font-bold text-muted" aria-label="Seguimiento del pedido">
                    {['Recibido', 'Preparando', service ? 'Tu turno' : 'En camino', 'Entregado'].map((t, i) => {
                      const reached = i <= STATUSES.indexOf(s.orders.find((o) => o.id === doneId)?.status ?? 'Nuevo')
                      return (
                        <li key={t} className="flex flex-1 flex-col items-center gap-1" aria-current={reached ? 'step' : undefined}>
                          <motion.span className="h-2 w-full rounded-full" animate={{ backgroundColor: reached ? s.color : '#ececf4' }} transition={{ duration: 0.5 }} />
                          <span className={reached ? 'text-ink' : ''}>{t}</span>
                        </li>
                      )
                    })}
                  </ol>
                  <p className="text-xs text-muted">Avanza el pedido desde el panel del dueño y mira cómo cambia aquí.</p>
                </div>
              )}
            </div>
            <div className="border-t border-line p-4">
              {step === 'cart' && s.cart.length > 0 && <Total label="Subtotal" v={s.cartTotal} />}
              {step === 'checkout' && <Total label={`Total${fee ? ' con delivery' : ''}`} v={s.cartTotal + fee} />}
              <button
                onClick={() => (step === 'cart' ? (s.cart.length ? setStep('checkout') : setStep('shop')) : step === 'checkout' ? pay() : setStep('shop'))}
                className="mt-3 w-full rounded-2xl py-3.5 text-sm font-extrabold text-white" style={{ background: s.color }}>
                {step === 'cart' ? (s.cart.length ? 'Continuar' : 'Ver productos') : step === 'checkout' ? (service ? 'Confirmar reserva' : `Pagar ${money(s.cartTotal + fee)}`) : 'Seguir comprando'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Card({ p }: { p: Product }) {
  const s = useCommerce()
  const inCart = s.cart.find((c) => c.id === p.id)?.qty ?? 0
  const out = p.stock !== null && p.stock - inCart <= 0
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className="flex flex-col gap-2 rounded-2xl bg-paper p-2.5">
      <Thumb p={p} />
      <b className="line-clamp-2 min-h-[2.5em] text-[13px] leading-tight">{p.name}</b>
      {p.wholesale && <span className="text-[10px] font-bold" style={{ color: s.color }}>{p.wholesale}</span>}
      <div className="mt-auto flex items-center justify-between">
        <motion.b key={p.price} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-sm">{money(p.price)}</motion.b>
        <motion.button whileTap={{ scale: 0.85 }} disabled={out} onClick={() => s.dispatch({ type: 'add', id: p.id })} aria-label={`${s.rubroInfo.cta} ${p.name}`}
          className="grid h-8 min-w-8 place-items-center rounded-full px-2 text-xs font-extrabold text-white disabled:opacity-40" style={{ background: s.color }}>
          {out ? 'Agotado' : inCart ? inCart : '+'}
        </motion.button>
      </div>
      {p.stock !== null && p.stock <= 4 && !out && <span className="text-[10px] font-bold text-[#b45309]">¡Quedan {p.stock - inCart}!</span>}
    </motion.div>
  )
}

/** Imagen del producto generada (sin fotos externas): forma + inicial en el color de la tienda. */
function Thumb({ p, size }: { p: Product; size?: number }) {
  const s = useCommerce()
  const shape = p.id.charCodeAt(1) % 3
  return (
    <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-xl" style={{ background: `${s.color}1f`, width: size, height: size ?? 92 }} aria-hidden>
      <span className="absolute" style={{
        width: '58%', height: '58%', background: `${s.color}55`,
        borderRadius: shape === 0 ? '50%' : shape === 1 ? '28%' : '50% 50% 12% 12%', transform: `rotate(${shape * 12}deg)`,
      }} />
      <b className="relative font-display text-lg" style={{ color: s.color }}>{p.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}</b>
    </span>
  )
}

function Seg({ options, value, onChange, color, labels = {} }: { options: string[]; value: string; onChange: (v: string) => void; color: string; labels?: Record<string, string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
          className="rounded-xl px-3 py-2 text-xs font-bold ring-1 transition-colors" style={value === o ? { background: color, color: '#fff', boxShadow: 'none' } : { background: '#fff', color: '#14142b', boxShadow: 'inset 0 0 0 1px #ececf4' }}>
          {labels[o] ?? o}
        </button>
      ))}
    </div>
  )
}

function Total({ label, v }: { label: string; v: number }) {
  return <div className="flex justify-between text-sm"><span className="text-muted">{label}</span><b className="font-display text-lg">{money(v)}</b></div>
}
