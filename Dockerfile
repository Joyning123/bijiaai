FROM node:22-alpine AS builder
WORKDIR /app

RUN apk upgrade --no-cache && apk add --no-cache openssl

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
ENV DATABASE_URL="file:/app/data/airadar.db"
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk upgrade --no-cache && apk add --no-cache openssl

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV HOME="/tmp"
ENV DATABASE_URL="file:/app/data/airadar.db"

COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=builder --chown=node:node /app/src ./src
COPY --from=builder --chown=node:node /app/scripts ./scripts
COPY --from=builder --chown=node:node /app/docker-entrypoint.sh ./docker-entrypoint.sh

RUN mkdir -p /app/data /app/.next/cache && chown -R node:node /app/data /app/.next/cache && chmod 0755 /app/docker-entrypoint.sh

USER node
EXPOSE 3000
ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
