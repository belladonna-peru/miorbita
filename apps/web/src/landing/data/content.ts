export type AppId = 'fin' | 'ren' | 'com' | 'fam'
export type Mood = 'feliz' | 'celebra' | 'sorpresa' | 'guino' | 'preocupado' | 'dormido'

export interface AppInfo {
  id: AppId
  name: string
  short: string
  color: string
  ink: string
  tint: string
  problem: string
  solution: string
  result: string
  orbi: string
  mood: Mood
  inclusion: string[]
  before: string[]
  after: [string, string][]
}

export const APPS: AppInfo[] = [
  {
    id: 'fin', name: 'Orbi Finanzas', short: 'Finanzas', color: '#10b981', ink: '#047857', tint: '#e8fbf2',
    problem: 'No sé en qué se me va la plata',
    solution: 'Anotas en dos toques o por voz. Orbi suma, ordena y te avisa antes de cada pago.',
    result: 'Sabes tu saldo real, todos los días',
    orbi: 'Yo sumo. Tú decides.', mood: 'guino',
    inclusion: ['Registra por voz', 'Funciona sin internet', 'Efectivo, Yape o banco'],
    before: ['Mercado… ¿48 o 84?', 'Pasaje… no me acuerdo', 'Tarjeta: ¿cuándo pagaba?', 'Carlos me debe ¿200?'],
    after: [['Mercado', 'S/ 48.50'], ['Pasaje', 'S/ 3.50'], ['Tarjeta BCP', 'Paga el 15 dic'], ['Carlos te debe', 'S/ 450']],
  },
  {
    id: 'ren', name: 'Orbi Rentas', short: 'Rentas', color: '#f97316', ink: '#9a3412', tint: '#fff3e8',
    problem: 'Mis inquilinos se olvidan de pagar',
    solution: 'Orbi escribe por WhatsApp en la fecha exacta, reparte agua y luz y guarda cada contrato.',
    result: 'Cobras sin perseguir a nadie',
    orbi: 'Yo cobro con cariño.', mood: 'feliz',
    inclusion: ['Mensajes amables', 'Botones grandes', 'Portal del inquilino'],
    before: ['Cuarto 4… ¿pagó o no?', 'Agua: dividir entre… ¿?', 'Contrato: en algún cajón', 'Teléfono de Lucía: ¿?'],
    after: [['Cuarto 4', 'Pagado ✓'], ['Agua noviembre', 'S/ 23 c/u'], ['Contrato de Lucía', 'PDF firmado'], ['Lucía Mendoza', 'Ficha completa']],
  },
  {
    id: 'com', name: 'Orbi Comercio', short: 'Comercio', color: '#ec4899', ink: '#9d174d', tint: '#fdeff7',
    problem: 'Mi negocio no se ve en internet',
    solution: 'Eliges tu rubro y tienes panel y web listos. Los pedidos llegan a un solo lugar.',
    result: 'Vendes mientras atiendes',
    orbi: '¡A vender se ha dicho!', mood: 'celebra',
    inclusion: ['Sin saber de webs', 'Liviana con pocos datos', 'Boleta o factura'],
    before: ['Pedido de Rosa… ¿qué chat?', 'Precios: foto de 2023', 'Fiado: hoja arrancada', '¿Queda arroz?'],
    after: [['Pedido de Rosa', 'Listo para enviar'], ['Catálogo', 'Actualizado hoy'], ['Fiado de Don Pepe', 'Aviso enviado'], ['Arroz 5 kg', 'Quedan 4']],
  },
  {
    id: 'fam', name: 'Orbi Familia', short: 'Familia', color: '#0ea5e9', ink: '#075985', tint: '#eaf6fd',
    problem: 'Me preocupa dónde está mi familia',
    solution: 'Ves dónde están, con su permiso. Te avisa cuando llegan y el SOS es gratis para siempre.',
    result: 'Menos llamadas, más tranquilidad',
    orbi: 'Te aviso cuando lleguen.', mood: 'preocupado',
    inclusion: ['Con consentimiento', 'Modo para mayores', 'Nada de rastreo oculto'],
    before: ['15 llamadas perdidas', '¿Ya llegó Sofía?', 'Papá sin batería, otra vez', '¿La abuela ya volvió?'],
    after: [['Sofía', 'En el Colegio · 7:52'], ['Papá', 'Aviso: 18% de batería'], ['Abuela', 'Llegó a Casa'], ['SOS', 'Listo si lo necesitas']],
  },
]

export const PERIODS = [
  { id: 'mensual', label: 'Mensual', note: 'Sin compromiso', months: 1, factor: 1 },
  { id: 'trimestral', label: 'Trimestral', note: 'Ahorra 10%', months: 3, factor: 0.9 },
  { id: 'anual', label: 'Anual', note: '3 meses gratis', months: 12, factor: 0.75 },
] as const
export const PERIOD_SUFFIX = ['/ mes', '/ trimestre', '/ año']

/** Precio del periodo redondeado a .90 (o entero si es gratis). */
export function priceFor(monthly: number, p: number) {
  if (!monthly) return 0
  const { months, factor } = PERIODS[p]
  const raw = monthly * months * factor
  return months === 1 ? monthly : Math.floor(raw) + 0.9
}

export interface Tier { name: string; monthly: number; for: string; features: string[]; best?: boolean }
export interface AppPlans { id: AppId; tagline: string; tiers: Tier[]; annualGift: string }

/** Cada app tiene planes propios porque hace cosas distintas. Precios en soles con IGV (propuesta). */
export const APP_PLANS: AppPlans[] = [
  {
    id: 'fin', tagline: 'Para ordenar tu plata, sola o en familia.', annualGift: 'Reporte anual para tu declaración de renta',
    tiers: [
      { name: 'Gratis', monthly: 0, for: 'Para empezar a anotar', features: ['2 cuentas y 1 tarjeta', '100 movimientos al mes', 'Resumen del mes'] },
      { name: 'Personal', monthly: 9.9, for: 'Tu plata bajo control', best: true, features: ['Cuentas y tarjetas ilimitadas', 'Registro por voz', 'Préstamos y deudas con cuotas', 'Avisos de pago por WhatsApp'] },
      { name: 'Hogar', monthly: 19.9, for: 'Presupuesto compartido', features: ['Todo lo de Personal', 'Hasta 5 personas', 'Metas de ahorro compartidas', 'Reportes y exportación'] },
    ],
  },
  {
    id: 'ren', tagline: 'Desde un cuarto hasta varios edificios.', annualGift: '+300 avisos de WhatsApp al mes',
    tiers: [
      { name: 'Gratis', monthly: 0, for: 'Para 1 propiedad pequeña', features: ['1 propiedad, 3 espacios', 'Ficha de inquilinos', 'Recordatorio manual'] },
      { name: 'Propietario', monthly: 29.9, for: 'Cobra sin perseguir', best: true, features: ['Hasta 20 espacios', 'Avisos automáticos por WhatsApp', 'Contratos en PDF', 'Agua y luz por medidor'] },
      { name: 'Inmobiliario', monthly: 79.9, for: 'Para administrar en grande', features: ['Espacios ilimitados', 'Modo Hospedaje con calendario', 'Portal del inquilino', 'Varios usuarios: administrador y cobrador'] },
    ],
  },
  {
    id: 'com', tagline: 'Tu panel y tu web, según tu rubro.', annualGift: 'Conexión de tu dominio y QR impreso para tu local',
    tiers: [
      { name: 'Emprende', monthly: 0, for: 'Para salir a vender hoy', features: ['30 productos', 'Tu web en tunegocio.miorbita.com', 'Con la marca Orbi', '1 usuario'] },
      { name: 'Negocio', monthly: 49.9, for: 'Tu tienda completa', best: true, features: ['Productos ilimitados', 'Panel completo de tu rubro', 'Web sin marca Orbi + conecta tu propio dominio', 'Pedidos online', '3 usuarios'] },
      { name: 'Empresa', monthly: 129.9, for: 'Varias sedes y facturación', features: ['Todo lo de Negocio', 'Varias sedes e inventario central', 'Boletas y facturas electrónicas', '10 usuarios y reportes avanzados'] },
    ],
  },
  {
    id: 'fam', tagline: 'Para cuidar a los tuyos, con su permiso.', annualGift: '+2 miembros en tu círculo',
    tiers: [
      { name: 'Gratis', monthly: 0, for: 'Lo esencial, siempre', features: ['Círculo de 3', '2 zonas seguras', 'Botón SOS'] },
      { name: 'Familia', monthly: 12.9, for: 'Toda la casa tranquila', best: true, features: ['Círculo de 8', 'Zonas ilimitadas', 'Historial de 7 días', 'Aviso de batería baja'] },
      { name: 'Familia+', monthly: 24.9, for: 'Varios hogares', features: ['Círculo de 15 y varios círculos', 'Historial de 30 días', 'Modo para personas mayores', 'Check-in programado'] },
    ],
  },
]

/** Orbi One: los planes del medio de las 4 apps juntos. */
export const ONE_MONTHLY = 79.9

export const COMING = [
  { name: 'Orbi Citas', desc: 'Agenda para barberías, consultorios y talleres' },
  { name: 'Orbi Junta', desc: 'Juntas y panderos sin cuaderno' },
  { name: 'Orbi Equipo', desc: 'Asistencia y pagos de trabajadores' },
  { name: 'Orbi Alerta', desc: 'Emergencias y sismos' },
]

/** Id estable de un plan para la base de datos: 'free' o el nombre en minúsculas sin tildes. */
export function planSlug(t: { name: string; monthly: number }) {
  if (t.monthly === 0) return 'free'
  return t.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\+/g, '-plus').replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
}
