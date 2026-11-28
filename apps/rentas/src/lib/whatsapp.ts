import { soles, nombreMes, fechaLarga, CONCEPTOS } from './formato'

/** Número peruano de 9 dígitos → 51XXXXXXXXX. Si ya trae código de país, se respeta. */
export function numeroWhatsApp(celular?: string | null) {
  const d = (celular ?? '').replace(/\D/g, '')
  if (d.length === 9 && d.startsWith('9')) return '51' + d
  if (d.length >= 11) return d
  return null
}

export function enlaceWhatsApp(celular: string | null | undefined, mensaje: string) {
  const n = numeroWhatsApp(celular)
  const texto = encodeURIComponent(mensaje)
  return n ? `https://wa.me/${n}?text=${texto}` : `https://wa.me/?text=${texto}`
}

type Linea = { concepto: string; periodo: string; saldo: number; vence: string }

/** Recordatorio amable: saluda, detalla lo pendiente y agradece. Nada de tono amenazante. */
export function mensajeRecordatorio(inquilino: string, firma: string, lineas: Linea[], hoy: string) {
  const nombre = inquilino.split(' ')[0]
  const total = lineas.reduce((s, l) => s + l.saldo, 0)
  const vencidas = lineas.filter((l) => l.vence < hoy)
  const detalle = lineas.map((l) => `• ${CONCEPTOS[l.concepto] ?? l.concepto} de ${nombreMes(l.periodo)}: ${soles(l.saldo)}`).join('\n')
  const cuando = vencidas.length
    ? `venció el ${fechaLarga(vencidas[0].vence)}`
    : `vence el ${fechaLarga(lineas.map((l) => l.vence).sort()[0])}`
  return `Hola ${nombre} 👋, te saluda ${firma}.\n\nTe recuerdo el pago pendiente (${cuando}):\n${detalle}\n\n*Total: ${soles(total)}*\n\nCuando lo realices, avísame por aquí para enviarte tu recibo. ¡Gracias!`
}

export function mensajeRecibo(p: { inquilino: string; firma: string; espacio: string; concepto: string; periodo: string; monto: number; fecha: string; metodo: string; saldo: number; numero: string }) {
  return `🧾 *Recibo N.° ${p.numero}*\n${p.firma}\n\nRecibí de *${p.inquilino}* la suma de *${soles(p.monto)}* por ${CONCEPTOS[p.concepto]?.toLowerCase() ?? p.concepto} de ${nombreMes(p.periodo, true)} (${p.espacio}).\nFecha: ${fechaLarga(p.fecha)} · Pago con ${p.metodo}.\n${p.saldo > 0 ? `Queda pendiente: ${soles(p.saldo)}.` : 'Este concepto quedó *pagado por completo* ✓'}\n\n¡Gracias!`
}
