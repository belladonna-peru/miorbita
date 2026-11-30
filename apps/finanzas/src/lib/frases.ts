import { hoy, sumarDias } from '@miorbita/ui'

/**
 * Entiende frases como las dice la gente:
 *   "gasté 12.50 en menú con yape"      → gasto, 12.50, Comida, cuenta Yape
 *   "me pagaron 1500 de sueldo al bcp"  → ingreso, 1500, Sueldo, cuenta BCP
 *   "ayer 3.50 de pasaje"               → gasto de ayer, Transporte
 *   "pasé 200 de efectivo a interbank"  → traspaso
 * Todo se resuelve en el equipo, sin internet. Lo que no entiende, lo deja para que lo elijas.
 */
type Cat = { id: string; nombre: string; tipo: string; palabras: string | null }
type Cta = { id: string; nombre: string; tipo: string }
type Per = { id: string; nombre: string }

export type Interpretacion = {
  tipo: 'gasto' | 'ingreso' | 'traspaso'; monto: number | null; fecha: string
  categoriaId: string | null; cuentaId: string | null; cuentaDestinoId: string | null; personaId: string | null; nota: string
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const UNIDADES: Record<string, number> = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14,
  quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24,
  veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70,
  ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600,
  setecientos: 700, ochocientos: 800, novecientos: 900,
}

/** "cincuenta y cinco" → 55, "mil doscientos" → 1200 (lo que suele salir del dictado por voz). */
function numeroEnPalabras(t: string): number | null {
  const palabras = t.split(/\s+/)
  let total = 0, actual = 0, visto = false
  for (const p of palabras) {
    if (p === 'y') continue
    if (p === 'mil') { total += (actual || 1) * 1000; actual = 0; visto = true; continue }
    const v = UNIDADES[p]
    if (v == null) { if (visto) break; continue }
    actual += v; visto = true
  }
  return visto ? total + actual : null
}

function monto(t: string): number | null {
  // Primero cifras: 12, 12.50, 12,50, 1,200.50, s/12, 1.5k
  const m = t.match(/(?:s\/\.?\s*)?(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(k|mil)?\b/)
  if (m) {
    let s = m[1]
    if (/^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(s)) s = s.replace(/[.,](?=\d{3}\b)/g, '')
    let n = Number(s.replace(',', '.'))
    if (m[2]) n *= 1000
    if (Number.isFinite(n) && n > 0) return Math.round(n * 100)
  }
  const p = numeroEnPalabras(t)
  if (p) {
    const c = t.match(/con (\w+) centimos|y (\w+) centimos/)
    const cent = c ? numeroEnPalabras(c[1] ?? c[2]) ?? 0 : 0
    return p * 100 + cent
  }
  return null
}

const INGRESO = /\b(me pagaron|me pago|cobre|recibi|me depositaron|me yapearon|me plinearon|me transfirieron|ingreso|gane|me dieron|vendi|sueldo|quincena)\b/
const TRASPASO = /\b(pase|movi|transferi|deposite en|retire|saque del cajero|saque)\b.*\b(a|al|hacia|en)\b/

/** Palabras que suelen nombrar cada tipo de cuenta. */
const ALIAS_CUENTA: Record<string, string[]> = {
  efectivo: ['efectivo', 'cash', 'en mano', 'billete', 'sencillo', 'monedas'],
  billetera: ['yape', 'yapee', 'yapeo', 'plin', 'tunki', 'lukita', 'billetera'],
  banco: ['banco', 'cuenta', 'transferencia', 'bcp', 'interbank', 'bbva', 'scotiabank', 'scotia', 'banbif', 'pichincha', 'nacion', 'caja'],
  tarjeta: ['tarjeta', 'credito', 'visa', 'mastercard', 'amex', 'diners'],
}

function buscarCuentas(t: string, cuentas: Cta[]) {
  const hallazgos: { id: string; pos: number }[] = []
  for (const c of cuentas) {
    const n = norm(c.nombre)
    // Por nombre: cualquier palabra significativa del nombre ("BCP", "Yape Miguel").
    for (const w of n.split(/[^a-z0-9]+/).filter((x) => x.length >= 3)) {
      const i = t.search(new RegExp(`\\b${w}\\b`))
      if (i >= 0) { hallazgos.push({ id: c.id, pos: i }); break }
    }
  }
  if (!hallazgos.length) {
    for (const [tipo, alias] of Object.entries(ALIAS_CUENTA)) for (const a of alias) {
      const i = t.search(new RegExp(`\\b${a}\\b`))
      if (i < 0) continue
      const c = cuentas.find((x) => x.tipo === tipo && (tipo !== 'billetera' || norm(x.nombre).includes(a) || !cuentas.some((y) => y.tipo === 'billetera' && norm(y.nombre).includes(a))))
      if (c) { hallazgos.push({ id: c.id, pos: i }); break }
    }
  }
  return hallazgos.sort((a, b) => a.pos - b.pos).filter((h, i, arr) => arr.findIndex((x) => x.id === h.id) === i)
}

function buscarCategoria(t: string, cats: Cat[], tipo: string) {
  let mejor: { id: string; largo: number } | null = null
  for (const c of cats.filter((x) => x.tipo === tipo)) {
    const palabras = [norm(c.nombre), ...norm(c.palabras ?? '').split(',')].map((x) => x.trim()).filter((x) => x.length >= 3)
    for (const p of palabras) if (new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t) && (!mejor || p.length > mejor.largo)) mejor = { id: c.id, largo: p.length }
  }
  return mejor?.id ?? null
}

export function interpretar(frase: string, datos: { categorias: Cat[]; cuentas: Cta[]; personas: Per[] }, fechaHoy = hoy()): Interpretacion {
  const t = norm(frase).replace(/\s+/g, ' ').trim()
  const tipo: Interpretacion['tipo'] = TRASPASO.test(t) ? 'traspaso' : INGRESO.test(t) ? 'ingreso' : 'gasto'
  const fecha = /\banteayer\b/.test(t) ? sumarDias(fechaHoy, -2) : /\bayer\b/.test(t) ? sumarDias(fechaHoy, -1) : fechaHoy
  const ctas = buscarCuentas(t, datos.cuentas)
  // En un traspaso, la cuenta mencionada primero es el origen ("de efectivo a BCP").
  let cuentaId = ctas[0]?.id ?? null
  let cuentaDestinoId: string | null = null
  if (tipo === 'traspaso') {
    cuentaDestinoId = ctas[1]?.id ?? null
    if (/\b(retire|saque)\b/.test(t) && !cuentaDestinoId) cuentaDestinoId = datos.cuentas.find((c) => c.tipo === 'efectivo')?.id ?? null
  }
  const persona = datos.personas.find((p) => norm(p.nombre).split(' ').some((w) => w.length >= 3 && new RegExp(`\\b${w}\\b`).test(t)))
  // Nota: la frase sin el monto, sin palabras de relleno ni nombres de cuentas o personas.
  const sobran = new Set([
    'gaste', 'gasto', 'pague', 'pago', 'compre', 'me', 'pagaron', 'cobre', 'recibi', 'depositaron', 'yapearon', 'plinearon', 'transfirieron', 'pase', 'movi', 'transferi',
    'hoy', 'ayer', 'anteayer', 'con', 'en', 'de', 'del', 'por', 'al', 'a', 'el', 'la', 'los', 'las', 'un', 'una', 'mi', 'sol', 'soles', 'luca', 'lucas', 'y', 'centimos', 'mil', 'k',
    ...Object.keys(UNIDADES), ...Object.values(ALIAS_CUENTA).flat(),
    ...datos.cuentas.flatMap((c) => norm(c.nombre).split(/[^a-z0-9]+/)), ...datos.personas.flatMap((p) => norm(p.nombre).split(' ')),
  ])
  const nota = frase.split(/\s+/)
    .filter((w) => { const n = norm(w).replace(/[^a-z0-9.,/]/g, ''); return n && !sobran.has(n) && !/^(s\/)?\d/.test(n) })
    .join(' ').replace(/[.,;:]+$/, '').trim()
  return {
    tipo, monto: monto(t), fecha, cuentaId, cuentaDestinoId,
    categoriaId: tipo === 'traspaso' ? null : buscarCategoria(t, datos.categorias, tipo),
    personaId: persona?.id ?? null,
    nota: nota ? nota.charAt(0).toUpperCase() + nota.slice(1) : '',
  }
}

/** Dictado por voz del navegador (Chrome en PC y Android). Devuelve null si el equipo no lo permite. */
export function reconocedorDeVoz(): { escuchar: (alTexto: (t: string, final: boolean) => void, alTerminar: () => void) => () => void } | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechLike; webkitSpeechRecognition?: new () => SpeechLike }
  const Clase = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!Clase || 'miorbita' in window) return null // en el programa de escritorio no hay servicio de voz
  return {
    escuchar(alTexto, alTerminar) {
      const r = new Clase()
      r.lang = 'es-PE'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false
      r.onresult = (e) => { const res = e.results[e.results.length - 1]; alTexto(res[0].transcript, res.isFinal) }
      r.onend = alTerminar; r.onerror = alTerminar
      r.start()
      return () => r.stop()
    },
  }
}
type SpeechLike = {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean
  onresult: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } } & { length: number }> }) => void
  onend: () => void; onerror: () => void; start: () => void; stop: () => void
}
