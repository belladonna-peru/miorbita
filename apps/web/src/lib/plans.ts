import { APPS, APP_PLANS, planSlug, type AppId } from '@/landing/data/content'

export type PlanOption = { slug: string; name: string; monthly: number; for: string; best?: boolean }

export const LIVE_APPS = APPS.map((a) => ({
  id: a.id, name: a.name, short: a.short, color: a.color, ink: a.ink, tint: a.tint, solution: a.solution,
  plans: APP_PLANS.find((p) => p.id === a.id)!.tiers.map<PlanOption>((t) => ({ slug: planSlug(t), name: t.name, monthly: t.monthly, for: t.for, best: t.best })),
}))
export type LiveApp = (typeof LIVE_APPS)[number]

export const isAppId = (v: string): v is AppId => LIVE_APPS.some((a) => a.id === v)
export const isValidPlan = (app: string, plan: string) => LIVE_APPS.find((a) => a.id === app)?.plans.some((p) => p.slug === plan) ?? false

/** "fin:personal,ren:free" → { fin: 'personal', ren: 'free' }, descartando lo inválido. */
export function parsePick(raw: string | undefined | null): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of (raw ?? '').split(',')) {
    const [app, plan = 'free'] = part.split(':')
    if (app && isAppId(app) && isValidPlan(app, plan)) out[app] = plan
  }
  return out
}
