// Compila las apps y las copia dentro del programa de escritorio (carpeta apps-web).
import { execSync } from 'node:child_process'
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const escritorio = path.join(aqui, '..')
const raiz = path.join(escritorio, '..', '..')
const destino = path.join(escritorio, 'apps-web')

const APPS = [
  { id: 'rentas', paquete: '@miorbita/rentas', carpeta: 'apps/rentas/dist' },
  { id: 'finanzas', paquete: '@miorbita/finanzas', carpeta: 'apps/finanzas/dist' },
]

rmSync(destino, { recursive: true, force: true })
mkdirSync(destino, { recursive: true })
cpSync(path.join(escritorio, 'inicio'), path.join(destino, 'inicio'), { recursive: true })
// Fuentes de la marca, guardadas dentro del programa (sin descargar nada de internet).
const fuentes = path.join(destino, 'inicio', 'fuentes')
mkdirSync(fuentes, { recursive: true })
cpSync(path.join(raiz, 'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2'), path.join(fuentes, 'space-grotesk.woff2'))
cpSync(path.join(raiz, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'), path.join(fuentes, 'inter.woff2'))

for (const a of APPS) {
  console.log(`Compilando ${a.paquete}…`)
  execSync(`npm run build -w ${a.paquete}`, { cwd: raiz, stdio: 'inherit' })
  const origen = path.join(raiz, a.carpeta)
  if (!existsSync(origen)) throw new Error(`No se encontró ${origen}`)
  cpSync(origen, path.join(destino, a.id), { recursive: true })
}
console.log('Apps listas en apps-web/')
