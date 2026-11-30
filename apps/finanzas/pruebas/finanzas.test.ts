import { describe, it, expect, beforeAll } from 'vitest'
import { abrirBase } from '../src/db/client'
import * as D from '../src/db/datos'
import { interpretar } from '../src/lib/frases'

beforeAll(async () => { await abrirBase('memory://') })

const id = async (nombre: string) => (await D.listaCuentas(true)).find((c) => c.nombre === nombre)!.id
const cat = async (nombre: string) => (await D.listaCategorias()).find((c) => c.nombre === nombre)!.id

describe('Orbi Finanzas', () => {
  it('primer uso: personas, cuentas con saldo y categorías', async () => {
    await D.empezar({ nombre: 'Miguel', pareja: 'Yanely', cuentas: [
      { nombre: 'Efectivo', tipo: 'efectivo', saldo: 20000 }, { nombre: 'Yape', tipo: 'billetera', saldo: 50000 },
      { nombre: 'BCP', tipo: 'banco', saldo: 300000 }, { nombre: 'Visa BCP', tipo: 'tarjeta', saldo: 80000 },
      { nombre: 'Yape Yanely', tipo: 'billetera', saldo: 10000, deDe: 'pareja' },
    ] })
    const c = await D.listaCuentas()
    expect(c).toHaveLength(5)
    expect(c.find((x) => x.nombre === 'Visa BCP')!.saldo).toBe(-80000)
    expect(c.find((x) => x.nombre === 'Yape Yanely')!.persona).toBe('Yanely')
    expect((await D.listaCategorias('gasto')).length).toBeGreaterThan(10)
    const p = await D.patrimonio()
    expect(p.disponible).toBe(20000 + 50000 + 300000 + 10000)
    expect(p.tarjetas).toBe(80000)
  })

  it('gastos, ingresos y traspasos mueven los saldos correctos', async () => {
    await D.guardarMovimiento({ tipo: 'gasto', monto: 1250, fecha: '2026-11-20', cuentaId: await id('Yape'), categoriaId: await cat('Comida'), nota: 'Menú' })
    await D.guardarMovimiento({ tipo: 'ingreso', monto: 250000, fecha: '2026-11-15', cuentaId: await id('BCP'), categoriaId: await cat('Sueldo') })
    await D.guardarMovimiento({ tipo: 'traspaso', monto: 10000, fecha: '2026-11-16', cuentaId: await id('BCP'), cuentaDestinoId: await id('Efectivo') })
    await D.guardarMovimiento({ tipo: 'gasto', monto: 30000, fecha: '2026-11-18', cuentaId: await id('Visa BCP'), categoriaId: await cat('Ropa y cuidado') })
    const c = await D.listaCuentas()
    expect(c.find((x) => x.nombre === 'Yape')!.saldo).toBe(50000 - 1250)
    expect(c.find((x) => x.nombre === 'BCP')!.saldo).toBe(300000 + 250000 - 10000)
    expect(c.find((x) => x.nombre === 'Efectivo')!.saldo).toBe(20000 + 10000)
    expect(c.find((x) => x.nombre === 'Visa BCP')!.saldo).toBe(-110000)
    const r = await D.resumenMes('2026-11')
    expect(r.ingresos).toBe(250000); expect(r.gastos).toBe(31250) // el traspaso no es gasto
    await expect(D.guardarMovimiento({ tipo: 'traspaso', monto: 5, fecha: '2026-11-16', cuentaId: await id('BCP'), cuentaDestinoId: await id('BCP') })).rejects.toThrow()
    await expect(D.guardarMovimiento({ tipo: 'gasto', monto: 0, fecha: '2026-11-16', cuentaId: await id('BCP') })).rejects.toThrow()
  })

  it('pagar la tarjeta es un traspaso que baja la deuda', async () => {
    await D.guardarMovimiento({ tipo: 'traspaso', monto: 50000, fecha: '2026-11-21', cuentaId: await id('BCP'), cuentaDestinoId: await id('Visa BCP') })
    expect((await D.listaCuentas()).find((x) => x.nombre === 'Visa BCP')!.saldo).toBe(-60000)
  })

  it('ciclo de tarjeta: corte 20, pago 15 del mes siguiente', () => {
    expect(D.cicloTarjeta(20, 15, '2026-11-28')).toEqual({ ultimoCorte: '2026-11-20', proximoCorte: '2026-12-20', pagar: '2026-12-15' })
    expect(D.cicloTarjeta(20, 15, '2026-11-10')).toEqual({ ultimoCorte: '2026-10-20', proximoCorte: '2026-11-20', pagar: '2026-11-15' })
    expect(D.cicloTarjeta(5, 28, '2026-11-10').pagar).toBe('2026-11-28') // pago el mismo mes del corte
  })

  it('ajustar saldo cuadra la cuenta con lo real', async () => {
    await D.ajustarSaldo(await id('Efectivo'), 27500)
    expect((await D.listaCuentas()).find((x) => x.nombre === 'Efectivo')!.saldo).toBe(27500)
  })

  it('préstamos: cuotas, saldo, próxima fecha, atraso y cierre automático', async () => {
    const pid = await D.crearPrestamo({ direccion: 'me_deben', contraparte: 'Carlos', celular: '912345678', tipo: 'persona', monto: 90000, fecha: '2026-09-10', cuotas: 3, cuentaId: await id('BCP') })
    expect((await D.listaCuentas()).find((x) => x.nombre === 'BCP')!.saldo).toBe(300000 + 250000 - 10000 - 50000 - 90000)
    let [p] = (await D.listaPrestamos('2026-11-28')).filter((x) => x.id === pid)
    expect(p.cuota).toBe(30000); expect(p.saldo).toBe(90000); expect(p.proxima).toBe('2026-10-10'); expect(p.atrasado).toBe(true)
    await D.abonarPrestamo(pid, { monto: 30000, fecha: '2026-10-10', cuentaId: await id('Yape') })
    ;[p] = (await D.listaPrestamos('2026-11-28')).filter((x) => x.id === pid)
    expect(p.cuotasPagadas).toBe(1); expect(p.proxima).toBe('2026-11-10')
    await expect(D.abonarPrestamo(pid, { monto: 70000, fecha: '2026-11-28', cuentaId: await id('Yape') })).rejects.toThrow()
    await D.abonarPrestamo(pid, { monto: 60000, fecha: '2026-11-28', cuentaId: await id('Yape') })
    ;[p] = (await D.listaPrestamos()).filter((x) => x.id === pid)
    expect(p.saldo).toBe(0); expect(p.cerrado).toBe(true)
    // borrar un pago lo reabre
    const movs = await D.movimientosDePrestamo(pid)
    await D.borrarMovimiento(movs[0].id)
    expect((await D.listaPrestamos()).find((x) => x.id === pid)!.cerrado).toBe(false)
    // préstamo del banco con interés
    const b = await D.crearPrestamo({ direccion: 'debo', contraparte: 'Caja Huancayo', tipo: 'banco', monto: 500000, total: 600000, fecha: '2026-11-01', cuotas: 12, diaPago: 5 })
    const pb = (await D.listaPrestamos('2026-11-28')).find((x) => x.id === b)!
    expect(pb.cuota).toBe(50000); expect(pb.proxima).toBe('2026-12-05')
    const pat = await D.patrimonio()
    expect(pat.debo).toBe(600000); expect(pat.meDeben).toBe(60000)
  })

  it('metas: abonar y retirar mueven plata a su propia cuenta', async () => {
    await D.crearMeta({ nombre: 'Viaje a Cusco', emoji: '✈️', objetivo: 150000, fechaObjetivo: '2027-05-28' })
    let [m] = await D.listaMetas('2026-11-28')
    await D.moverMeta(m.id, { monto: 50000, cuentaId: await id('BCP'), fecha: '2026-11-28' })
    ;[m] = await D.listaMetas('2026-11-28')
    expect(m.ahorrado).toBe(50000); expect(m.porMes).toBeGreaterThan(0); expect(m.meses).toBe(6)
    await D.moverMeta(m.id, { monto: 10000, cuentaId: await id('BCP'), retirar: true, fecha: '2026-11-28' })
    expect((await D.listaMetas())[0].ahorrado).toBe(40000)
    expect((await D.patrimonio()).ahorro).toBe(40000)
    await expect(D.borrarMeta(m.id)).rejects.toThrow()
  })

  it('fijos: pendientes del mes y pagarlos crea el gasto', async () => {
    await D.guardarFijo({ nombre: 'Internet', tipo: 'gasto', monto: 8990, dia: 10, categoriaId: await cat('Servicios'), cuentaId: await id('BCP') })
    let [f] = await D.estadoFijos('2026-11')
    expect(f.pagado).toBe(false); expect(f.vence).toBe('2026-11-10')
    await D.pagarFijo(f.id, { monto: 8990, fecha: '2026-11-10', cuentaId: await id('BCP') })
    ;[f] = await D.estadoFijos('2026-11')
    expect(f.pagado).toBe(true)
    expect((await D.estadoFijos('2026-12'))[0].pagado).toBe(false)
  })

  it('presupuestos, avisos y "puedes gastar hoy"', async () => {
    await D.ponerPresupuesto(await cat('Comida'), 2000)
    await D.guardarMovimiento({ tipo: 'gasto', monto: 900, fecha: '2026-11-25', cuentaId: await id('Efectivo'), categoriaId: await cat('Comida') })
    const [p] = await D.presupuestos('2026-11')
    expect(p.gastado).toBe(2150)
    const av = await D.avisos('2026-11-28')
    expect(av.some((a) => a.titulo.includes('te pasaste del presupuesto'))).toBe(true)
    await D.ponerPresupuesto(await cat('Comida'), 10000)
    const ph = await D.puedesGastarHoy('2026-11-28')
    expect(ph.base).toBe('presupuesto'); expect(ph.dias).toBe(3); expect(ph.porDia).toBe(Math.floor((10000 - 2150) / 3))
    await D.guardarCuenta({ id: await id('Visa BCP'), nombre: 'Visa BCP', tipo: 'tarjeta', linea: 100000, diaCorte: 20, diaPago: 30 })
    const av2 = await D.avisos('2026-11-28')
    expect(av2.some((a) => a.titulo.includes('Paga tu Visa BCP en 2 días'))).toBe(true)
    expect((await D.proximos(14, '2026-11-28')).some((x) => x.tipo === 'tarjeta')).toBe(true)
  })

  it('consejos del mes', async () => {
    const c = await D.consejos('2026-11')
    expect(c.find((x) => x.id === 'ahorro')!.tono).toBe('bien')
    expect(c.some((x) => x.id === 'emergencia')).toBe(true)
  })

  it('CSV y respaldo', async () => {
    const csv = await D.csvMovimientos('2026-11-01', '2026-11-30')
    expect(csv).toContain('Fecha;Tipo;Categoría'); expect(csv).toContain('-12,50')
    const antes = await D.patrimonio()
    await D.importarRespaldo(JSON.parse(JSON.stringify(await D.exportarRespaldo())))
    expect(await D.patrimonio()).toEqual(antes)
  })
})

describe('Entender frases', () => {
  const datos = {
    categorias: D.CATEGORIAS_BASE.map((c, i) => ({ id: `c${i}`, ...c })),
    cuentas: [{ id: 'ef', nombre: 'Efectivo', tipo: 'efectivo' }, { id: 'ya', nombre: 'Yape', tipo: 'billetera' }, { id: 'bcp', nombre: 'BCP', tipo: 'banco' }, { id: 'ib', nombre: 'Interbank sueldo', tipo: 'banco' }, { id: 'vi', nombre: 'Visa', tipo: 'tarjeta' }],
    personas: [{ id: 'm', nombre: 'Miguel' }, { id: 'y', nombre: 'Yanely' }],
  }
  const cat = (n: string) => `c${D.CATEGORIAS_BASE.findIndex((c) => c.nombre === n)}`
  it.each([
    ['gasté 12.50 en menú con yape', { tipo: 'gasto', monto: 1250, categoriaId: cat('Comida'), cuentaId: 'ya' }],
    ['3,50 de pasaje en efectivo', { tipo: 'gasto', monto: 350, categoriaId: cat('Transporte'), cuentaId: 'ef' }],
    ['me pagaron 1,500 de sueldo al interbank', { tipo: 'ingreso', monto: 150000, categoriaId: cat('Sueldo'), cuentaId: 'ib' }],
    ['pagué la luz 86.20 con el bcp', { tipo: 'gasto', monto: 8620, categoriaId: cat('Servicios'), cuentaId: 'bcp' }],
    ['pasé 200 del bcp a yape', { tipo: 'traspaso', monto: 20000, cuentaId: 'bcp', cuentaDestinoId: 'ya' }],
    ['cincuenta y cinco soles en el mercado', { tipo: 'gasto', monto: 5500, categoriaId: cat('Mercado') }],
    ['compré zapatillas con la tarjeta 1.2k', { tipo: 'gasto', monto: 120000, categoriaId: cat('Ropa y cuidado'), cuentaId: 'vi' }],
    ['Yanely gastó 40 en farmacia', { tipo: 'gasto', monto: 4000, categoriaId: cat('Salud'), personaId: 'y' }],
  ])('%s', (frase, esperado) => {
    expect(interpretar(frase, datos, '2026-11-28')).toMatchObject(esperado)
  })
  it('entiende "ayer"', () => {
    expect(interpretar('ayer 10 de taxi', datos, '2026-11-28').fecha).toBe('2026-11-27')
  })
  it('deja una nota legible', () => {
    expect(interpretar('gasté 12.50 en menú con yape', datos).nota).toBe('Menú')
    expect(interpretar('Yanely gastó 40 en farmacia del centro', datos).nota).toBe('Farmacia centro')
  })
})
