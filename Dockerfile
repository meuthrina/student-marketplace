# File Dockerfile mendefinisikan multi-stage container image produksi Studance berbasis
# Node.js 24 Alpine dengan runtime non-root (least privilege) dan output standalone.
# Acuan: docs/arsitektur.md dan security/hardening-notes.md

# Stage 1: Dependencies installation (Node.js 24 LTS)
FROM node:26-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Stage 2: Application build
FROM node:26-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Nilai placeholder hanya dipakai saat build-time Next.js (tidak terbawa ke stage runner produksi)
# Aktifkan BUILD_STANDALONE=1 khusus pada stage builder untuk menghasilkan .next/standalone
RUN BUILD_STANDALONE=1 DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build" npm run build

# Stage 3: Production runner (Non-root least privilege)
FROM node:26-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
