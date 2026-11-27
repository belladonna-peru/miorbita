import type { AppId } from './content'

/** Una pantalla de ejemplo dentro del celular: se dibuja a partir de estos datos. */
export interface Screen {
  tab: string
  title: string
  kpis?: [string, string][]
  bars?: number[]
  progress?: [string, number][]
  list?: { l: string; s?: string; r: string; tone?: 'ok' | 'warn' | 'bad' | 'muted' }[]
  note?: string
}

export interface Feature { t: string; s: string; icon: string; plan?: string }

export interface AppDetail {
  id: AppId
  hero: { title: string; lead: string }
  screens: Screen[]
  features: Feature[]
  steps: [string, string][]
  faq: [string, string][]
}

const I = {
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5v.01',
  wallet: 'M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M16 14h2',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  hand: 'M7 11V6a2 2 0 0 1 4 0v5M11 10V4a2 2 0 0 1 4 0v6M15 10V6a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7H11a6 6 0 0 1-5-3l-3-5a2 2 0 0 1 3-2l1 2',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12v.01',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5v.01',
  doc: 'M6 2h9l4 4v16H6zM14 2v5h5M9 12h7M9 16h7',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  id: 'M3 5h18v14H3zM8 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 16a3 3 0 0 1 6 0M14 9h4M14 13h4',
  chat: 'M4 5h16v11H9l-5 4z',
  drop: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  door: 'M6 21V3h12v18M14 12v.01M3 21h18',
  bed: 'M3 18V8M3 14h18v4M21 18v-6a3 3 0 0 0-3-3h-7v5',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  store: 'M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  pin: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  sos: 'M12 9v4M12 17v.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  battery: 'M3 8h15v8H3zM21 11v2M6 11v2',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
}

export const APP_DETAILS: Record<AppId, AppDetail> = {
  fin: {
    id: 'fin',
    hero: { title: 'Tu plata,\nsin misterio.', lead: 'Anota en dos toques o con tu voz. Orbi suma, ordena y te avisa antes de cada pago.' },
    screens: [
      { tab: 'Movimientos', title: 'Noviembre', kpis: [['Ingresos', 'S/ 3,200'], ['Gastos', 'S/ 2,145']], bars: [40, 62, 35, 80, 55, 48, 70], list: [{ l: 'Mercado', s: 'Comida · efectivo', r: '− S/ 48.50' }, { l: 'Yape de Carlos', s: 'Cuota 2 de 4', r: '+ S/ 225', tone: 'ok' }, { l: 'Luz', s: 'Servicios · BCP', r: '− S/ 86.20' }] },
      { tab: 'Tarjetas', title: 'BCP Visa •••• 4417', kpis: [['Usado', 'S/ 1,830'], ['Línea', 'S/ 5,000']], progress: [['Del ciclo', 37]], list: [{ l: 'Fecha de corte', r: 'Día 20' }, { l: 'Pagar antes del', r: '15 dic', tone: 'warn' }, { l: 'Cuotas pendientes', r: '3' }], note: 'Orbi te avisa por WhatsApp 3 días antes.' },
      { tab: 'Préstamos', title: 'Quién debe a quién', list: [{ l: 'Carlos te debe', s: 'Cuota 3 de 4 · 30 nov', r: 'S/ 450', tone: 'ok' }, { l: 'Ana te debe', s: 'Sin fecha', r: 'S/ 200', tone: 'muted' }, { l: 'Préstamo banco', s: 'Cuota S/ 150 · 5 dic', r: 'S/ 1,200', tone: 'bad' }], note: 'Un toque y Orbi le recuerda a Carlos, con amabilidad.' },
      { tab: 'Metas', title: 'Tus metas', progress: [['Viaje a Cusco', 62], ['Fondo de emergencia', 35], ['Laptop', 80]], note: 'Vas S/ 120 por delante este mes.' },
      { tab: 'Reportes', title: 'A dónde fue tu plata', bars: [100, 77, 69, 50, 50], list: [{ l: 'Comida', r: 'S/ 620' }, { l: 'Servicios', r: 'S/ 480' }, { l: 'Compras', r: 'S/ 425' }] },
    ],
    features: [
      { t: 'Registro por voz', s: '“Gasté 12 en menú” y queda anotado.', icon: I.mic, plan: 'Personal' },
      { t: 'Foto del ticket', s: 'Toma la foto y Orbi lee el monto.', icon: I.camera, plan: 'Personal' },
      { t: 'Categorías automáticas', s: 'Comida, pasajes, servicios… sin pensarlo.', icon: I.tag },
      { t: 'Efectivo, Yape y banco', s: 'Todas tus cuentas en un solo saldo.', icon: I.wallet },
      { t: 'Tarjetas con fechas', s: 'Corte, pago y cuotas a la vista.', icon: I.card },
      { t: 'Préstamos con cuotas', s: 'Lo que prestas y lo que debes.', icon: I.hand, plan: 'Personal' },
      { t: 'Metas de ahorro', s: 'Para el viaje, la laptop o emergencias.', icon: I.target },
      { t: 'Sin internet', s: 'Anota en el micro y se sincroniza luego.', icon: I.wifi },
      { t: 'Reporte anual', s: 'Listo para tu declaración de renta.', icon: I.doc, plan: 'Anual' },
      { t: 'Presupuesto en familia', s: 'Hasta 5 personas en un mismo hogar.', icon: I.users, plan: 'Hogar' },
    ],
    steps: [['Crea tu cuenta', 'Con tu número de celular y un código por WhatsApp.'], ['Anota tu primer gasto', 'Por voz, con foto o en dos toques.'], ['Mira tu mes claro', 'Orbi te dice a dónde va tu plata y qué viene.']],
    faq: [
      ['¿Necesito cuenta bancaria?', 'No. Puedes llevar solo efectivo, Yape o Plin. El banco es opcional.'],
      ['¿Orbi mueve mi dinero?', 'No. Orbi solo registra y te avisa; nunca hace pagos ni pide tus claves.'],
      ['¿Puedo compartirlo con mi pareja?', 'Sí, con el plan Hogar comparten presupuesto y metas hasta 5 personas.'],
      ['¿Funciona sin internet?', 'Sí. Guarda lo que anotas y lo sincroniza cuando vuelve la señal.'],
    ],
  },
  ren: {
    id: 'ren',
    hero: { title: 'Alquila\ntranquilo.', lead: 'Sabes quién vive en cada espacio, quién pagó y quién no. Orbi cobra con amabilidad por WhatsApp.' },
    screens: [
      { tab: 'Espacios', title: 'Casa 1 y Casa 2', kpis: [['Ocupados', '4 de 5'], ['Por cobrar', 'S/ 1,370']], list: [{ l: 'Cuarto 3', s: 'Rosa Quispe', r: 'Pagado', tone: 'ok' }, { l: 'Cuarto 4', s: 'Jorge Huamán', r: 'Pendiente', tone: 'warn' }, { l: 'Depto A', s: 'Lucía Mendoza', r: 'Atrasado', tone: 'bad' }] },
      { tab: 'Inquilinos', title: 'Lucía Mendoza', list: [{ l: 'DNI', r: 'Verificado', tone: 'ok' }, { l: 'Contacto de emergencia', r: 'Hermano' }, { l: 'Entrada', r: '15 mar 2026' }, { l: 'Garantía', r: '1 mes' }], note: 'Historial de pagos, reclamos y acuerdos en una línea de tiempo.' },
      { tab: 'Cobros', title: 'Avisos de este mes', list: [{ l: 'Recordatorio a Jorge', s: '3 días antes', r: 'Enviado', tone: 'ok' }, { l: 'Recibo a Rosa', s: 'Al pagar', r: 'Enviado', tone: 'ok' }, { l: 'Aviso de atraso a Lucía', s: 'Mensaje amable', r: 'Hoy', tone: 'warn' }] },
      { tab: 'Agua y luz', title: 'Agua de noviembre', kpis: [['Consumo', '18 m³'], ['Por cuarto', 'S/ 23']], progress: [['Cuarto 3', 25], ['Cuarto 4', 25], ['Depto A', 50]], note: 'Ingresas la lectura del medidor y Orbi reparte.' },
      { tab: 'Hospedaje', title: '30 nov – 6 dic', kpis: [['Ocupación', '57%'], ['Check-in hoy', '2']], bars: [70, 45, 60, 90, 85, 100, 30], list: [{ l: 'Cuarto 1', s: 'Ana R. · 3 noches', r: 'Llega hoy', tone: 'warn' }, { l: 'Cuarto 3', s: 'Limpiar antes de 2 p. m.', r: 'Pendiente', tone: 'muted' }] },
    ],
    features: [
      { t: 'Ficha de cada inquilino', s: 'DNI, contacto de emergencia e historial.', icon: I.id },
      { t: 'Avisos por WhatsApp', s: 'Recordatorios y recibos en la fecha exacta.', icon: I.chat, plan: 'Propietario' },
      { t: 'Recibos automáticos', s: 'En PDF, apenas te pagan.', icon: I.doc },
      { t: 'Agua y luz por medidor', s: 'Lecturas y reparto sin discusiones.', icon: I.drop, plan: 'Propietario' },
      { t: 'Contratos en PDF', s: 'Con los datos ya llenos, listos para firmar.', icon: I.doc, plan: 'Propietario' },
      { t: 'Garantías', s: 'Lo recibido, lo descontado y lo devuelto.', icon: I.shield },
      { t: 'Portal del inquilino', s: 'Ve lo que debe y sube su voucher.', icon: I.door, plan: 'Inmobiliario' },
      { t: 'Modo Hospedaje', s: 'Cobra por noche con calendario.', icon: I.bed, plan: 'Inmobiliario' },
      { t: 'Administrador y cobrador', s: 'Varios usuarios con permisos.', icon: I.users, plan: 'Inmobiliario' },
      { t: 'Ingresos del año', s: 'Lo cobrado por espacio y por mes.', icon: I.chart },
    ],
    steps: [['Registra tus espacios', 'Casa, piso, cuarto, departamento o local.'], ['Agrega a tus inquilinos', 'Con su ficha y su fecha de pago.'], ['Orbi cobra por ti', 'Avisa, recibe el voucher y envía el recibo.']],
    faq: [
      ['¿El contrato tiene validez?', 'Orbi genera el PDF con los datos de ambos. Para un desalojo notarial necesitas legalizar las firmas ante notario.'],
      ['¿Los mensajes son agresivos?', 'No. Las plantillas son amables y respetuosas; tú decides el tono.'],
      ['¿Sirve para hospedaje por noche?', 'Sí, con el plan Inmobiliario activas el modo Hospedaje con calendario.'],
      ['¿Necesito el permiso del inquilino para guardar su DNI?', 'Sí. Orbi pide su consentimiento antes de guardar sus datos.'],
    ],
  },
  com: {
    id: 'com',
    hero: { title: 'Tu negocio,\nvisible.', lead: 'Un panel donde ves todo tu negocio y un catálogo web donde tus clientes te compran. Elige tu rubro y queda listo.' },
    screens: [
      { tab: 'Caja', title: 'Hoy', kpis: [['Ventas', 'S/ 1,284'], ['Tickets', '46']], bars: [20, 35, 80, 95, 60, 40, 70], list: [{ l: 'Yape', r: 'S/ 640' }, { l: 'Efectivo', r: 'S/ 512' }, { l: 'Tarjeta', r: 'S/ 132' }] },
      { tab: 'Pedidos', title: 'Pedidos online', list: [{ l: '#128 · Rosa', s: '3 productos · delivery', r: 'Nuevo', tone: 'warn' }, { l: '#127 · Diego', s: 'Recojo en tienda', r: 'Listo', tone: 'ok' }, { l: '#126 · Carmen', s: 'Por mayor', r: 'Enviado', tone: 'muted' }] },
      { tab: 'Inventario', title: 'Stock', list: [{ l: 'Arroz 5 kg', r: 'Quedan 4', tone: 'bad' }, { l: 'Base líquida 03', r: 'Quedan 12', tone: 'warn' }, { l: 'Aceite 1 L', r: 'Quedan 30', tone: 'ok' }], note: 'Orbi te avisa antes de que se acabe.' },
      { tab: 'Clientes', title: 'Fiado y clientes', kpis: [['Fiado', 'S/ 340'], ['Clientes', '214']], list: [{ l: 'Don Pepe', s: 'Desde el 10 nov', r: 'S/ 45', tone: 'warn' }, { l: 'Sra. Elena', s: 'Mayorista', r: 'Al día', tone: 'ok' }] },
      { tab: 'Tu web', title: 'tunegocio.miorbita.com', kpis: [['Visitas', '1,240'], ['Pedidos', '18']], bars: [30, 45, 40, 70, 65, 90, 100], note: 'Tu dirección lista al crear tu negocio. Si tienes dominio propio, lo conectas.' },
    ],
    features: [
      { t: 'Panel según tu rubro', s: 'Cosméticos, restaurante, bodega, barbería o pet shop.', icon: I.store },
      { t: 'Tu propia web', s: 'tunegocio.miorbita.com al instante, con tus colores.', icon: I.globe },
      { t: 'Pedidos en un solo lugar', s: 'Web y WhatsApp, en orden.', icon: I.bag, plan: 'Negocio' },
      { t: 'Inventario con alertas', s: 'Sabes qué se acaba antes de que pase.', icon: I.box },
      { t: 'Fiado con aviso', s: 'Lo que te deben, con recordatorio amable.', icon: I.hand },
      { t: 'Por mayor y menor', s: 'Escalas de precio por cantidad.', icon: I.tag, plan: 'Negocio' },
      { t: 'Boletas y facturas', s: 'Electrónicas, cuando te las pidan.', icon: I.doc, plan: 'Empresa' },
      { t: 'Varias sedes', s: 'Inventario central y por tienda.', icon: I.store, plan: 'Empresa' },
      { t: 'Equipo con roles', s: 'Cajero, almacén, administrador.', icon: I.users, plan: 'Negocio' },
      { t: 'Horas pico', s: 'Cuándo vendes más, para tener stock.', icon: I.clock },
    ],
    steps: [['Elige tu rubro', 'El panel se arma con lo que tu negocio usa.'], ['Sube tus productos', 'Con foto y precio; por mayor si quieres.'], ['Comparte tu web', 'Por WhatsApp, redes o un QR en tu local.']],
    faq: [
      ['¿Necesito saber de páginas web?', 'No. Eliges tu rubro y un diseño; tu web queda lista.'],
      ['¿Necesito comprar un dominio?', 'No. Al crear tu negocio recibes tutienda.miorbita.com gratis. Si ya tienes tu propio dominio (por ejemplo tutienda.pe), lo conectas desde el plan Negocio.'],
      ['¿Emite boletas y facturas?', 'Sí, en el plan Empresa, conectado a facturación electrónica.'],
      ['¿Funciona en un celular básico?', 'Sí. El panel y la web son livianos y cargan con pocos datos.'],
    ],
  },
  fam: {
    id: 'fam',
    hero: { title: 'Cuida\nsin vigilar.', lead: 'Ves dónde están quienes más amas, siempre con su permiso. Te avisa cuando llegan.' },
    screens: [
      { tab: 'Mapa', title: 'Tu círculo', list: [{ l: 'Sofía', s: 'En el Colegio desde 7:52', r: '64%', tone: 'ok' }, { l: 'Papá', s: 'A 12 min de Casa', r: '18%', tone: 'bad' }, { l: 'Abuela', s: 'Ubicación en pausa', r: 'Pausa', tone: 'muted' }] },
      { tab: 'Zonas', title: 'Zonas seguras', list: [{ l: 'Casa', s: 'Aviso al entrar y salir', r: 'Activa', tone: 'ok' }, { l: 'Colegio', s: 'Lun a vie', r: 'Activa', tone: 'ok' }, { l: 'Trabajo de papá', s: 'Solo al salir', r: 'Activa', tone: 'ok' }] },
      { tab: 'Avisos', title: 'Hoy', list: [{ l: 'Sofía llegó al Colegio', r: '7:52', tone: 'ok' }, { l: 'Papá: batería baja', r: '18:10', tone: 'warn' }, { l: 'Abuela llegó a Casa', r: '18:40', tone: 'ok' }] },
      { tab: 'SOS', title: 'Botón SOS', kpis: [['Contactos', '4'], ['Precio', 'Gratis']], note: 'Un toque envía tu ubicación en vivo a todo tu círculo, por push y WhatsApp.' },
      { tab: 'Mayores', title: 'Modo para mayores', list: [{ l: 'Botones grandes', r: 'Sí', tone: 'ok' }, { l: 'Check-in a las 8 p. m.', r: 'Activo', tone: 'ok' }, { l: 'Texto en voz alta', r: 'Sí', tone: 'ok' }] },
    ],
    features: [
      { t: 'Ubicación con permiso', s: 'Cada persona acepta y sabe que comparte.', icon: I.pin },
      { t: 'Zonas seguras', s: 'Casa, colegio, trabajo.', icon: I.target },
      { t: 'Aviso de llegada', s: 'Te enteras sin tener que llamar.', icon: I.bell },
      { t: 'SOS gratis', s: 'Ubicación en vivo a todo el círculo.', icon: I.sos },
      { t: 'Batería baja', s: 'Aviso antes de que se apague.', icon: I.battery, plan: 'Familia' },
      { t: 'Historial del día', s: '7 días o 30 días según tu plan.', icon: I.history, plan: 'Familia' },
      { t: 'Pausar ubicación', s: 'Cualquier adulto puede pausar.', icon: I.pause },
      { t: 'Modo para mayores', s: 'Pantalla simple y botones grandes.', icon: I.heart, plan: 'Familia+' },
      { t: 'Check-in programado', s: '“¿Todo bien?” a la hora que elijas.', icon: I.clock, plan: 'Familia+' },
      { t: 'Varios círculos', s: 'Tu casa y la casa de tus padres.', icon: I.users, plan: 'Familia+' },
    ],
    steps: [['Crea tu círculo', 'Invita por enlace; cada uno acepta.'], ['Marca sus lugares', 'Casa, colegio, trabajo.'], ['Vive tranquilo', 'Orbi te avisa cuando llegan.']],
    faq: [
      ['¿Pueden rastrearme sin saberlo?', 'No. Siempre se ve que compartes, y cualquier adulto puede pausar o salir.'],
      ['¿Y los menores?', 'Su cuenta la crea y administra su papá, mamá o tutor.'],
      ['¿Gasta mucha batería?', 'Ajusta la frecuencia: más seguido en movimiento, menos cuando estás quieto.'],
      ['¿El SOS cuesta?', 'No. El botón SOS es gratis para siempre.'],
    ],
  },
}
