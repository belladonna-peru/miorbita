import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Privacidad' }

export default function Page() {
  return (
    <>
      <h1>Política de privacidad</h1>
      <p><b>Versión preliminar.</b> Este texto se completará con asesoría legal antes del lanzamiento público, conforme a la Ley N.º 29733 de Protección de Datos Personales.</p>
      <h2>Qué guardamos</h2>
      <p>Tu correo, tu nombre y las apps que activas. Los códigos de acceso se guardan cifrados y vencen en 10 minutos.</p>
      <h2>Para qué</h2>
      <p>Solo para darte acceso a tu cuenta y a las apps que elegiste. No vendemos tus datos.</p>
      <h2>Tus derechos</h2>
      <p>Puedes pedir ver, corregir o borrar tus datos escribiendo a privacidad@miorbita.com.</p>
    </>
  )
}
