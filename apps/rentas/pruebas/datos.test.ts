import { describe, it, expect, beforeAll } from 'vitest'
import { abrirBase } from '../src/db/client'
import * as D from '../src/db/datos'

// Base en memoria: no toca nada del equipo.
beforeAll(async () => { await abrirBase('memory://') })

describe('Orbi Rentas — lógica de cobros', () => {
  let casa = '', cuarto1 = '', cuarto2 = '', local = '', contrato1 = '', contrato2 = ''

  it('crea propiedades y espacios', async () => {
    await D.guardarPerfil({ nombre: 'Miguel', firma: 'Miguel – Casas Santa Anita', celular: '987654321' })
    await D.guardarPropiedad({ nombre: 'Casa Chavín', tipo: 'casa', direccion: 'Calle Chavín 310' })
    const [p] = await D.propiedadesConUnidades()
    casa = p.id
    await D.guardarUnidad({ propiedadId: casa, nombre: 'Cuarto 1', tipo: 'cuarto', rentaSugerida: 45000 })
    await D.guardarUnidad({ propiedadId: casa, nombre: 'Cuarto 2', tipo: 'cuarto', rentaSugerida: 50000 })
    await D.guardarUnidad({ propiedadId: casa, nombre: 'Local 1', tipo: 'local', rentaSugerida: 120000 })
    const [pp] = await D.propiedadesConUnidades()
    ;[cuarto1, cuarto2, local] = pp.unidades.map((u) => u.id)
    expect(pp.unidades).toHaveLength(3)
    expect(await D.unidadesLibres()).toHaveLength(3)
  })

  it('genera la renta de cada mes desde el inicio, sin duplicar', async () => {
    contrato1 = await D.crearContrato({ inquilino: { nombre: 'Lucía Mendoza', celular: '912345678' }, unidadId: cuarto1,
      inicio: '2026-09-05', renta: 45000, garantia: 45000, diaPago: 5, garantiaPagada: true })
    const n1 = await D.generarRentas('2026-11-28')
    expect(n1).toBe(0) // crearContrato ya las generó hasta hoy real; con fecha fija no hay nuevas
    const cargos = await D.cargosDeContrato(contrato1)
    const rentas = cargos.filter((c) => c.concepto === 'renta').map((c) => c.periodo).sort()
    expect(rentas[0]).toBe('2026-09')
    expect(rentas).toContain('2026-11')
    expect(new Set(rentas).size).toBe(rentas.length)
    const garantia = cargos.find((c) => c.concepto === 'garantia')!
    expect(garantia.saldo).toBe(0)
    expect(cargos.find((c) => c.periodo === '2026-09' && c.concepto === 'renta')!.vence).toBe('2026-09-05')
  })

  it('el día de pago 31 cae en el último día de meses cortos', async () => {
    contrato2 = await D.crearContrato({ inquilino: { nombre: 'Jorge Quispe', celular: '+51 998 877 665' }, unidadId: cuarto2,
      inicio: '2026-01-31', renta: 50000, garantia: 0, diaPago: 31 })
    const c = await D.cargosDeContrato(contrato2)
    expect(c.find((x) => x.periodo === '2026-02')!.vence).toBe('2026-02-28')
    expect(c.find((x) => x.periodo === '2026-04')!.vence).toBe('2026-04-30')
    expect(await D.unidadesLibres()).toHaveLength(1)
    await expect(D.crearContrato({ inquilino: { nombre: 'Otro' }, unidadId: cuarto2, inicio: '2026-11-01', renta: 1, garantia: 0, diaPago: 1 })).rejects.toThrow()
  })

  it('pagos parciales y completos actualizan el saldo; no deja pagar de más', async () => {
    const sep = (await D.cargosDeContrato(contrato1)).find((c) => c.periodo === '2026-09' && c.concepto === 'renta')!
    await D.registrarPago({ cargoId: sep.id, monto: 20000, fecha: '2026-09-05', metodo: 'yape' })
    expect((await D.obtenerCargo(sep.id))!.saldo).toBe(25000)
    await expect(D.registrarPago({ cargoId: sep.id, monto: 30000, fecha: '2026-09-06', metodo: 'efectivo' })).rejects.toThrow()
    await D.registrarPago({ cargoId: sep.id, monto: 25000, fecha: '2026-09-10', metodo: 'efectivo' })
    expect((await D.obtenerCargo(sep.id))!.saldo).toBe(0)
    const pg = await D.pagosDeCargo(sep.id)
    expect(pg).toHaveLength(2)
  })

  it('reparte un recibo de agua sin perder céntimos', async () => {
    await D.repartirServicio({ concepto: 'agua', periodo: '2026-11', total: 10000, contratoIds: [contrato1, contrato2] })
    await D.repartirServicio({ concepto: 'luz', periodo: '2026-11', total: 10001, contratoIds: [contrato1, contrato2] })
    const nov = await D.cargosDelPeriodo('2026-11')
    expect(nov.filter((c) => c.concepto === 'agua').map((c) => c.monto)).toEqual([5000, 5000])
    expect(nov.filter((c) => c.concepto === 'luz').reduce((s, c) => s + c.monto, 0)).toBe(10001)
  })

  it('resumen y deudores cuadran', async () => {
    const r = await D.resumen('2026-11', '2026-11-28')
    // Noviembre: rentas 450 + 500, agua 100, luz 100.01 = 1150.01
    expect(r.esperado).toBe(45000 + 50000 + 10000 + 10001)
    expect(r.total).toBe(3); expect(r.ocupadas).toBe(2)
    const d = await D.deudores('2026-11')
    const jorge = d.find((x) => x.inquilino === 'Jorge Quispe')!
    expect(jorge.masAntiguo).toBe('2026-01-31')
    expect(jorge.cargos.filter((c) => c.concepto === 'renta').length).toBeGreaterThanOrEqual(11)
    expect(d[0].inquilino).toBe('Jorge Quispe') // el más atrasado primero
  })

  it('editar la renta cambia solo los meses sin pagos desde este mes', async () => {
    await D.editarContrato(contrato1, { renta: 48000, diaPago: 5 })
    const c = await D.cargosDeContrato(contrato1)
    expect(c.find((x) => x.periodo === '2026-09' && x.concepto === 'renta')!.monto).toBe(45000)
  })

  it('terminar contrato libera el espacio y conserva el historial', async () => {
    await D.terminarContrato(contrato2, '2026-11-15')
    expect((await D.unidadesLibres()).map((u) => u.id).sort()).toEqual([cuarto2, local].sort())
    const inq = await D.listaInquilinos()
    expect(inq.find((i) => i.nombre === 'Jorge Quispe')!.estado).toBe('terminado')
    await expect(D.borrarPropiedad(casa)).rejects.toThrow() // Lucía sigue activa
  })

  it('gastos y PIN', async () => {
    await D.guardarGasto({ propiedadId: casa, fecha: '2026-11-10', concepto: 'Gasfitero baño', categoria: 'reparacion', monto: 8000 })
    expect((await D.resumen('2026-11', '2026-11-28')).gastos_mes).toBe(8000)
    await D.ponerPin('1234')
    expect(await D.pinCorrecto('1234')).toBe(true)
    expect(await D.pinCorrecto('0000')).toBe(false)
    await D.ponerPin(null)
    expect(await D.pinCorrecto('0000')).toBe(true)
  })

  it('respaldo: exportar e importar deja todo igual', async () => {
    const antes = await D.resumen('2026-11', '2026-11-28')
    const r = JSON.parse(JSON.stringify(await D.exportarRespaldo()))
    await D.importarRespaldo(r)
    expect(await D.resumen('2026-11', '2026-11-28')).toEqual(antes)
    await expect(D.importarRespaldo({ app: 'otra' })).rejects.toThrow()
  })

  it('historial de 6 meses', async () => {
    const h = await D.historial('2026-11')
    expect(h).toHaveLength(6)
    expect(h.find((x) => x.periodo === '2026-09')!.cobrado).toBe(45000 + 45000) // renta sept + garantía
  })
})

describe('vencimientos de servicios', () => {
  it('un servicio agregado tarde no nace vencido', async () => {
    const [p] = await D.propiedadesConUnidades()
    await D.guardarUnidad({ propiedadId: p.id, nombre: 'Dpto 9', tipo: 'departamento', rentaSugerida: 0 })
    const u = (await D.unidadesLibres()).find((x) => x.nombre === 'Dpto 9')!
    const k = await D.crearContrato({ inquilino: { nombre: 'Ana' }, unidadId: u.id, inicio: '2026-01-02', renta: 10000, garantia: 0, diaPago: 2 })
    await D.agregarCargo({ contratoId: k, periodo: '2026-01', concepto: 'luz', monto: 3000 })
    const luz = (await D.cargosDeContrato(k)).find((c) => c.concepto === 'luz')!
    expect(luz.vence >= new Date().toISOString().slice(0, 10).slice(0, 8) + '01').toBe(true)
    expect(luz.vence.slice(8)).toBe('02')
  })
})
