'use client'
import dynamic from 'next/dynamic'

// La landing usa WebGL, sensores y scroll suave: se monta solo en el navegador.
// Va en el layout del grupo (sitio) para que no se desmonte al cambiar de página y las transiciones sigan.
const App = dynamic(() => import('./App'), {
  ssr: false,
  loading: () => (
    <div className="mesh grid min-h-dvh place-items-center text-white" role="status">
      <span className="font-display text-2xl font-bold">MiÓrbita</span>
    </div>
  ),
})

export default function LandingClient() {
  return <App />
}
