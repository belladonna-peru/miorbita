import { useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { money, STATUSES, THEMES, useCommerce, type OrderStatus } from '../../lib/commerce-store'
import { Icon } from '../ui'
import { OrbiMini } from '../OrbiMini'

type View = 'resumen' | 'pedidos' | 'productos' | 'clientes' | 'web'
const NAV: { id: View; label: string; d: string }[] = [
  { id: 'resumen', label: 'Resumen', d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { id: 'pedidos', label: 'Pedidos', d: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2' },
  { id: 'productos', label: 'Productos', d: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10' },
  { id: 'clientes', label: 'Clientes', d: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6' },
  { id: 'web', label: 'Mi web', d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18' },
]
const STATUS_TONE: Record<OrderStatus, string> = { Nuevo: '#f59e0b', Preparando: '#6366f1', 'En camino': '#0ea5e9', Entregado: '#16a34a' }

/** Panel del dueño: todo el negocio en un solo lugar. */
export function OwnerPanel() {
  const s = useCommerce()
  const [view, setView] = useState<View>('resumen')
  const newCount = s.orders.filter((o) => o.status === 'Nuevo').length

  useEffect(() => {
    if (!s.lastNew) return
    const t = setTimeout(() => s.dispatch({ type: 'seen' }), 4200)
    return () => clearTimeout(t)
  }, [s.lastNew, s])

  return (
    <div className="flex h-full min-h-0 bg-paper text-ink">
      <aside className="flex w-[64px] shrink-0 flex-col items-center gap-1 bg-space py-4 text-white sm:w-[176px] sm:items-stretch sm:px-3">
        <div className="mb-4 flex items-center gap-2 px-1">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display font-bold" style={{ background: s.color }}>{s.storeName[0]}</span>
          <span className="hidden min-w-0 sm:block"><b className="block truncate text-sm">{s.storeName}</b><span className="text-[11px] text-white/50">Panel del dueño</span></span>
        </div>
        {NAV.map((n) => (
          <button key={n.id} onClick={() => setView(n.id)} aria-current={view === n.id ? 'page' : undefined}
            className="relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-white/70 transition-colors hover:text-white">
            {view === n.id && <motion.span layoutId="owner-nav" className="absolute inset-0 rounded-xl bg-white/12" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative"><Icon d={n.d} size={19} /></span>
            <span className="relative hidden sm:inline">{n.label}</span>
            {n.id === 'pedidos' && newCount > 0 && (
              <motion.span key={newCount} initial={{ scale: 0 }} animate={{ scale: 1 }} className="relative ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-black text-space max-sm:absolute max-sm:-right-1 max-sm:-top-1">{newCount}</motion.span>
            )}
          </button>
        ))}
      </aside>

      <div className="relative min-w-0 flex-1 overflow-y-auto p-4 sm:p-6" data-lenis-prevent>
        <AnimatePresence>
          {s.lastNew && (
            <motion.button key={s.lastNew} onClick={() => { setView('pedidos'); s.dispatch({ type: 'seen' }) }}
              initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }}
              className="sticky top-0 z-10 mb-3 flex w-full items-center gap-3 rounded-2xl bg-space p-3 text-left text-sm text-white shadow-xl" role="status">
              <span className="relative h-2.5 w-2.5"><span className="ping absolute inset-0 rounded-full bg-gold" /><span className="absolute inset-0 rounded-full bg-gold" /></span>
              <span className="flex-1"><b>Nuevo pedido #{s.lastNew}</b> desde tu web. Toca para verlo.</span>
            </motion.button>
          )}
        </AnimatePresence>
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'resumen' && <Resumen go={setView} />}
            {view === 'pedidos' && <Pedidos />}
            {view === 'productos' && <Productos />}
            {view === 'clientes' && <Clientes />}
            {view === 'web' && <MiWeb />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function H({ t, s }: { t: string; s?: string }) {
  return <div className="mb-4"><h3 className="font-display text-2xl font-bold tracking-tight">{t}</h3>{s && <p className="text-sm text-muted">{s}</p>}</div>
}

function Resumen({ go }: { go: (v: View) => void }) {
  const s = useCommerce()
  const low = s.products.filter((p) => p.stock !== null && p.stock <= 4)
  const web = s.orders.filter((o) => o.id > 130)
  const kpis: [string, string, string][] = [
    ['Ventas de hoy', money(s.salesToday), web.length ? `+${money(web.reduce((t, o) => t + o.total, 0))} desde tu web` : 'Incluye tienda y web'],
    ['Pedidos nuevos', String(s.orders.filter((o) => o.status === 'Nuevo').length), 'Por atender'],
    ['Ticket promedio', money(s.salesToday / (46 + web.length)), `${46 + web.length} ventas hoy`],
    ['Stock bajo', String(low.length), low.length ? low.map((p) => p.name).slice(0, 2).join(', ') : 'Todo en orden'],
  ]
  return (
    <>
      <H t={`Hola, ${s.storeName}`} s="Así va tu negocio hoy" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map(([k, v, n], i) => (
          <motion.div key={k} layout className="rounded-2xl bg-white p-4 ring-1 ring-line">
            <p className="text-xs text-muted">{k}</p>
            <motion.p key={v} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="whitespace-nowrap font-display text-lg font-bold sm:text-2xl" style={i === 0 ? { color: s.color } : undefined}>{v}</motion.p>
            <p className="truncate text-[11px] text-muted">{n}</p>
          </motion.div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="mb-3 text-sm font-bold">Ventas por hora</p>
          <div className="flex h-32 items-end gap-1.5" aria-hidden>
            {[12, 18, 30, 52, 70, 64, 40, 34, 48, 72, 88, 60].map((v, i, arr) => (
              <motion.span key={i} className="flex-1 rounded-md" initial={{ height: 0 }} animate={{ height: `${i === arr.length - 1 ? Math.min(100, v + web.length * 12) : v}%` }}
                transition={{ type: 'spring', stiffness: 140, damping: 18, delay: i * 0.03 }} style={{ background: i === arr.length - 1 ? s.color : `${s.color}44` }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted"><span>8 a. m.</span><span>Ahora</span></div>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <div className="mb-2 flex items-center justify-between"><p className="text-sm font-bold">Últimos pedidos</p><button onClick={() => go('pedidos')} className="text-xs font-bold" style={{ color: s.color }}>Ver todos</button></div>
          <LayoutGroup>
            {s.orders.slice(0, 3).map((o) => (
              <motion.div layout key={o.id} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0">
                <span><b>#{o.id}</b> {o.customer.split(' ')[0]}</span>
                <span className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: STATUS_TONE[o.status] }}>{o.status}</span>
              </motion.div>
            ))}
          </LayoutGroup>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-space p-3 text-sm text-white">
        <OrbiMini size={44} mood={low.length ? 'preocupado' : 'feliz'} />
        <span>{low.length ? `Orbi: ${low[0].name} está por acabarse. ¿Lo repongo en la lista de compras?` : 'Orbi: tu hora pico es al mediodía. Ten todo listo.'}</span>
      </div>
    </>
  )
}

function Pedidos() {
  const s = useCommerce()
  return (
    <>
      <H t="Pedidos" s="Los de tu web y WhatsApp llegan aquí. Avanza cada uno con un toque." />
      <LayoutGroup>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
          {STATUSES.map((st) => (
            <div key={st} className="rounded-2xl bg-white/60 p-2 ring-1 ring-line">
              <p className="flex items-center gap-2 px-1 pb-2 text-xs font-extrabold uppercase tracking-wider"><span className="h-2 w-2 rounded-full" style={{ background: STATUS_TONE[st] }} />{st}<span className="text-muted">{s.orders.filter((o) => o.status === st).length}</span></p>
              <div className="flex min-h-16 flex-col gap-2">
                {s.orders.filter((o) => o.status === st).map((o) => (
                  <motion.div layout layoutId={`order-${o.id}`} key={o.id} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className={`rounded-xl bg-white p-3 text-xs shadow-sm ring-1 ${o.fresh ? 'ring-2 ring-gold' : 'ring-line'}`}>
                    <div className="flex justify-between"><b className="text-sm">#{o.id} · {o.customer}</b><span className="text-muted">{o.at}</span></div>
                    <p className="mt-1 text-muted">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}</p>
                    <p className="mt-1 flex justify-between"><span>{o.delivery} · {o.pay}</span><b>{money(o.total)}</b></p>
                    {st !== 'Entregado' && (
                      <button onClick={() => s.dispatch({ type: 'advance', id: o.id })} className="mt-2 w-full rounded-lg py-1.5 text-xs font-bold text-white" style={{ background: s.color }}>
                        {st === 'Nuevo' ? 'Aceptar y preparar' : st === 'Preparando' ? (o.delivery === 'Delivery' ? 'Enviar' : 'Listo para recoger') : 'Marcar entregado'}
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>
    </>
  )
}

function Productos() {
  const s = useCommerce()
  return (
    <>
      <H t="Productos" s="Cambia precio, stock o si se muestra en tu web. El catálogo se actualiza al instante." />
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="p-3">Producto</th><th className="p-3">Precio</th><th className="p-3">Stock</th><th className="p-3">En la web</th></tr></thead>
          <tbody>
            {s.products.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="p-3"><b>{p.name}</b><span className="block text-xs text-muted">{p.cat}{p.wholesale ? ` · ${p.wholesale}` : ''}</span></td>
                <td className="p-3">
                  <label className="sr-only" htmlFor={`pr-${p.id}`}>Precio de {p.name}</label>
                  <input id={`pr-${p.id}`} type="number" step="0.1" min="0" value={p.price} onChange={(e) => s.dispatch({ type: 'price', id: p.id, price: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-20 rounded-lg bg-paper px-2 py-1.5 text-right font-semibold" />
                </td>
                <td className="p-3">
                  {p.stock === null ? <span className="text-xs text-muted">Servicio / a pedido</span> : (
                    <span className="flex items-center gap-1.5">
                      <button onClick={() => s.dispatch({ type: 'stock', id: p.id, d: -1 })} aria-label={`Quitar stock de ${p.name}`} className="h-7 w-7 rounded-lg bg-paper font-bold">−</button>
                      <motion.b key={p.stock} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className={`w-7 text-center ${p.stock <= 4 ? 'text-[#b91c1c]' : ''}`}>{p.stock}</motion.b>
                      <button onClick={() => s.dispatch({ type: 'stock', id: p.id, d: 1 })} aria-label={`Agregar stock de ${p.name}`} className="h-7 w-7 rounded-lg bg-paper font-bold">+</button>
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <button role="switch" aria-checked={p.visible} aria-label={`Mostrar ${p.name} en la web`} onClick={() => s.dispatch({ type: 'visible', id: p.id })}
                    className="relative h-6 w-11 rounded-full transition-colors" style={{ background: p.visible ? s.color : '#c9c9d9' }}>
                    <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white ${p.visible ? 'right-[3px]' : 'left-[3px]'}`} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Clientes() {
  const s = useCommerce()
  const fromOrders = s.orders.map((o) => ({ n: o.customer, t: o.phone, c: `Pedido #${o.id}`, a: money(o.total) }))
  const seeded = [{ n: 'Don Pepe', t: '945 112 233', c: 'Fiado desde el 10 nov', a: 'Debe S/ 45.00' }, { n: 'Sra. Elena', t: '933 221 100', c: 'Mayorista · al día', a: '14 compras' }]
  return (
    <>
      <H t="Clientes" s="Quién te compra, cuánto y quién te debe." />
      <div className="flex flex-col gap-2">
        {[...fromOrders, ...seeded].map((c, i) => (
          <motion.div key={c.n + i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.04 } }} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
            <span className="grid h-10 w-10 place-items-center rounded-xl font-bold text-white" style={{ background: s.color }}>{c.n[0]}</span>
            <span className="min-w-0 flex-1 text-sm"><b>{c.n}</b><span className="block text-xs text-muted">{c.t} · {c.c}</span></span>
            <b className={`text-sm ${c.a.startsWith('Debe') ? 'text-[#b45309]' : ''}`}>{c.a}</b>
          </motion.div>
        ))}
      </div>
    </>
  )
}

function MiWeb() {
  const s = useCommerce()
  return (
    <>
      <H t="Mi web" s="Cambia el nombre, el mensaje y el color. Mira el celular: se actualiza en vivo." />
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
        <label className="flex flex-col gap-1 text-sm font-semibold">Nombre de tu tienda
          <input value={s.storeName} maxLength={28} onChange={(e) => s.dispatch({ type: 'brand', storeName: e.target.value || ' ' })} className="rounded-xl bg-paper px-3 py-2.5 text-base font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">Mensaje de portada
          <input value={s.banner} maxLength={48} onChange={(e) => s.dispatch({ type: 'brand', banner: e.target.value })} className="rounded-xl bg-paper px-3 py-2.5 text-base font-normal" />
        </label>
        <fieldset><legend className="mb-2 text-sm font-semibold">Color de tu marca</legend>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((c) => (
              <button key={c} onClick={() => s.dispatch({ type: 'brand', color: c })} aria-label={`Color ${c}`} aria-pressed={s.color === c}
                className="h-10 w-10 rounded-full ring-offset-2 transition-transform hover:scale-110" style={{ background: c, boxShadow: s.color === c ? `0 0 0 3px #fff, 0 0 0 5px ${c}` : undefined }} />
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-paper p-3 text-sm">
          <span className="grid h-16 w-16 place-items-center rounded-lg bg-white" aria-hidden>
            <svg viewBox="0 0 21 21" width="52" height="52">{Array.from({ length: 49 }).map((_, i) => ((i * 7 + (i >> 2)) % 3 === 0 ? <rect key={i} x={(i % 7) * 3} y={Math.floor(i / 7) * 3} width="3" height="3" fill="#14142b" /> : null))}</svg>
          </span>
          <span><b>{s.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'tutienda'}.miorbita.com</b><br /><span className="text-muted">Tu dirección gratis. Compártela o imprime el QR para tu local.</span><br /><span className="text-xs font-semibold" style={{ color: s.color }}>¿Tienes dominio propio? Conéctalo desde el plan Negocio.</span></span>
        </div>
      </div>
    </>
  )
}
