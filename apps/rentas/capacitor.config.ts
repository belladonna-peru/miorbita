import type { CapacitorConfig } from '@capacitor/cli'

// App Android de Orbi Rentas: usa la misma compilación web (carpeta dist).
const config: CapacitorConfig = {
  appId: 'pe.miorbita.rentas',
  appName: 'Orbi Rentas',
  webDir: 'dist',
  android: { backgroundColor: '#fffaf5' },
}
export default config
