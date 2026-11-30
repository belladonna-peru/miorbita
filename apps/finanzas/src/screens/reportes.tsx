import { Boton, Orbi, SelectorMes, Titulo, diasDelMes, guardarArchivo, nombreMes, soles, solesCorto } from '@miorbita/ui'
import * as D from '../db/datos'
import { useDatos } from '../lib/app'
import { Barra, Caja, Subtitulo, TarjetaConsejo } from '../components/piezas'

export function Reportes({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const { datos: mes } = useDatos(() => D.resumenMes(periodo), [periodo])
  const { datos: consejos } = useDatos(() => D.consejos(periodo), [periodo])
  const { datos: cats } = useDatos(() => D.gastoPorCategoria(periodo), [periodo])
  const { datos: hist } = useDatos(() => D.historial(periodo, 6), [periodo])
  const { datos: personas } = useDatos(() => D.gastoPorPersona(periodo), [periodo])
  const max = Math.max(1, ...(hist ?? []).flatMap((h) => [h.ingresos, h.gastos]))
  const totalCat = (cats ?? []).reduce((s, c) => s + c.monto, 0)
  const ahorro = mes && mes.ingresos > 0 ? Math.round((mes.balance / mes.ingresos) * 100) : null
  const bien = (consejos ?? []).filter((c) => c.tono === 'bien').length
  const ojo = (consejos ?? []).filter((c) => c.tono === 'ojo').length

  const exportar = async () => guardarArchivo(`orbi-finanzas-${periodo}.csv`, await D.csvMovimientos(`${periodo}-01`, `${periodo}-${String(diasDelMes(periodo)).padStart(2, '0')}`), 'text/csv')

  return (
    <div>
      <Titulo titulo="¿Cómo te fue?" sub="Tu evaluación del mes, con consejos para mejorar."
        accion={<div className="flex flex-wrap gap-2"><SelectorMes periodo={periodo} cambiar={setPeriodo} /><Boton variante="fantasma" icono="flecha_abajo" onClick={exportar}>Excel (CSV)</Boton></div>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-5">
          <Caja>
            <div className="flex items-center gap-4">
              <Orbi size={72} animo={ojo > bien ? 'preocupado' : bien ? 'celebra' : 'feliz'} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-muted">{nombreMes(periodo, true)}</p>
                <p className="font-display text-2xl font-bold leading-tight">{!mes?.n ? 'Aún sin datos' : (mes.balance >= 0 ? `Te sobró ${soles(mes.balance)}` : `Gastaste ${soles(-mes.balance)} más de lo que entró`)}</p>
                {ahorro != null && <p className="text-[14px] text-muted">Ahorraste el {Math.max(0, ahorro)}% de lo que ganaste{ahorro >= 20 ? ' — ¡excelente!' : ahorro >= 10 ? ' — vas bien, la meta es 20%.' : '. Intenta llegar al 10–20%.'}</p>}
              </div>
            </div>
            {!!consejos?.length && <ul className="mt-5 flex flex-col gap-2">{consejos.map((c) => <TarjetaConsejo key={c.id} c={c} />)}</ul>}
          </Caja>

          <Caja>
            <Subtitulo>Últimos 6 meses</Subtitulo>
            <div className="flex h-48 items-end gap-2 sm:gap-4" role="img" aria-label={`Ingresos y gastos: ${(hist ?? []).map((h) => `${nombreMes(h.periodo)} entró ${soles(h.ingresos)} y salió ${soles(h.gastos)}`).join('; ')}`}>
              {(hist ?? []).map((h) => (
                <div key={h.periodo} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div className="w-1/2 max-w-6 rounded-t-lg bg-app" style={{ height: `${(h.ingresos / max) * 100}%` }} title={`Entró ${soles(h.ingresos)}`} />
                    <div className="w-1/2 max-w-6 rounded-t-lg bg-ink/70" style={{ height: `${(h.gastos / max) * 100}%` }} title={`Salió ${soles(h.gastos)}`} />
                  </div>
                  <span className={`text-[12px] font-semibold ${h.periodo === periodo ? 'text-ink' : 'text-muted'}`}>{nombreMes(h.periodo).slice(0, 3)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-4 text-[13px] text-muted"><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-app" />Entró</span><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-ink/70" />Salió</span></div>
          </Caja>
        </div>

        <div className="flex flex-col gap-5">
          <Caja>
            <Subtitulo>Gastos por categoría</Subtitulo>
            {cats?.length ? (
              <ul className="flex flex-col gap-3.5">
                {cats.map((c) => (
                  <li key={c.id ?? c.nombre}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[15px]">
                      <span className="truncate font-semibold"><span aria-hidden>{c.emoji}</span> {c.nombre} <span className="font-normal text-muted">· {c.n}</span></span>
                      <span className="num shrink-0"><b>{solesCorto(c.monto)}</b> <span className="text-muted">{Math.round((c.monto / Math.max(1, totalCat)) * 100)}%</span></span>
                    </div>
                    <Barra valor={c.monto} total={totalCat} etiqueta={`Parte de ${c.nombre}`} invertir />
                  </li>
                ))}
              </ul>
            ) : <p className="text-[15px] text-muted">Sin gastos en este mes.</p>}
          </Caja>
          {(personas?.length ?? 0) > 1 && (
            <Caja>
              <Subtitulo>¿Quién gastó?</Subtitulo>
              <ul className="flex flex-col gap-2">
                {personas!.map((p) => (
                  <li key={p.persona} className="flex items-center gap-3 text-[15px]">
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color }} /><span className="flex-1 font-semibold">{p.persona}</span><b className="num">{soles(p.monto)}</b>
                  </li>
                ))}
              </ul>
            </Caja>
          )}
        </div>
      </div>
    </div>
  )
}
