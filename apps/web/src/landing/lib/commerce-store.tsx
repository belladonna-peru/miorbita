import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'

export type RubroId = 'cos' | 'res' | 'bod' | 'bar' | 'pet'
export type OrderStatus = 'Nuevo' | 'Preparando' | 'En camino' | 'Entregado'
export const STATUSES: OrderStatus[] = ['Nuevo', 'Preparando', 'En camino', 'Entregado']

export interface Product { id: string; name: string; cat: string; price: number; stock: number | null; visible: boolean; wholesale?: string }
export interface CartLine { id: string; qty: number }
export interface Order {
  id: number; customer: string; phone: string; lines: { name: string; qty: number; price: number }[]
  total: number; delivery: 'Recojo' | 'Delivery'; pay: string; status: OrderStatus; at: string; fresh?: boolean
}

export interface Rubro { id: RubroId; label: string; store: string; color: string; tint: string; banner: string; cta: string; service?: boolean; products: Product[] }

const P = (id: string, name: string, cat: string, price: number, stock: number | null, wholesale?: string): Product => ({ id, name, cat, price, stock, visible: true, wholesale })

export const RUBROS: Rubro[] = [
  { id: 'cos', label: 'Cosméticos', store: 'Bella Rosa', color: '#be185d', tint: '#fce7f3', banner: 'Precios por mayor y menor', cta: 'Agregar', products: [
    P('c1', 'Base líquida tono 03', 'Rostro', 39.9, 12, 'x6: S/ 32.90 c/u'), P('c2', 'Labial mate rojo', 'Labios', 19.9, 20, 'x12: S/ 15.90 c/u'),
    P('c3', 'Sérum vitamina C', 'Cuidado', 54.9, 8), P('c4', 'Máscara de pestañas', 'Ojos', 29.9, 15),
    P('c5', 'Delineador líquido', 'Ojos', 18.9, 3), P('c6', 'Bloqueador SPF 50', 'Cuidado', 49.9, 10) ] },
  { id: 'res', label: 'Restaurante', store: 'Sabor Limeño', color: '#c2410c', tint: '#ffedd5', banner: 'Pide desde tu mesa o tu casa', cta: 'Agregar', products: [
    P('r1', 'Lomo saltado', 'Fondos', 32, null), P('r2', 'Ají de gallina', 'Fondos', 26, null), P('r3', 'Ceviche clásico', 'Entradas', 35, null),
    P('r4', 'Papa a la huancaína', 'Entradas', 15, null), P('r5', 'Chicha morada 1 L', 'Bebidas', 12, null), P('r6', 'Arroz con leche', 'Postres', 8, null) ] },
  { id: 'bod', label: 'Bodega', store: 'Bodega Don Lucho', color: '#15803d', tint: '#dcfce7', banner: 'Haz tu pedido, te lo llevamos', cta: 'Agregar', products: [
    P('b1', 'Arroz 5 kg', 'Abarrotes', 21.5, 4), P('b2', 'Aceite vegetal 1 L', 'Abarrotes', 9.8, 30), P('b3', 'Leche evaporada x6', 'Lácteos', 23.4, 14),
    P('b4', 'Azúcar rubia 1 kg', 'Abarrotes', 4.2, 25), P('b5', 'Pan francés x10', 'Panadería', 3, 40), P('b6', 'Gaseosa 3 L', 'Bebidas', 11.5, 2) ] },
  { id: 'bar', label: 'Barbería', store: 'Barbería El Filo', color: '#1f2937', tint: '#fef3c7', banner: 'Reserva tu cita en 30 segundos', cta: 'Reservar', service: true, products: [
    P('s1', 'Corte clásico · 30 min', 'Servicios', 25, null), P('s2', 'Corte y barba · 50 min', 'Servicios', 40, null), P('s3', 'Perfilado de barba · 20 min', 'Servicios', 18, null),
    P('s4', 'Cera para cabello', 'Productos', 22, 10), P('s5', 'Aceite para barba', 'Productos', 35, 6), P('s6', 'Shampoo anticaspa', 'Productos', 28, 9) ] },
  { id: 'pet', label: 'Pet shop', store: 'Huellitas', color: '#0f766e', tint: '#ccfbf1', banner: 'Todo para tu engreído', cta: 'Agregar', products: [
    P('p1', 'Baño y corte (mediano)', 'Servicios', 45, null), P('p2', 'Alimento adulto 15 kg', 'Alimento', 189, 6), P('p3', 'Snacks dentales', 'Alimento', 18, 22),
    P('p4', 'Pipeta antipulgas', 'Salud', 38, 12), P('p5', 'Juguete mordedor', 'Accesorios', 15, 3), P('p6', 'Collar ajustable', 'Accesorios', 25, 8) ] },
]

export const THEMES = ['#be185d', '#c2410c', '#15803d', '#1f2937', '#0f766e', '#4f46e5']

interface State {
  rubro: RubroId
  products: Product[]
  storeName: string
  banner: string
  color: string
  cart: CartLine[]
  orders: Order[]
  nextId: number
  baseSales: number
  lastNew: number | null
}

type Action =
  | { type: 'rubro'; id: RubroId }
  | { type: 'add'; id: string } | { type: 'qty'; id: string; d: number } | { type: 'clearCart' }
  | { type: 'checkout'; customer: string; phone: string; delivery: 'Recojo' | 'Delivery'; pay: string }
  | { type: 'advance'; id: number } | { type: 'stock'; id: string; d: number } | { type: 'visible'; id: string } | { type: 'price'; id: string; price: number }
  | { type: 'brand'; storeName?: string; banner?: string; color?: string } | { type: 'seen' }

const now = () => new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })

function initial(id: RubroId): State {
  const r = RUBROS.find((x) => x.id === id)!
  const pr = r.products
  return {
    rubro: id, products: pr.map((p) => ({ ...p })), storeName: r.store, banner: r.banner, color: r.color, cart: [], nextId: 131, baseSales: 1284, lastNew: null,
    orders: [
      { id: 130, customer: 'Carmen Ríos', phone: '987 654 321', lines: [{ name: pr[1].name, qty: 2, price: pr[1].price }], total: pr[1].price * 2 + 5, delivery: 'Delivery', pay: 'Yape', status: 'En camino', at: '10:42' },
      { id: 129, customer: 'Diego Paredes', phone: '912 345 678', lines: [{ name: pr[0].name, qty: 1, price: pr[0].price }], total: pr[0].price, delivery: 'Recojo', pay: 'Efectivo', status: 'Entregado', at: '09:15' },
    ],
  }
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'rubro': return initial(a.id)
    case 'add': {
      const p = s.products.find((x) => x.id === a.id)!
      const inCart = s.cart.find((c) => c.id === a.id)?.qty ?? 0
      if (p.stock !== null && inCart >= p.stock) return s
      return { ...s, cart: inCart ? s.cart.map((c) => (c.id === a.id ? { ...c, qty: c.qty + 1 } : c)) : [...s.cart, { id: a.id, qty: 1 }] }
    }
    case 'qty': {
      const p = s.products.find((x) => x.id === a.id)!
      return { ...s, cart: s.cart.map((c) => (c.id === a.id ? { ...c, qty: Math.min(p.stock ?? 99, c.qty + a.d) } : c)).filter((c) => c.qty > 0) }
    }
    case 'clearCart': return { ...s, cart: [] }
    case 'checkout': {
      const lines = s.cart.map((c) => { const p = s.products.find((x) => x.id === c.id)!; return { name: p.name, qty: c.qty, price: p.price } })
      const sub = lines.reduce((t, l) => t + l.qty * l.price, 0)
      const order: Order = { id: s.nextId, customer: a.customer, phone: a.phone, lines, total: sub + (a.delivery === 'Delivery' ? 5 : 0), delivery: a.delivery, pay: a.pay, status: 'Nuevo', at: now(), fresh: true }
      const products = s.products.map((p) => { const c = s.cart.find((x) => x.id === p.id); return c && p.stock !== null ? { ...p, stock: p.stock - c.qty } : p })
      return { ...s, products, cart: [], orders: [order, ...s.orders.map((o) => ({ ...o, fresh: false }))], nextId: s.nextId + 1, lastNew: order.id }
    }
    case 'advance': return { ...s, orders: s.orders.map((o) => (o.id === a.id ? { ...o, fresh: false, status: STATUSES[Math.min(3, STATUSES.indexOf(o.status) + 1)] } : o)) }
    case 'stock': return { ...s, products: s.products.map((p) => (p.id === a.id && p.stock !== null ? { ...p, stock: Math.max(0, p.stock + a.d) } : p)) }
    case 'visible': return { ...s, products: s.products.map((p) => (p.id === a.id ? { ...p, visible: !p.visible } : p)) }
    case 'price': return { ...s, products: s.products.map((p) => (p.id === a.id ? { ...p, price: a.price } : p)) }
    case 'brand': return { ...s, storeName: a.storeName ?? s.storeName, banner: a.banner ?? s.banner, color: a.color ?? s.color }
    case 'seen': return { ...s, lastNew: null }
  }
}

type Ctx = State & { dispatch: React.Dispatch<Action>; rubroInfo: Rubro; cartCount: number; cartTotal: number; salesToday: number }
const StoreCtx = createContext<Ctx | null>(null)

/** Estado compartido entre el panel del dueño y el catálogo web: lo que pasa en uno se ve en el otro. */
export function CommerceProvider({ children }: { children: ReactNode }) {
  const [s, dispatch] = useReducer(reducer, 'cos', initial)
  const value = useMemo(() => {
    const rubroInfo = RUBROS.find((r) => r.id === s.rubro)!
    const cartCount = s.cart.reduce((t, c) => t + c.qty, 0)
    const cartTotal = s.cart.reduce((t, c) => t + c.qty * s.products.find((p) => p.id === c.id)!.price, 0)
    const salesToday = s.baseSales + s.orders.filter((o) => o.id > 130).reduce((t, o) => t + o.total, 0)
    return { ...s, dispatch, rubroInfo, cartCount, cartTotal, salesToday }
  }, [s])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useCommerce() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('useCommerce fuera de CommerceProvider')
  return c
}

export const money = (v: number) => 'S/ ' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
