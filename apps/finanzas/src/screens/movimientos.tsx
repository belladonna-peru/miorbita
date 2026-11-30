import { useState } from 'react'
import { Boton, Entrada, Icono, Seleccion, SelectorMes, Titulo, Vacio, diasDelMes, fechaAmigable, guardarArchivo, soles } from '@miorbita/ui'
import * as D from '../db/datos'
import { useDatos } from '../lib/app'
import { useAnotar } from '../components/anotar'
import { Caja, FilaMov, porDia } from '../components/piezas'

export function Movimientos({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const anotar = useAnotar()
  const [tipo, setTipo] = useState('')
  const [cuentaId, setCuentaId] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [personaId, setPersonaId] = useState('')
  const [texto, setTexto] = useState('')
  const desde = `${periodo}-01`, hasta = `${periodo}-${String(diasDelMes(periodo)).padStart(2, '0')}`
  const { datos: movs } = useDatos(() => D.listaMovimientos({ desde, hasta, tipo: tipo || null, cuentaId: cuentaId || null, categoriaId: categoriaId || null, personaId: personaId || null, texto: texto.trim() || null }),
    [periodo, tipo, cuentaId, categoriaId, personaId, texto])
  const { datos: cuentas } = useDatos(() => D.listaCuentas(true), [])
  const { datos: cats } = useDatos(() => D.listaCategorias(), [])
  const { datos: personas } = useDatos(() => D.listaPersonas(), [])
  const grupos = porDia(movs ?? [])
  const ent = (movs ?? []).filter((m) => m.tipo === 'ingreso').reduce((s, m) => s + m.monto, 0)
  const sal = (movs ?? []).filter((m) => m.tipo === 'gasto').reduce((s, m) => s + m.monto, 0)
  const filtrando = !!(tipo || cuentaId || categoriaId || personaId || texto)

  const exportar = async () => guardarArchivo(`orbi-finanzas-${periodo}.csv`, await D.csvMovimientos(desde, hasta), 'text/csv')

  return (
    <div>
      <Titulo titulo="Movimientos" sub="Toca uno para corregirlo o borrarlo."
        accion={<div className="flex flex-wrap gap-2"><SelectorMes periodo={periodo} cambiar={setPeriodo} /><Boton variante="fantasma" icono="flecha_abajo" onClick={exportar}>Excel (CSV)</Boton></div>} />
      <Caja className="mb-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"><Icono n="buscar" size={18} /></span>
            <Entrada value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar nota…" aria-label="Buscar en las notas" className="pl-11" />
          </div>
          <Seleccion value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo">
            <option value="">Todo tipo</option><option value="gasto">Gastos</option><option value="ingreso">Ingresos</option><option value="traspaso">Entre cuentas</option>
          </Seleccion>
          <Seleccion value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} aria-label="Categoría">
            <option value="">Toda categoría</option>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.nombre}</option>)}
          </Seleccion>
          <Seleccion value={cuentaId} onChange={(e) => setCuentaId(e.target.value)} aria-label="Cuenta">
            <option value="">Toda cuenta</option>{(cuentas ?? []).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Seleccion>
          {(personas?.length ?? 0) > 1 ? (
            <Seleccion value={personaId} onChange={(e) => setPersonaId(e.target.value)} aria-label="Persona">
              <option value="">Toda persona</option>{(personas ?? []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Seleccion>
          ) : <span className="hidden lg:block" />}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px]">
          <span>Entró <b className="num text-ok">{soles(ent)}</b></span>
          <span>Salió <b className="num">{soles(sal)}</b></span>
          <span className="text-muted">{movs?.length ?? 0} movimientos</span>
          {filtrando && <button className="font-bold text-app-ink underline" onClick={() => { setTipo(''); setCuentaId(''); setCategoriaId(''); setPersonaId(''); setTexto('') }}>Quitar filtros</button>}
        </div>
      </Caja>
      {movs && !movs.length ? (
        <Vacio icono="billetera" titulo={filtrando ? 'Nada con esos filtros' : 'Sin movimientos este mes'} texto={filtrando ? 'Prueba quitando algún filtro.' : 'Cada vez que gastes o te paguen, anótalo. Toma 3 segundos.'}
          accion={!filtrando && <Boton variante="secundario" icono="mas2" onClick={() => anotar()}>Anotar</Boton>} />
      ) : (
        <div className="flex flex-col gap-4">
          {grupos.map((g) => (
            <Caja key={g.fecha} className="!py-3">
              <div className="flex items-center justify-between border-b border-line pb-2 pt-1">
                <h2 className="text-[15px] font-bold">{fechaAmigable(g.fecha)}</h2>
                <span className={`num text-[14px] font-bold ${g.neto < 0 ? 'text-muted' : 'text-ok'}`}>{g.neto > 0 ? '+' : g.neto < 0 ? '−' : ''}{soles(Math.abs(g.neto))}</span>
              </div>
              <ul className="divide-y divide-line">{g.movs.map((m) => <FilaMov key={m.id} m={m} />)}</ul>
            </Caja>
          ))}
        </div>
      )}
    </div>
  )
}
