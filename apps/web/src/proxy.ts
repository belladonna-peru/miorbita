import { NextResponse, type NextRequest } from 'next/server'

/** Filtro rápido: sin cookie de sesión no se llega a las páginas privadas. La validación real ocurre en cada página. */
export function proxy(req: NextRequest) {
  if (!req.cookies.has('mo_session')) {
    const url = req.nextUrl.clone()
    url.pathname = '/entrar'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/inicio/:path*', '/bienvenida/:path*'] }
