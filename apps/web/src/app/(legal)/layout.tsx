export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16 text-[17px] leading-relaxed [&_h1]:mb-6 [&_h1]:font-display [&_h1]:text-4xl [&_h1]:font-bold [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_p]:mb-3">
      <a href="/" className="mb-10 inline-block font-bold text-orbi">← MiÓrbita</a>
      {children}
    </main>
  )
}
