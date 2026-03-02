FROM node:20-alpine AS builder
WORKDIR /app

# openssl — для Prisma
# python3, make, g++ — для node-gyp (bufferutil из GramJS)
RUN apk add --no-cache openssl python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

# ── Production stage ───────────────────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

RUN apk add --no-cache openssl python3 make g++

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY package*.json ./

RUN mkdir -p /app/sessions

EXPOSE 3001

# prisma db push вместо migrate deploy — не требует файлов миграций
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && node dist/main"]
