import { useState } from 'react'
import { motion } from 'motion/react'
import { CommerceProvider, RUBROS, useCommerce } from '../lib/commerce-store'
import { OwnerPanel } from '../components/commerce/OwnerPanel'
import { Storefront } from '../components/commerce/Storefront'
import { OrbiMini } from '../components/OrbiMini'
import { Icon } from '../components/ui'
import { go } from '../lib/router'

/** Demo completa de Orbi Comercio: el panel del dueño y el catálogo del cliente, conectados en vivo. */
export function CommerceDemo() {
  return <CommerceProvider><Demo /></CommerceProvider>
}

function Demo() {
  const s = useCommerce()
  const [side, setSide] = useState<'cliente' | 'dueno'>('cliente')
  return (
    <section className="mx-auto w-[min(1320px,calc(100%-24px))] pb-20 pt-28" data-orbi-mood="celebra" data-orbi-say="Compra en el celular y mira el panel." data-orbi-color="#ec4899">
      <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <button onClick={() => go('comercio')} className="flex items-center gap-2 self-start text-sm font-bold text-muted hover:text-ink"><Icon d="M19 12H5M11 6l-6 6 6 6" size={16} /> Orbi Comercio</button>
          <h1 className="font-display text-[clamp(36px,5vw,68px)] font-bold leading-[.95] tracking-[-.045em]">Tu panel y tu tienda,<br /><span style={{ color: s.color }} className="transition-colors duration-500">conectados en vivo.</span></h1>
          <p className="max-w-xl text-muted">Compra en el celular como cliente y mira cómo el pedido le llega al dueño. Cambia precios o stock en el panel y el catálogo se actualiza al instante.</p>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-[.12em] text-muted">Prueba con otro rubro</span>
          <div role="radiogroup" aria-label="Rubro" className="flex flex-wrap gap-1.5">
            {RUBROS.map((r) => (
              <button key={r.id} role="radio" aria-checked={s.rubro === r.id} onClick={() => s.dispatch({ type: 'rubro', id: r.id })}
                className="relative rounded-full px-3.5 py-2 text-sm font-bold ring-1 ring-line">
                {s.rubro === r.id && <motion.span layoutId="demo-rubro" className="absolute inset-0 rounded-full" style={{ background: r.color }} transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                <span className={`relative ${s.rubro === r.id ? 'text-white' : ''}`}>{r.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Celular: alternar entre las dos caras */}
      <div role="tablist" aria-label="Ver como" className="mb-4 flex rounded-full bg-white p-1 ring-1 ring-line lg:hidden">
        {([['cliente', 'Soy cliente'], ['dueno', 'Soy el dueño']] as const).map(([k, t]) => (
          <button key={k} role="tab" aria-selected={side === k} onClick={() => setSide(k)} className="relative flex-1 rounded-full py-2.5 text-sm font-bold">
            {side === k && <motion.span layoutId="demo-side" className="absolute inset-0 rounded-full bg-space" />}
            <span className={`relative ${side === k ? 'text-white' : ''}`}>{t}</span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className={side === 'dueno' ? 'block' : 'hidden lg:block'}>
          <Label n="1" t="Panel del dueño" s="Todo tu negocio: ventas, pedidos, productos, clientes y tu web." />
          <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_40px_100px_rgba(20,20,43,.18)] ring-1 ring-line">
            <div className="flex items-center gap-2 border-b border-line bg-paper px-4 py-2.5">
              <span className="flex gap-1.5" aria-hidden><i className="h-3 w-3 rounded-full bg-[#ff5f57]" /><i className="h-3 w-3 rounded-full bg-[#febc2e]" /><i className="h-3 w-3 rounded-full bg-[#28c840]" /></span>
              <span className="mx-auto rounded-lg bg-white px-4 py-1 text-xs text-muted">panel.miorbita.com</span>
            </div>
            <div className="h-[640px]"><OwnerPanel /></div>
          </div>
        </div>
        <div className={side === 'cliente' ? 'block' : 'hidden lg:block'}>
          <Label n="2" t="Catálogo web" s="Lo que ven tus clientes. Pueden comprar o reservar." />
          <div className="mx-auto h-[720px] w-full max-w-[360px] rounded-[48px] border-[11px] border-ink bg-ink shadow-[0_40px_100px_rgba(20,20,43,.3)]">
            <div className="relative h-full overflow-hidden rounded-[37px]">
              <span aria-hidden className="absolute left-1/2 top-2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-ink" />
              <div className="h-full pt-7 bg-white"><Storefront /></div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4 rounded-[28px] bg-space p-5 text-white sm:p-6">
        <OrbiMini size={72} mood={s.lastNew ? 'celebra' : 'guino'} />
        <p className="min-w-[220px] flex-1 text-lg font-semibold">{s.lastNew ? `¡Pedido #${s.lastNew} recibido! Revisa la pestaña Pedidos del panel.` : 'Prueba: agrega productos en el celular y paga. El pedido aparece en el panel del dueño.'}</p>
        <button onClick={() => go('planes')} className="rounded-2xl bg-gold px-5 py-3 font-extrabold text-space">Ver planes de Comercio</button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Demostración con datos de ejemplo. Nada se cobra ni se guarda.</p>
    </section>
  )
}

function Label({ n, t, s }: { n: string; t: string; s: string }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-space font-display text-sm font-bold text-white">{n}</span>
      <span><b className="font-display text-lg">{t}</b><span className="block text-xs text-muted">{s}</span></span>
    </div>
  )
}
