import type { AppId } from './content'

export type CatId = 'dinero' | 'hogar' | 'negocio' | 'familia' | 'salud' | 'comunidad' | 'personal'

export const CATEGORIES: { id: CatId | 'todas'; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'dinero', label: 'Dinero' },
  { id: 'hogar', label: 'Hogar' },
  { id: 'negocio', label: 'Negocio' },
  { id: 'familia', label: 'Familia' },
  { id: 'salud', label: 'Salud' },
  { id: 'comunidad', label: 'Comunidad' },
  { id: 'personal', label: 'Personal' },
]

export interface CatalogApp {
  id: string
  name: string
  cat: CatId
  color: string
  ink: string
  tint: string
  line: string
  desc: string
  status: 'live' | 'soon'
  appId?: AppId
  icon: string
  votes: number
  /** Lo que Orbi mostraría en tu inicio si la tienes activa */
  today?: string
  badge?: number
}

/** El ecosistema: las apps disponibles hoy y las que vienen. Cada una resuelve un problema concreto. */
export const CATALOG: CatalogApp[] = [
  { id: 'fin', appId: 'fin', name: 'Finanzas', cat: 'dinero', color: '#10b981', ink: '#047857', tint: '#e8fbf2', status: 'live', votes: 0,
    line: 'Tu plata, sin misterio', desc: 'Entradas, gastos, tarjetas, préstamos y metas. Anotas por voz y Orbi te avisa antes de cada pago.',
    icon: 'M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M16 14h2', today: 'Gastaste S/ 48 hoy', badge: 1 },
  { id: 'ren', appId: 'ren', name: 'Rentas', cat: 'hogar', color: '#f97316', ink: '#9a3412', tint: '#fff3e8', status: 'live', votes: 0,
    line: 'Alquila tranquilo', desc: 'Inquilinos, cobros, agua, luz y contratos. Orbi cobra con amabilidad por WhatsApp. Con modo Hospedaje.',
    icon: 'M4 21V5l8-2v18M12 21V9l8 3v9M8 8v.01M8 12v.01M8 16v.01', today: 'Jorge paga mañana', badge: 2 },
  { id: 'com', appId: 'com', name: 'Comercio', cat: 'negocio', color: '#ec4899', ink: '#9d174d', tint: '#fdeff7', status: 'live', votes: 0,
    line: 'Tu negocio, visible', desc: 'Panel del dueño y catálogo web donde tus clientes compran. Para cosméticos, restaurante, bodega, barbería y pet shop.',
    icon: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2', today: '3 pedidos nuevos', badge: 3 },
  { id: 'fam', appId: 'fam', name: 'Familia', cat: 'familia', color: '#0ea5e9', ink: '#075985', tint: '#eaf6fd', status: 'live', votes: 0,
    line: 'Cuida sin vigilar', desc: 'Ubicación en vivo con permiso, zonas seguras, aviso de llegada y botón SOS gratis para siempre.',
    icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6', today: 'Sofía llegó al colegio' },

  { id: 'citas', name: 'Citas', cat: 'negocio', color: '#8b5cf6', ink: '#5b21b6', tint: '#f3efff', status: 'soon', votes: 412,
    line: 'Tu agenda llena, sin llamadas', desc: 'Reservas para barberías, consultorios, talleres y spas. Recordatorio automático para que nadie falte.',
    icon: 'M4 6h16v15H4zM4 10h16M9 3v5M15 3v5M8 14h3' },
  { id: 'junta', name: 'Junta', cat: 'comunidad', color: '#eab308', ink: '#854d0e', tint: '#fefce8', status: 'soon', votes: 538,
    line: 'Juntas y panderos sin cuaderno', desc: 'Quién pagó, a quién le toca cobrar y cuándo. Avisos a todos por WhatsApp.',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9 10h4.5a1.5 1.5 0 0 1 0 3H10a1.5 1.5 0 0 0 0 3h5' },
  { id: 'equipo', name: 'Equipo', cat: 'negocio', color: '#14b8a6', ink: '#0f766e', tint: '#ecfdf9', status: 'soon', votes: 287,
    line: 'Asistencia y pagos de tu personal', desc: 'Marcación con el celular, horas, adelantos y pagos de tus trabajadores.',
    icon: 'M8 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 17a6 6 0 0 1 12 0M16 11l2 2 4-4' },
  { id: 'alerta', name: 'Alerta', cat: 'familia', color: '#ef4444', ink: '#b91c1c', tint: '#fef2f2', status: 'soon', votes: 466,
    line: 'Listo para un sismo', desc: 'Plan familiar de emergencia, punto de encuentro y mensaje “Estoy bien” aunque falle la señal.',
    icon: 'M12 9v4M12 17v.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' },
  { id: 'salud', name: 'Salud', cat: 'salud', color: '#22c55e', ink: '#15803d', tint: '#effcf3', status: 'soon', votes: 359,
    line: 'Tus medicinas a tiempo', desc: 'Recordatorio de pastillas y citas médicas, para ti o para tus padres, con aviso a la familia.',
    icon: 'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z' },
  { id: 'condominio', name: 'Condominio', cat: 'hogar', color: '#f59e0b', ink: '#b45309', tint: '#fff8eb', status: 'soon', votes: 241,
    line: 'Gastos comunes claros', desc: 'Cuotas del edificio, mantenimiento, reservas de áreas comunes y avisos a los vecinos.',
    icon: 'M3 21V8l9-5 9 5v13M9 21v-6h6v6M3 21h18' },
  { id: 'estudios', name: 'Estudios', cat: 'familia', color: '#3b82f6', ink: '#1d4ed8', tint: '#eff5ff', status: 'soon', votes: 198,
    line: 'El colegio bajo control', desc: 'Tareas, pensiones y avisos del colegio de tus hijos en un solo lugar.',
    icon: 'M2 8l10-5 10 5-10 5zM6 10v5c3 2 9 2 12 0v-5' },
  { id: 'tramites', name: 'Trámites', cat: 'personal', color: '#64748b', ink: '#334155', tint: '#f1f5f9', status: 'soon', votes: 305,
    line: 'Nada se te vence', desc: 'Vencimiento de tu DNI, licencia, SOAT y revisión técnica, con aviso a tiempo.',
    icon: 'M6 2h9l4 4v16H6zM14 2v5h5M9 13l2 2 4-4' },
]

export const LIVE = CATALOG.filter((a) => a.status === 'live')
export const SOON = CATALOG.filter((a) => a.status === 'soon')
