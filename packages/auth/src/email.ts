import { Resend } from 'resend'

const FROM = process.env.EMAIL_FROM ?? 'MiÓrbita <acceso@miorbita.com>'

/** Envía el código. Sin RESEND_API_KEY (desarrollo) lo muestra en la consola del servidor. */
export async function sendCodeEmail(to: string, code: string) {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.log(`\n[MiÓrbita] Código para ${to}: ${code}\n`)
    return
  }
  const resend = new Resend(key)
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: `${code} es tu código de MiÓrbita`,
    text: `Tu código para entrar a MiÓrbita es ${code}.\n\nVence en 10 minutos. Si no lo pediste, ignora este correo: nadie puede entrar sin él.`,
    html: html(code),
  })
  if (error) throw new Error(`No se pudo enviar el correo: ${error.message}`)
}

function html(code: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f6f3ee;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#14121f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:440px;background:#fff;border-radius:20px;padding:32px">
<tr><td style="font-size:15px;font-weight:700;letter-spacing:.02em">MiÓrbita</td></tr>
<tr><td style="padding-top:20px;font-size:16px;line-height:1.5">Hola, este es tu código para entrar:</td></tr>
<tr><td style="padding:20px 0;font-size:36px;font-weight:800;letter-spacing:.3em;font-family:Consolas,Menlo,monospace">${code}</td></tr>
<tr><td style="font-size:14px;line-height:1.5;color:#5b5868">Vence en 10 minutos. Si no lo pediste, ignora este correo: nadie puede entrar sin él.</td></tr>
</table></td></tr></table></body></html>`
}
