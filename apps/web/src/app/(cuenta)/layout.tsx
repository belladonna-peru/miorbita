import { CuentaShell } from '@/components/cuenta/Shell'

export default function CuentaLayout({ children }: { children: React.ReactNode }) {
  return <CuentaShell>{children}</CuentaShell>
}
