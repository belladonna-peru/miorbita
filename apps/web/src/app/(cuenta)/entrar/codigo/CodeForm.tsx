'use client'
import { useActionState, useEffect, useRef, useState, useTransition } from 'react'
import { checkCode, resendCode, type FormState } from '../../actions'
import { Alert, Frame, Submit } from '@/components/cuenta/Frame'

const WAIT = 45

export function CodeForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(checkCode, undefined)
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [resent, setResent] = useState<FormState>()
  const [left, setLeft] = useState(WAIT)
  const [resending, startResend] = useTransition()
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  const form = useRef<HTMLFormElement>(null)
  const code = digits.join('')

  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  // Con un error, se limpian las casillas y vuelve el foco a la primera.
  useEffect(() => {
    if (state?.error) { setDigits(Array(6).fill('')); boxes.current[0]?.focus() }
  }, [state])

  const fill = (start: number, text: string) => {
    const nums = text.replace(/\D/g, '').slice(0, 6 - start).split('')
    if (!nums.length) return
    const next = [...digits]
    nums.forEach((d, i) => { next[start + i] = d })
    setDigits(next)
    const last = Math.min(start + nums.length, 5)
    boxes.current[last]?.focus()
    // Al completar los 6 números se envía solo (también al pegar el código del correo).
    if (next.every(Boolean)) requestAnimationFrame(() => form.current?.requestSubmit())
  }

  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault()
      const next = [...digits]; next[i - 1] = ''; setDigits(next); boxes.current[i - 1]?.focus()
    }
    if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus()
    if (e.key === 'ArrowRight' && i < 5) boxes.current[i + 1]?.focus()
  }

  const resend = () => startResend(async () => {
    const r = await resendCode(); setResent(r); if (!r?.error) setLeft(WAIT)
    setDigits(Array(6).fill('')); boxes.current[0]?.focus()
  })

  const err = state?.error ?? resent?.error
  return (
    <Frame mood={err ? 'preocupado' : pending ? 'sorpresa' : 'guino'} say={err ? 'Ups, intentemos otra vez.' : 'Revisa tu correo.'}
      sub={`Enviamos un código de 6 números a ${email}. Si no lo ves, mira en "Spam" o "Promociones".`} step={{ n: 2, of: 3 }}>
      <form ref={form} action={action} className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-[-.03em]">Escribe tu código</h1>
          <p className="mt-2 text-muted">Vence en 10 minutos. <a href="/entrar" className="font-semibold text-ink underline">Usar otro correo</a></p>
        </div>

        <fieldset>
          <legend className="sr-only">Código de 6 números</legend>
          <div className="grid grid-cols-6 gap-2 sm:gap-3">
            {digits.map((d, i) => (
              <input key={i} ref={(el) => { boxes.current[i] = el }} value={d} inputMode="numeric" pattern="[0-9]*"
                autoComplete={i === 0 ? 'one-time-code' : 'off'} autoFocus={i === 0} maxLength={i === 0 ? 6 : 1}
                aria-label={`Número ${i + 1} de 6`} aria-invalid={!!state?.error}
                onChange={(e) => { const v = e.target.value; if (!v) { const n = [...digits]; n[i] = ''; setDigits(n) } else fill(i, v) }}
                onPaste={(e) => { e.preventDefault(); fill(0, e.clipboardData.getData('text')) }}
                onKeyDown={(e) => onKey(i, e)} onFocus={(e) => e.target.select()}
                className="aspect-[4/5] w-full rounded-2xl border-2 border-line bg-white text-center font-display text-3xl font-bold outline-none transition-colors focus:border-orbi aria-[invalid=true]:border-[#e05252] sm:text-4xl" />
            ))}
          </div>
        </fieldset>
        <input type="hidden" name="code" value={code} />

        {err && <Alert>{err}</Alert>}
        {!err && resent?.info && <Alert kind="info">{resent.info}</Alert>}

        <Submit pending={pending}>{pending ? 'Comprobando…' : 'Entrar'}</Submit>

        <button type="button" onClick={resend} disabled={left > 0 || resending}
          className="self-center rounded-xl px-3 py-2 text-[15px] font-bold text-orbi disabled:text-muted">
          {resending ? 'Enviando…' : left > 0 ? `Pedir otro código en ${left} s` : 'Enviarme otro código'}
        </button>
      </form>
    </Frame>
  )
}
