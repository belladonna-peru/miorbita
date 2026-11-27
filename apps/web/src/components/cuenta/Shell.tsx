'use client'
import { A11yProvider } from '@/landing/lib/a11y'

export function CuentaShell({ children }: { children: React.ReactNode }) {
  return <A11yProvider>{children}</A11yProvider>
}
