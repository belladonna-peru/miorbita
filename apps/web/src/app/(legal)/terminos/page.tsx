import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Términos' }

export default function Page() {
  return (
    <>
      <h1>Términos de uso</h1>
      <p><b>Versión preliminar.</b> Los términos definitivos se publicarán antes del lanzamiento público.</p>
      <h2>Planes y pruebas</h2>
      <p>Cada app tiene un plan gratis. Los planes de pago incluyen 14 días de prueba; no se cobra nada sin tu confirmación.</p>
      <h2>Tu cuenta</h2>
      <p>Entras con un código enviado a tu correo. No compartas ese código con nadie.</p>
    </>
  )
}
