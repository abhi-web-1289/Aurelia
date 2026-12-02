FROM node:22-slim AS base
RUN apt-get update -qq && \
    apt-get install -y -qq --no-install-recommends openssl ca-certificates && \
    rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN chown node:node /app


FROM base AS deps
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN --mount=type=cache,target=/home/node/.npm,uid=1000 \
    npm ci --ignore-scripts


FROM deps AS dev
COPY --chown=node:node . .
RUN mkdir -p .next && npx prisma generate
EXPOSE 3000
ENV HOSTNAME=0.0.0.0 PORT=3000
CMD ["sh", "-c", "npx prisma generate && npm run dev"]


FROM deps AS builder
COPY --chown=node:node . .
RUN npx prisma generate
ENV DOCKER_BUILD=true
RUN npm run build


FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
