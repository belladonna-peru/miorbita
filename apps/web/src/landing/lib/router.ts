'use client'
import { usePathname } from 'next/navigation'
import type { AppId } from '../data/content'

export type Route = 'inicio' | 'finanzas' | 'rentas' | 'comercio' | 'familia' | 'planes' | 'comercio-demo'

export const PATH_OF: Record<Route, string> = {
  inicio: '/', finanzas: '/finanzas', rentas: '/rentas', comercio: '/comercio',
  familia: '/familia', planes: '/planes', 'comercio-demo': '/comercio/demo',
}
export const ROUTE_OF_APP: Record<AppId, Route> = { fin: 'finanzas', ren: 'rentas', com: 'comercio', fam: 'familia' }
export const APP_OF_ROUTE: Partial<Record<Route, AppId>> = { finanzas: 'fin', rentas: 'ren', comercio: 'com', familia: 'fam' }

export function routeOf(pathname: string | null): Route {
  const p = (pathname ?? '/').replace(/\/+$/, '') || '/'
  return (Object.entries(PATH_OF).find(([, v]) => v === p)?.[0] as Route) ?? 'inicio'
}

/** Next registra aquí su router.push (ver LandingShell) para que go() funcione desde cualquier componente. */
let push: ((href: string) => void) | null = null
export const registerPush = (fn: (href: string) => void) => { push = fn }

export function useRoute(): Route {
  return routeOf(usePathname())
}

export function go(route: Route) {
  if (routeOf(window.location.pathname) === route) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
  const href = PATH_OF[route]
  if (push) push(href)
  else window.location.assign(href)
}

/** Lleva al registro. pick = elecciones { fin: 'personal', ren: 'free' }. */
export function enter(pick?: Record<string, string>) {
  const q = pick && Object.keys(pick).length ? `?pick=${Object.entries(pick).map(([a, p]) => `${a}:${p}`).join(',')}` : ''
  window.location.assign(`/entrar${q}`)
}
