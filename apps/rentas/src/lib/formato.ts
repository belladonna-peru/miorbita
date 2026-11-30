/** Utilidades de dinero y fechas. El dinero viaja en céntimos (enteros). */

export const soles = (centimos: number) =>
  'S/ ' + (centimos / 100).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Sin decimales si es exacto: S/ 450 en vez de S/ 450.00 (para tarjetas grandes). */
export const solesCorto = (centimos: number) =>
  'S/ ' + (centimos / 100).toLocaleString('es-PE', { minimumFractionDigits: centimos % 100 ? 2 : 0, maximumFractionDigits: 2 })

/** "450", "450.5", "1,200.90" → céntimos. Devuelve null si no es un monto válido. */
export function aCentimos(texto: string): number | null {
  const limpio = texto.replace(/[^\d.,]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')
  if (!limpio) return null
  const n = Number(limpio)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100)
}
export const aTexto = (centimos: number) => (centimos ? String(centimos / 100) : '')

const pad = (n: number) => String(n).padStart(2, '0')

/** Fecha local de hoy en AAAA-MM-DD (no UTC: a las 8 pm en Lima sigue siendo "hoy"). */
export function hoy(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const periodoDe = (fecha: string) => fecha.slice(0, 7)
export const periodoActual = () => periodoDe(hoy())

export function sumarMeses(periodo: string, n: number) {
  const [a, m] = periodo.split('-').map(Number)
  const d = new Date(a, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** Fecha de vencimiento: el día de pago dentro del mes (si el mes es más corto, el último día). */
export function venceEn(periodo: string, diaPago: number) {
  const [a, m] = periodo.split('-').map(Number)
  const ultimo = new Date(a, m, 0).getDate()
  return `${periodo}-${pad(Math.min(Math.max(diaPago, 1), ultimo))}`
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombreMes = (periodo: string, conAnio = false) => {
  const [a, m] = periodo.split('-').map(Number)
  return MESES[m - 1] + (conAnio ? ` ${a}` : '')
}
export const Mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number)
  return `${d} de ${MESES[m - 1]}${a !== new Date().getFullYear() ? ` de ${a}` : ''}`
}
export function fechaCorta(fecha: string) {
  const [, m, d] = fecha.split('-').map(Number)
  return `${d} ${MESES[m - 1].slice(0, 3)}`
}

/** Días entre dos fechas AAAA-MM-DD (b - a). */
export function diasEntre(a: string, b: string) {
  const [x, y] = [a, b].map((f) => { const [aa, mm, dd] = f.split('-').map(Number); return Date.UTC(aa, mm - 1, dd) })
  return Math.round((y - x) / 86_400_000)
}

export const CONCEPTOS: Record<string, string> = {
  renta: 'Renta', agua: 'Agua', luz: 'Luz', internet: 'Internet', garantia: 'Garantía', otro: 'Otro',
}
export const METODOS: Record<string, string> = {
  efectivo: 'Efectivo', yape: 'Yape', plin: 'Plin', transferencia: 'Transferencia', otro: 'Otro',
}
export const TIPOS_UNIDAD: Record<string, string> = {
  cuarto: 'Cuarto', departamento: 'Departamento', piso: 'Piso entero', local: 'Local', cochera: 'Cochera', otro: 'Otro',
}
export const BANOS: Record<string, string> = { propio: 'Baño propio', compartido: 'Baño compartido' }
export const nombrePiso = (n: number | null | undefined) => (n ? `Piso ${n}` : 'Sin piso')
/** "Cuarto 201 · Piso 2 · baño propio" */
export const detalleEspacio = (u: { piso?: number | null; bano?: string | null }) =>
  [u.piso ? nombrePiso(u.piso) : null, u.bano ? BANOS[u.bano].toLowerCase() : null].filter(Boolean).join(' · ')
export const TIPOS_PROPIEDAD: Record<string, string> = {
  casa: 'Casa', edificio: 'Edificio', local: 'Local comercial', otro: 'Otro',
}
export const CATEGORIAS_GASTO: Record<string, string> = {
  reparacion: 'Reparación', impuestos: 'Arbitrios e impuestos', servicios: 'Servicios', limpieza: 'Limpieza', otro: 'Otro',
}

export const iniciales = (nombre: string) =>
  nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')

export const CARACTERISTICAS: Record<string, string> = {
  amoblado: 'Amoblado', cocina: 'Cocina', 'agua-caliente': 'Agua caliente', internet: 'Internet',
  cochera: 'Cochera', lavanderia: 'Lavandería', 'entrada-independiente': 'Entrada independiente', balcon: 'Balcón', mascotas: 'Acepta mascotas',
}
export const SERVICIOS_INCLUIBLES: Record<string, string> = { agua: 'Agua', luz: 'Luz', internet: 'Internet', cable: 'Cable' }
export const MORAS: Record<string, string> = { ninguna: 'Sin mora', fija: 'Monto fijo', diaria: 'Por día de atraso', porcentaje: '% de la renta' }
export const lista = (s: string | null | undefined) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean)

/** Describe la mora en palabras: "S/ 5.00 por día después de 3 días de gracia". */
export function textoMora(tipo: string | null, valor: number | null, gracia: number | null) {
  if (!tipo || tipo === 'ninguna' || !valor) return 'Sin mora'
  const g = gracia ? ` después de ${gracia} ${gracia === 1 ? 'día' : 'días'} de gracia` : ''
  if (tipo === 'fija') return `${soles(valor)} una vez${g}`
  if (tipo === 'diaria') return `${soles(valor)} por día de atraso${g}`
  return `${(valor / 100).toLocaleString('es-PE')}% de la renta${g}`
}

export const TIPOS_DOCUMENTO: Record<string, string> = { dni: 'DNI', ce: 'Carné de extranjería', pasaporte: 'Pasaporte', ruc: 'RUC' }
