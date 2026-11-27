import LandingClient from '@/landing/LandingClient'

export default function SitioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LandingClient />
      {/* Texto para buscadores y lectores sin JavaScript; la landing lo reemplaza visualmente. */}
      <noscript>{children}</noscript>
    </>
  )
}
