/** Iconos de trazo (24×24). Un solo componente para mantener el mismo grosor en toda la app. */
const P: Record<string, string> = {
  inicio: 'M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8',
  cobros: 'M3 7h18v12H3zM3 11h18M7 15.5h4',
  espacios: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6',
  inquilinos: 'M16 19c0-2.8-1.8-4.5-4-4.5S8 16.2 8 19M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18.5 17.5c0-1.9-.9-3.1-2.2-3.6M16.5 6.2a2.6 2.6 0 0 1 0 5M5.5 17.5c0-1.9.9-3.1 2.2-3.6M7.5 6.2a2.6 2.6 0 0 0 0 5',
  gastos: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5',
  mas: 'M5 12h.01M12 12h.01M19 12h.01',
  mas2: 'M12 5v14M5 12h14',
  whatsapp: 'M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20ZM9 9.2c0 3 2.8 5.8 5.8 5.8l1.2-1.2-1.8-1-1 .7c-1-.4-2-1.4-2.4-2.4l.7-1-1-1.8L9 9.2Z',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z',
  izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7',
  cerrar: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17 19 7',
  agua: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z',
  luz: 'M13 3 5 13h6l-1 8 8-10h-6l1-8Z',
  internet: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 15.8a5 5 0 0 1 6.8 0M12 19h.01',
  recibo: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6',
  contrato: 'M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h4',
  editar: 'M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4',
  borrar: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  candado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  respaldo: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14',
  restaurar: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19h14',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4',
  orbita: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM3 12c0-2 4-4 9-4s9 2 9 4-4 4-9 4-9-2-9-4Z',
  imprimir: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  alerta: 'M12 4 2.5 20h19L12 4ZM12 10v4.5M12 17.5h.01',
}
export type NombreIcono = keyof typeof P
export function Icono({ n, size = 22, className, grueso = 1.9 }: { n: NombreIcono; size?: number; className?: string; grueso?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={grueso}
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={P[n]} />
    </svg>
  )
}
