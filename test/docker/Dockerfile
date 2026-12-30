FROM node:24.24.0-bookworm AS deps
ENV TZ=Europe/Warsaw NUXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1 SCARF_ANALYTICS=false
RUN mkdir -p /app /session && chown node:node /app /session
WORKDIR /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN --mount=type=cache,target=/home/node/.npm,uid=1000,gid=1000 npm ci --no-fund --no-audit --ignore-scripts
# Fetch the engine matching the locked Prisma release before disabling networking.
RUN node node_modules/@prisma/engines/scripts/postinstall.js && test -x node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=true DATABASE_URL=postgresql://tester@127.0.0.1:5432/wed
ENV npm_config_nodedir=/usr/local npm_config_offline=true
RUN --network=none npm rebuild

FROM deps AS suite
COPY --chown=node:node prisma.config.ts tsconfig.json swagger.js vitest.config.mjs ./
COPY --chown=node:node prisma/ ./prisma/
COPY --chown=node:node src/ ./src/
RUN --network=none npm run build
COPY --chown=node:node test/ ./test/
ENV NODE_ENV=test TEST_ISOLATED=1
