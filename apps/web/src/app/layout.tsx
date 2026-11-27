import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? 'http://localhost:3000'),
  title: { default: 'MiÓrbita — Muchas apps que te ayudan, en una sola', template: '%s — MiÓrbita' },
  description: 'Finanzas, alquileres, ventas y familia, más las apps que vienen. Cada una con su plan, todas con una sola cuenta.',
  icons: { icon: '/favicon.svg' },
  openGraph: { siteName: 'MiÓrbita', locale: 'es_PE', type: 'website' },
}

export const viewport: Viewport = { themeColor: '#090918', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>{children}</body>
    </html>
  )
}
