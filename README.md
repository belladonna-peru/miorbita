# MiÓrbita

Muchas apps que te ayudan, en una sola: Orbi Finanzas, Orbi Rentas, Orbi Comercio, Orbi Familia y las que vienen.

## Estructura

```
miorbita/
├─ apps/
│  └─ web/              Next.js 16: la web pública, el registro y el inicio de cada persona
│     └─ src/
│        ├─ app/(sitio)/     /, /finanzas, /rentas, /comercio, /comercio/demo, /familia, /planes
│        ├─ app/(cuenta)/    /entrar, /entrar/codigo, /bienvenida, /inicio  (+ actions.ts)
│        ├─ app/(legal)/     /privacidad, /terminos  (borradores)
│        ├─ app/api/salud    chequeo de salud para Coolify
│        ├─ landing/         la landing (Orbi 3D, demos, planes) como componentes de cliente
│        └─ proxy.ts         bloquea /inicio y /bienvenida sin sesión
├─ packages/
│  ├─ db/               PostgreSQL + Drizzle: esquema "core" y migraciones
│  └─ auth/             códigos por correo, sesiones y activación de apps
├─ Dockerfile           imagen para Coolify (migra la base y arranca)
└─ .env.example         variables necesarias
```

Cada app nueva tendrá su propio esquema en la base (`fin`, `ren`, `com`, `fam`) y, cuando crezca, su propio servicio. Así, si una falla, las demás siguen.

## Las apps separadas

| App | Carpeta | En tu PC | Datos |
|---|---|---|---|
| MiÓrbita (portada, cuenta, inicio) | `apps/web` | http://localhost:3000 | PostgreSQL (pgAdmin) |
| Orbi Finanzas | `apps/finanzas` | http://localhost:3001 | En el propio equipo (PGlite), funciona sin internet |
| Orbi Rentas | `apps/rentas` | http://localhost:3002 | En el propio equipo (PGlite), funciona sin internet |
| Piezas compartidas | `packages/ui` | — | Botones, hojas, íconos, Orbi, formatos de soles y fechas |
| Programa de escritorio | `apps/escritorio` | `npm run escritorio` | Cada app guarda en `AppData\Roaming\MiOrbita` |

`npm run dev` levanta la web, Finanzas y Rentas a la vez. Solo una: `npm run finanzas` o `npm run rentas`.

### Orbi Rentas
- Vite + React + Tailwind. Su base de datos es **PGlite** (PostgreSQL dentro de la app), con el esquema `ren` y migraciones en `apps/rentas/migrations` que se aplican solas al abrir.
- Los datos viven en el equipo (no en pgAdmin) para que funcione sin internet. Cuando sincronicemos, el mismo esquema `ren` irá al servidor.
- Pruebas de la lógica de cobros: `npm test -w @miorbita/rentas`.
- Si cambias `apps/rentas/src/db/schema.ts`: `npm run db:generate -w @miorbita/rentas`.

### Orbi Finanzas
- Mismo armado que Rentas, con el esquema `fin` (migraciones en `apps/finanzas/migrations`).
- Anotar en 3 segundos: botón **+** (o tecla **N** en la PC). Entiende frases como «gasté 12 en menú con Yape» o «me pagaron 2500 de sueldo», escritas o dictadas (el dictado usa el reconocimiento de voz del navegador/Android; en el programa de escritorio se escribe).
- Cuentas por persona (tú y tu pareja), tarjetas con día de corte y pago, préstamos con cuotas y recordatorio por WhatsApp, metas, presupuesto por categoría, pagos fijos, y «¿Cómo te fue?» con consejos del mes.
- Pruebas: `npm test -w @miorbita/finanzas`. Si cambias el esquema: `npm run db:generate -w @miorbita/finanzas`.
- Android: igual que Rentas, cambiando `rentas` por `finanzas`.

### Programa de escritorio (Windows)
- `npm run escritorio` lo abre para probar.
- `npm run instalador` crea `apps/escritorio/salida/MiOrbita-Instalador-<versión>.exe`.
- **Actualizaciones:** sube el número de `version` en `apps/escritorio/package.json`, crea un token de GitHub (permiso *Contents: read and write* sobre el repo `belladonna-peru/miorbita-escritorio`, que debe ser **público** porque de ahí descargan los usuarios) y ejecuta:
  ```powershell
  $env:GH_TOKEN="tu-token"; npm run publicar -w @miorbita/escritorio
  ```
  Los programas instalados la descargan solos y se instala al reiniciar. Los datos no se tocan.

### Android (Orbi Rentas)
Necesitas Android Studio. La primera vez:
```powershell
cd apps\rentas
npx cap add android
```
Cada vez que cambies algo: `npm run android:preparar -w @miorbita/rentas` y luego `npm run android:abrir -w @miorbita/rentas` → en Android Studio, **Build → Build APK(s)**. Instalar el APK nuevo encima del anterior conserva los datos.

## Cómo entra una persona

1. Escribe su correo en `/entrar` y recibe un código de 6 números (vence en 10 min, 5 intentos, máximo 3 códigos cada 10 min).
2. Lo escribe o lo pega en `/entrar/codigo`. Si es nueva, la cuenta se crea sola.
3. En `/bienvenida` pone su nombre y elige apps y planes (llegan marcadas las que eligió en la web).
4. Entra a `/inicio`, donde ve sus apps y puede sumar más.

Seguridad: en la base solo se guardan hashes del código y del token de sesión (con `AUTH_SECRET` como pimienta). La cookie es `httpOnly`, `secure` en producción y `SameSite=Lax`.

## Desarrollo en tu PC (Windows)

Necesitas Node 22+ y PostgreSQL. La forma más simple de tener Postgres es Docker Desktop:

```powershell
docker run -d --name miorbita-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=miorbita -p 5432:5432 postgres:16
```

Luego, en la carpeta del proyecto:

```powershell
npm install
copy .env.example apps\web\.env.local
# Edita apps\web\.env.local y pon un AUTH_SECRET de 32+ caracteres
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/miorbita"; npm run db:migrate
npm run dev
```

Abre http://localhost:3000. Sin `RESEND_API_KEY`, el código de acceso aparece en la terminal donde corre `npm run dev`.

Si cambias el esquema (`packages/db/src/schema`), genera la migración con `npm run db:generate` y súbela con el código.

## Subir a la nube: VPS + Coolify + Cloudflare

### 1. El servidor
- Contrata un VPS con **Ubuntu 24.04**, mínimo **2 vCPU y 4 GB de RAM** (Coolify pide 2 GB, pero compilar Next.js y tener Postgres en el mismo servidor necesita más). Elige un centro de datos en la costa este de EE. UU. (Virginia o Nueva York): es lo más cercano a Lima en la mayoría de proveedores.
- Entra por SSH como root e instala Coolify:
  ```bash
  curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
  ```
- Abre `http://IP-DEL-VPS:8000` y crea tu usuario administrador **en ese momento** (el primero que entre se queda como dueño).

### 2. La base de datos
En Coolify: **+ New → Database → PostgreSQL 16**. Ponle de nombre `miorbita-db`, inicia el servicio y copia la **Postgres URL (internal)**. No la expongas a internet.

Activa **Backups** programados de esa base (diarios). Para guardarlos fuera del servidor, conecta un almacenamiento S3 (Cloudflare R2 sirve) en **Storages**.

### 3. La web
1. En Coolify: **Sources → GitHub App** y conecta la cuenta `belladonna-peru` con acceso al repo `miorbita`.
2. **+ New → Application →** el repo `belladonna-peru/miorbita`, rama `main`, **Build Pack: Dockerfile** (en la raíz). Puerto: `3000`.
3. En **Environment Variables** pega:
   - `DATABASE_URL` = la URL interna del paso 2
   - `AUTH_SECRET` = un texto aleatorio de 64 caracteres (`openssl rand -hex 32`)
   - `APP_URL` = `https://miorbita.com` (o la URL de prueba que te dé Coolify)
   - `RESEND_API_KEY` y `EMAIL_FROM` (paso 5)
   - `COOKIE_DOMAIN` = `.miorbita.com` cuando ya tengas el dominio
4. **Health check**: ruta `/api/salud`.
5. **Deploy**. Cada `git push` a `main` vuelve a desplegar solo. Al arrancar, el contenedor aplica las migraciones pendientes antes de abrir la web.

Mientras no tengas dominio, Coolify te da una URL de prueba (`*.sslip.io`) para probar todo.

### 4. El dominio (Cloudflare)
1. Compra `miorbita.com` en **Cloudflare Registrar** (precio de costo). Si eliges `.pe`, cómpralo en NIC.pe y cambia sus nameservers a los que te da Cloudflare.
2. En **DNS** de Cloudflare crea:
   - `A  @   IP-DEL-VPS`
   - `A  www IP-DEL-VPS`
   - `A  *   IP-DEL-VPS`  (para `tunegocio.miorbita.com`)
3. En Coolify, en la app, pon como dominios `https://miorbita.com,https://www.miorbita.com`. Coolify saca los certificados SSL solo.
4. Primero deja las nubes en **gris** (solo DNS) hasta que Coolify tenga el certificado. Después puedes pasarlas a **naranja** (proxy) y poner SSL/TLS en **Full (strict)**.
5. Los subdominios de cada negocio (`*.miorbita.com`) necesitan un certificado comodín con desafío DNS; lo configuramos cuando activemos las tiendas de Orbi Comercio.

### 5. El correo (Resend)
1. Crea una cuenta en resend.com y agrega el dominio `miorbita.com`.
2. Copia los registros DNS que te muestra (SPF, DKIM) en Cloudflare y espera a que diga **Verified**.
3. Crea una API key y ponla en Coolify como `RESEND_API_KEY`. `EMAIL_FROM` = `MiÓrbita <acceso@miorbita.com>`.

Sin dominio verificado, Resend solo deja enviar correos a tu propio correo: sirve para probar, no para usuarios reales.

## Lo que sigue
- Entrar con WhatsApp (requiere verificar la empresa en Meta).
- Pasarela de pagos para los planes (las pruebas de 14 días ya quedan registradas).
- Orbi Comercio y Orbi Familia, cada una con su esquema y sus pantallas.
- Sincronizar entre equipos (celular ↔ PC) cuando subamos a la nube.
- Textos legales definitivos (Ley 29733), Libro de Reclamaciones y RUC.
