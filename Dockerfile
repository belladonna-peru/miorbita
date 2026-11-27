# MiÓrbita web — imagen para Coolify (o cualquier Docker).
# Build:  docker build -t miorbita-web .
# Run:    docker run -p 3000:3000 --env-file .env miorbita-web

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat

# 1) Recorta el monorepo a lo que necesita la web (mejor caché de capas).
FROM base AS pruner
WORKDIR /app
COPY . .
RUN npx --yes turbo@2.11.13 prune @miorbita/web --docker

# 2) Instala y compila.
FROM base AS builder
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN npm ci
COPY --from=pruner /app/out/full/ .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx turbo run build --filter=@miorbita/web

# 3) Dependencias mínimas para correr las migraciones al arrancar.
FROM base AS migrator
WORKDIR /migrator
RUN npm init -y > /dev/null && npm install --omit=dev drizzle-orm@0.45.4 pg@8.23.1

# 4) Imagen final: solo el servidor standalone de Next + migraciones.
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 MIGRATIONS_DIR=/app/migrator/migrations
RUN addgroup -S app -g 1001 && adduser -S app -u 1001 -G app
COPY --from=builder --chown=app:app /app/apps/web/.next/standalone ./
COPY --from=builder --chown=app:app /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=app:app /app/apps/web/public ./apps/web/public
COPY --from=migrator --chown=app:app /migrator/node_modules ./migrator/node_modules
COPY --from=builder --chown=app:app /app/packages/db/src/migrate.mjs ./migrator/migrate.mjs
COPY --from=builder --chown=app:app /app/packages/db/migrations ./migrator/migrations
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -qO- http://127.0.0.1:3000/api/salud || exit 1
CMD ["sh", "-c", "node migrator/migrate.mjs && exec node apps/web/server.js"]
