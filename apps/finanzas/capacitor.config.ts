import type { CapacitorConfig } from '@capacitor/cli'

// App Android de Orbi Finanzas: usa la misma compilación web (carpeta dist).
const config: CapacitorConfig = {
  appId: 'pe.miorbita.finanzas',
  appName: 'Orbi Finanzas',
  webDir: 'dist',
  android: { backgroundColor: '#f6fbf8' },
}
export default config
