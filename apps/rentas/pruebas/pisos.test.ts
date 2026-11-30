import { describe, it, expect, beforeAll } from 'vitest'
import { abrirBase } from '../src/db/client'
import * as D from '../src/db/datos'

beforeAll(async () => { await abrirBase('memory://') })

describe('Propiedades por pisos e inquilinos con ficha completa', () => {
  it('propone nombres por piso', () => {
    expect(D.nombresSugeridos(2, 'cuarto', 1, 3)).toEqual(['Cuarto 201', 'Cuarto 202', 'Cuarto 203'])
    expect(D.nombresSugeridos(1, 'departamento', 4, 1)).toEqual(['Dpto. 104'])
  })

  it('crea la casa con sus pisos y cuartos (baño propio o compartido) de una vez', async () => {
    await D.crearPropiedadConEspacios({ nombre: 'Casa Chavín', tipo: 'casa', pisos: [
      { espacios: [{ nombre: 'Local 1', tipo: 'local', renta: 120000 }] },
      { espacios: [{ nombre: 'Cuarto 201', tipo: 'cuarto', bano: 'propio', renta: 45000 }, { nombre: 'Cuarto 202', tipo: 'cuarto', bano: 'compartido', renta: 35000 }] },
      { espacios: [{ nombre: 'Dpto. 301', tipo: 'departamento', bano: 'propio', renta: 90000 }] },
    ] })
    const [p] = await D.propiedadesConUnidades()
    expect(p.pisos).toBe(3)
    expect(p.unidades.map((u) => [u.nombre, u.piso, u.bano])).toEqual([
      ['Local 1', 1, null], ['Cuarto 201', 2, 'propio'], ['Cuarto 202', 2, 'compartido'], ['Dpto. 301', 3, 'propio'],
    ])
  })

  it('no acepta nombres repetidos ni vacíos', async () => {
    await expect(D.crearPropiedadConEspacios({ nombre: 'X', tipo: 'casa', pisos: [{ espacios: [{ nombre: 'A', tipo: 'cuarto', renta: 0 }, { nombre: 'a', tipo: 'cuarto', renta: 0 }] }] })).rejects.toThrow(/dos espacios/)
    await expect(D.crearPropiedadConEspacios({ nombre: 'X', tipo: 'casa', pisos: [{ espacios: [] }, { espacios: [{ nombre: ' ', tipo: 'cuarto', renta: 0 }] }] })).rejects.toThrow(/2\.° piso/)
  })

  it('agregar un espacio en un piso nuevo sube los pisos; no se puede quitar un piso con espacios', async () => {
    const [p] = await D.propiedadesConUnidades()
    await D.guardarUnidad({ propiedadId: p.id, nombre: 'Cuarto 401', tipo: 'cuarto', rentaSugerida: 30000, piso: 4, bano: 'compartido' })
    expect((await D.propiedadesConUnidades())[0].pisos).toBe(4)
    await expect(D.guardarPropiedad({ id: p.id, nombre: p.nombre, tipo: p.tipo, pisos: 2 })).rejects.toThrow(/piso/)
  })

  it('guarda la ficha completa del inquilino y el espacio libre muestra piso y baño', async () => {
    const libres = await D.unidadesLibres()
    const c201 = libres.find((u) => u.nombre === 'Cuarto 201')!
    expect([c201.piso, c201.bano]).toEqual([2, 'propio'])
    await D.crearContrato({ unidadId: c201.id, inicio: '2026-11-01', renta: 45000, garantia: 45000, diaPago: 1, garantiaPagada: true,
      inquilino: { nombre: 'Lucía Mendoza', tipoDocumento: 'ce', documento: '001234567', ocupacion: 'Enfermera', trabajo: 'Clínica San Pablo', ocupantes: 2,
        mascotas: 'Un gato', emergenciaNombre: 'Rosa Mendoza', emergenciaRelacion: 'Mamá', emergenciaCelular: '987654321' } })
    const [i] = (await D.listaInquilinos()).filter((x) => x.nombre === 'Lucía Mendoza')
    expect([i.tipo_documento, i.ocupantes, i.emergencia_relacion, i.piso, i.bano]).toEqual(['ce', 2, 'Mamá', 2, 'propio'])
    await D.guardarInquilino(i.id, { nombre: 'Lucía Mendoza Ríos', ocupantes: 3 })
    const [j] = (await D.listaInquilinos()).filter((x) => x.id === i.id)
    expect([j.nombre, j.ocupantes, j.ocupacion]).toEqual(['Lucía Mendoza Ríos', 3, 'Enfermera'])
  })
})
