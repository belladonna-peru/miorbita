import { hacerRutas, hacerUseDatos } from '@miorbita/ui'
import { suscribir } from '../db/datos'

export const useDatos = hacerUseDatos(suscribir)

export const RUTAS = ['inicio', 'movimientos', 'cuentas', 'prestamos', 'metas', 'presupuesto', 'fijos', 'reportes', 'mas'] as const
export type Ruta = (typeof RUTAS)[number]
export const { useRuta, ir } = hacerRutas<Ruta>(RUTAS, 'inicio')

export const URL_MIORBITA = (import.meta.env.VITE_MIORBITA_URL as string | undefined) ?? 'http://localhost:3000/inicio'

export const TIPO_MOV: Record<string, string> = {
  gasto: 'Gasto', ingreso: 'Ingreso', traspaso: 'Movimiento entre cuentas', presto: 'Préstamo que diste', cobro_prestamo: 'Te pagaron',
  recibo_prestamo: 'Préstamo que recibiste', pago_prestamo: 'Pagaste cuota',
}
