'use client'
import { useActionState } from 'react'
import { sendCode, type FormState } from '../actions'
import { Alert, Frame, Submit } from '@/components/cuenta/Frame'

type Chosen = { name: string; color: string; plan: string }

export function EmailForm({ chosen, pick }: { chosen: Chosen[]; pick: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendCode, undefined)
  return (
    <Frame mood={state?.error ? 'preocupado' : 'feliz'} say={state?.error ? 'Casi, revisemos eso.' : 'Hola, entra con tu correo.'}
      sub="Sin contraseñas que olvidar: te mandamos un código de 6 números." step={{ n: 1, of: 3 }}>
      <form action={action} className="flex flex-col gap-5" noValidate>
        <div>
          <h1 className="font-display text-4xl font-bold tracking-[-.03em]">Entrar o crear cuenta</h1>
          <p className="mt-2 text-muted">Es lo mismo: si es tu primera vez, la cuenta se crea sola.</p>
        </div>

        {chosen.length > 0 && (
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/5">
            <p className="text-sm font-bold text-muted">Vas a empezar con</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {chosen.map((c) => (
                <li key={c.name} className="flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-sm font-semibold">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.name} · {c.plan}
                </li>
              ))}
            </ul>
          </div>
        )}

        <label className="flex flex-col gap-2">
          <span className="text-base font-bold">Tu correo</span>
          <input name="email" type="email" inputMode="email" autoComplete="email" required autoFocus
            defaultValue={state?.email} placeholder="nombre@correo.com" aria-invalid={!!state?.error}
            aria-describedby={state?.error ? 'email-error' : undefined}
            className="rounded-2xl border-2 border-line bg-white px-4 py-4 text-lg outline-none transition-colors placeholder:text-muted/60 focus:border-orbi aria-[invalid=true]:border-[#e05252]" />
        </label>
        <input type="hidden" name="pick" value={pick} />
        {state?.error && <div id="email-error"><Alert>{state.error}</Alert></div>}
        <Submit pending={pending}>{pending ? 'Enviando código…' : 'Enviarme el código'}</Submit>

        <p className="text-sm text-muted">
          Pronto también podrás entrar con WhatsApp. Al continuar aceptas los <a className="font-semibold text-ink underline" href="/terminos">términos</a> y
          la <a className="font-semibold text-ink underline" href="/privacidad">política de privacidad</a>.
        </p>
      </form>
    </Frame>
  )
}
