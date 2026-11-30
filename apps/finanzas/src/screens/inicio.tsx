import { Boton, Icono, Orbi, SelectorMes, fechaCorta, fechaLarga, hoy, nombreMes, periodoActual, soles } from '@miorbita/ui'
import * as D from '../db/datos'
import { ir, useDatos } from '../lib/app'
import { useAnotar } from '../components/anotar'
import { Barra, Caja, FilaMov, Subtitulo, TarjetaAviso, VerTodo } from '../components/piezas'

export function Inicio({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  const anotar = useAnotar()
  const { datos: perfil } = useDatos(() => D.obtenerPerfil(), [])
  const { datos: pat } = useDatos(() => D.patrimonio(), [])
  const { datos: mes } = useDatos(() => D.resumenMes(periodo), [periodo])
  const { datos: hoyPuede } = useDatos(() => D.puedesGastarHoy(), [])
  const { datos: avisos } = useDatos(() => D.avisos(), [])
  const { datos: prox } = useDatos(() => D.proximos(14), [])
  const { datos: cats } = useDatos(() => D.gastoPorCategoria(periodo), [periodo])
  const { datos: ultimos } = useDatos(() => D.ultimosMovimientos(6), [])
  const esActual = periodo === periodoActual()
  const hora = new Date().getHours()
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'
  const topCats = (cats ?? []).slice(0, 5)
  const maxCat = Math.max(1, ...topCats.map((c) => c.monto))

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold text-muted">{saludo}{perfil ? `, ${perfil.nombre.split(' ')[0]}` : ''}</p>
          <h1 className="font-display text-[clamp(28px,4vw,40px)] font-bold leading-none tracking-[-.03em]">Tu plata hoy</h1>
        </div>
        <SelectorMes periodo={periodo} cambiar={setPeriodo} />
      </header>

      {/* Patrimonio */}
      <section className="hero-fin relative overflow-hidden rounded-[32px] p-6 text-white sm:p-8">
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-[15px] font-semibold text-white/80">Disponible para usar</p>
            <p className="num mt-1 font-display text-[clamp(38px,6vw,60px)] font-bold leading-none tracking-tight">{pat ? soles(pat.disponible) : '…'}</p>
            <p className="mt-2 text-[14px] text-white/80">En efectivo, Yape/Plin y bancos.</p>
          </div>
          <div className="hidden sm:block"><Orbi size={84} animo={(mes?.balance ?? 0) >= 0 ? 'feliz' : 'preocupado'} /></div>
        </div>
        {pat && (
          <dl className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Ahorrado', pat.ahorro, 'metas'], ['Debes en tarjetas', pat.tarjetas, 'cuentas'], ['Te deben', pat.meDeben, 'prestamos'], ['Lo que vales', pat.neto, 'cuentas']].map(([t, v, r]) => (
              <button key={t as string} onClick={() => ir(r as 'metas')} className="rounded-2xl bg-white/12 px-3 py-2.5 text-left backdrop-blur-sm hover:bg-white/20">
                <dt className="text-[12px] font-semibold text-white/75">{t}</dt>
                <dd className="num font-display text-lg font-bold">{soles(v as number)}</dd>
              </button>
            ))}
          </dl>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-5">
          {/* Mes */}
          <Caja>
            <Subtitulo accion={<VerTodo a="reportes" texto="Ver reporte" />}>{esActual ? 'Este mes' : nombreMes(periodo, true)}</Subtitulo>
            <div className="grid grid-cols-3 gap-3">
              <div><p className="text-[13px] font-semibold text-muted">Entró</p><b className="num whitespace-nowrap font-display text-[17px] sm:text-xl text-ok">{soles(mes?.ingresos ?? 0)}</b></div>
              <div><p className="text-[13px] font-semibold text-muted">Salió</p><b className="num whitespace-nowrap font-display text-[17px] sm:text-xl">{soles(mes?.gastos ?? 0)}</b></div>
              <div><p className="text-[13px] font-semibold text-muted">Te queda</p><b className={`num whitespace-nowrap font-display text-[17px] sm:text-xl ${(mes?.balance ?? 0) < 0 ? 'text-bad' : 'text-app-ink'}`}>{soles(mes?.balance ?? 0)}</b></div>
            </div>
            {esActual && hoyPuede && (
              <div className="mt-5 flex items-center gap-4 rounded-2xl bg-app-tint p-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-app text-white"><Icono n="billetera" size={24} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-app-ink">Hoy puedes gastar</p>
                  <p className="num font-display text-2xl font-bold">{soles(hoyPuede.porDia)}</p>
                  <p className="text-[13px] text-app-ink/80">{hoyPuede.queda > 0
                    ? `Te quedan ${soles(hoyPuede.queda)} para ${hoyPuede.dias} días${hoyPuede.base === 'presupuesto' ? ' según tu presupuesto' : ', ya descontando tus pagos fijos'}.`
                    : hoyPuede.base === 'ingresos' ? 'Anota tus ingresos del mes para calcularlo.' : 'Ya usaste todo tu presupuesto del mes.'}</p>
                </div>
              </div>
            )}
          </Caja>

          {/* En qué se va */}
          <Caja>
            <Subtitulo accion={<VerTodo a="presupuesto" texto="Presupuesto" />}>¿En qué se va tu plata?</Subtitulo>
            {topCats.length ? (
              <ul className="flex flex-col gap-3.5">
                {topCats.map((c) => (
                  <li key={c.id ?? c.nombre}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[15px]">
                      <span className="truncate font-semibold"><span aria-hidden>{c.emoji}</span> {c.nombre}</span>
                      <span className="num shrink-0 font-bold">{soles(c.monto)}{c.presupuesto ? <span className="font-medium text-muted"> / {soles(c.presupuesto)}</span> : null}</span>
                    </div>
                    <Barra valor={c.monto} total={c.presupuesto ?? maxCat} etiqueta={`Gasto en ${c.nombre}`} neutro={!c.presupuesto} />
                  </li>
                ))}
              </ul>
            ) : <p className="text-[15px] text-muted">Aún no hay gastos {esActual ? 'este mes' : 'en ese mes'}. Toca <b>Anotar</b> cuando gastes algo.</p>}
          </Caja>

          {/* Últimos */}
          <Caja>
            <Subtitulo accion={<VerTodo a="movimientos" />}>Lo último</Subtitulo>
            {ultimos?.length ? <ul className="-my-1 divide-y divide-line">{ultimos.map((m) => <FilaMov key={m.id} m={m} conFecha />)}</ul> : (
              <div className="flex flex-col items-start gap-3">
                <p className="text-[15px] text-muted">Aquí verás tus gastos e ingresos. Prueba escribir «gasté 12 en menú».</p>
                <Boton variante="secundario" icono="mas2" onClick={() => anotar()}>Anotar el primero</Boton>
              </div>
            )}
          </Caja>
        </div>

        <div className="flex flex-col gap-5">
          {!!avisos?.length && (
            <section aria-label="Avisos">
              <Subtitulo>Ojo con esto</Subtitulo>
              <ul className="flex flex-col gap-2">{avisos.slice(0, 4).map((a) => <TarjetaAviso key={a.id} a={a} />)}</ul>
            </section>
          )}
          <Caja>
            <Subtitulo accion={<VerTodo a="fijos" texto="Fijos" />}>Próximos 14 días</Subtitulo>
            {prox?.length ? (
              <ul className="flex flex-col gap-1">
                {prox.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2">
                    <span className={`w-14 shrink-0 rounded-xl py-1 text-center text-[12px] font-bold ${p.fecha < hoy() ? 'bg-bad-tint text-bad' : 'bg-paper text-muted'}`}>{p.fecha === hoy() ? 'Hoy' : fechaCorta(p.fecha)}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{p.titulo}</span>
                    <b className={`num text-[15px] ${p.entra ? 'text-ok' : ''}`}>{p.entra ? '+' : ''}{soles(p.monto)}</b>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[15px] text-muted">Nada por pagar en estos días. Agrega tus <button className="font-bold text-app-ink underline" onClick={() => ir('fijos')}>pagos fijos</button> (luz, internet, alquiler) y te avisamos.</p>}
          </Caja>
          <Caja className="bg-paper">
            <p className="text-[14px] text-muted">Hoy es {fechaLarga(hoy())}. Tus datos se guardan solo en este equipo y funcionan sin internet.</p>
          </Caja>
        </div>
      </div>
    </div>
  )
}
