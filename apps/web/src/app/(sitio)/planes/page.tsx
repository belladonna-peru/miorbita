import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Planes y precios', description: 'Cada app tiene su plan gratis y planes de pago por mes, trimestre o año.' }

export default function Page() {
  return <main><h1>Planes y precios</h1><p>Cada app tiene su plan gratis y planes de pago por mes, trimestre o año.</p></main>
}
