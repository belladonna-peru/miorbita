import { describe, it, expect, beforeAll } from 'vitest'
import { abrirBase } from '../src/db/client'
import * as D from '../src/db/datos'

beforeAll(async () => { await abrirBase('memory://') })

describe('Gestión: medidores, moras, avisos, reportes', () => {
  let casa = '', c1 = '', c2 = '', k1 = '', k2 = ''

  it('prepara datos', async () => {
    await D.guardarPerfil({ nombre: 'Miguel' })
    await D.guardarPropiedad({ nombre: 'Casa Chavín', tipo: 'casa' })
    casa = (await D.propiedadesConUnidades())[0].id
    await D.guardarUnidad({ propiedadId: casa, nombre: 'Cuarto 1', tipo: 'cuarto', rentaSugerida: 40000, caracteristicas: 'amoblado,bano-propio' })
    await D.guardarUnidad({ propiedadId: casa, nombre: 'Cuarto 2', tipo: 'cuarto', rentaSugerida: 50000 })
    ;[c1, c2] = (await D.propiedadesConUnidades())[0].unidades.map((u) => u.id)
    k1 = await D.crearContrato({ inquilino: { nombre: 'Lucía', celular: '912345678' }, unidadId: c1, inicio: '2026-08-01', renta: 40000, garantia: 40000, diaPago: 1,
      garantiaPagada: true, moraTipo: 'diaria', moraValor: 500, diasGracia: 3, incluye: 'internet' })
    k2 = await D.crearContrato({ inquilino: { nombre: 'Jorge' }, unidadId: c2, inicio: '2026-11-01', fin: '2026-12-31', renta: 50000, garantia: 0, diaPago: 1,
      moraTipo: 'fija', moraValor: 2000 })
    expect((await D.propiedadesConUnidades())[0].unidades.every((u) => u.libre_desde === null)).toBe(true)
  })

  it('mora fija se crea una sola vez (al registrar el contrato ya atrasado) y no se duplica', async () => {
    await D.generarMoras('2026-11-02'); await D.generarMoras('2026-11-20')
    const m = (await D.cargosDeContrato(k2)).filter((c) => c.concepto === 'mora')
    expect(m).toHaveLength(1); expect(m[0].monto).toBe(2000)
  })

  it('mora diaria: 5 soles por día después de 3 de gracia, con tope en la renta; perdonarla no la recrea', async () => {
    const n = await D.generarMoras('2026-08-10') // renta de agosto venció el 1, gracia hasta el 4 → 6 días
    expect(n).toBeGreaterThan(0)
    const mora = () => D.cargosDeContrato(k1).then((c) => c.find((x) => x.concepto === 'mora' && x.periodo === '2026-08'))
    expect((await mora())!.monto).toBe(500 * 6)
    await D.generarMoras('2026-08-12')
    expect((await mora())!.monto).toBe(500 * 8) // crece cada día
    await D.generarMoras('2026-12-31')
    expect((await mora())!.monto).toBe(40000) // tope: la renta
    await D.borrarCargo((await mora())!.id) // perdonada
    await D.generarMoras('2027-01-05')
    expect(await mora()).toBeUndefined()
  })

  it('medidor: lectura inicial, consumo, tarifa y cobro; no cobra si el servicio va incluido', async () => {
    await D.lecturaInicial({ unidadId: c1, servicio: 'luz', lectura: 1520, fecha: '2026-10-28' })
    await D.lecturaInicial({ unidadId: c1, servicio: 'internet' as never, lectura: 0, fecha: '2026-10-28' }).catch(() => {})
    await D.guardarAjuste('tarifa_luz', '0.78')
    expect((await D.leerAjustes()).tarifaLuz).toBe(0.78)
    const nov = await D.medidoresDelPeriodo('2026-11')
    const luz = nov.find((m) => m.unidad_id === c1 && m.servicio === 'luz')!
    expect(luz.anterior).toBe(1520)
    const r = await D.registrarLectura({ unidadId: c1, servicio: 'luz', lectura: 1600.5, fecha: '2026-11-27', tarifa: 0.78 })
    expect(r.consumo).toBe(80.5)
    expect(r.monto).toBe(Math.round(80.5 * 0.78 * 100)) // 62.79
    const cobro = (await D.cargosDeContrato(k1)).find((c) => c.concepto === 'luz')!
    expect(cobro.monto).toBe(6279)
    expect(cobro.detalle).toContain('1520 → 1600.5')
    await expect(D.registrarLectura({ unidadId: c1, servicio: 'luz', lectura: 1700, fecha: '2026-11-28', tarifa: 0.78 })).rejects.toThrow(/Ya registraste/)
    await expect(D.registrarLectura({ unidadId: c1, servicio: 'luz', lectura: 1500, fecha: '2026-12-27', tarifa: 0.78 })).rejects.toThrow(/menor/)
    // borrar la lectura quita su cobro
    const [h] = await D.historialLecturas(c1, 'luz')
    await D.borrarLectura(h.id)
    expect((await D.cargosDeContrato(k1)).find((c) => c.concepto === 'luz')).toBeUndefined()
  })

  it('avisos: deuda de varios meses, contrato por vencer, lecturas, garantía y mantenimiento', async () => {
    await D.guardarIncidencia({ unidadId: c2, titulo: 'Fuga en el caño', prioridad: 'urgente' })
    const a = await D.avisos('2026-11-25')
    const tipos = a.map((x) => x.tipo)
    expect(tipos).toContain('deuda') // Lucía debe ago-nov
    expect(tipos).toContain('contrato') // Jorge vence el 31/12
    expect(tipos).toContain('lectura')
    expect(tipos).toContain('mantenimiento')
    expect(tipos).toContain('datos') // Jorge sin celular
    expect(a[0].nivel).toBe('urgente')
  })

  it('arreglo resuelto: si paga el propietario es gasto; si paga el inquilino es cobro', async () => {
    const [n] = await D.listaIncidencias()
    await D.resolverIncidencia(n.id, { costo: 6000, quienPaga: 'inquilino', fecha: '2026-11-26' })
    expect((await D.cargosDeContrato(k2)).some((c) => c.detalle === 'Arreglo: Fuga en el caño' && c.monto === 6000)).toBe(true)
    await D.guardarIncidencia({ propiedadId: casa, titulo: 'Pintar fachada', prioridad: 'baja' })
    const pint = (await D.listaIncidencias()).find((x) => x.titulo === 'Pintar fachada')!
    await D.resolverIncidencia(pint.id, { costo: 30000, quienPaga: 'propietario', fecha: '2026-11-26' })
    expect((await D.gastosDelPeriodo('2026-11')).some((g) => g.concepto === 'Pintar fachada' && g.monto === 30000)).toBe(true)
  })

  it('impuesto 5% solo de rentas cobradas en el mes; reporte anual y CSV', async () => {
    const ago = (await D.cargosDeContrato(k1)).find((c) => c.concepto === 'renta' && c.periodo === '2026-09')!
    await D.registrarPago({ cargoId: ago.id, monto: 40000, fecha: '2026-11-05', metodo: 'yape' })
    const imp = await D.impuestoDelMes('2026-11')
    expect(imp.base).toBe(40000); expect(imp.impuesto).toBe(2000)
    const r = await D.reporteAnual(2026)
    expect(r.meses).toHaveLength(12)
    expect(r.meses.find((m) => m.periodo === '2026-11')!.impuesto).toBe(2000)
    expect(r.custodia.total).toBe(40000)
    expect(r.porPropiedad[0].gastos).toBe(30000)
    expect(r.morosos[0].inquilino).toBe('Lucía')
    const csv = await D.csvDelAnio(2026)
    expect(csv).toContain('Fecha;Tipo;Concepto')
    expect(csv).toContain('400,00')
    expect(csv).toContain('-300,00')
  })

  it('estado de cuenta, garantía y acta', async () => {
    const e = await D.estadoDeCuenta(k1)
    expect(e.saldo).toBe(e.total - e.pagado)
    expect(e.pagos.length).toBeGreaterThan(0)
    await D.guardarActa({ contratoId: k1, tipo: 'entrega', fecha: '2026-08-01', items: [{ nombre: 'Llaves', estado: 'bueno', nota: '2 copias' }] })
    expect((await D.actasDeContrato(k1))[0].items[0].nota).toBe('2 copias')
    await D.terminarContrato(k1, '2026-11-30')
    expect((await D.avisos('2026-12-01')).some((a) => a.tipo === 'garantia')).toBe(true)
    await D.devolverGarantia(k1, { devuelta: 30000, descuento: 10000, nota: 'Pintura', fecha: '2026-12-01' })
    expect((await D.avisos('2026-12-01')).some((a) => a.tipo === 'garantia')).toBe(false)
    expect((await D.propiedadesConUnidades())[0].unidades.find((u) => u.id === c1)!.libre_desde).toBe('2026-11-30')
  })

  it('agenda, búsqueda y respaldo con las tablas nuevas', async () => {
    expect(Array.isArray(await D.agenda(30, '2026-11-25'))).toBe(true)
    expect((await D.buscar('luc')).some((b) => b.titulo === 'Lucía')).toBe(true)
    const antes = await D.reporteAnual(2026)
    await D.importarRespaldo(JSON.parse(JSON.stringify(await D.exportarRespaldo())))
    expect(await D.reporteAnual(2026)).toEqual(antes)
    expect((await D.actasDeContrato(k1))[0].items[0].nombre).toBe('Llaves')
  })
})
