FROM node:22-alpine
WORKDIR /app
RUN corepack enable
# O app completo vive em imovken/ — a raiz do repo é uma cópia antiga
# incompleta (faltam src/ui e a maioria de src/pages, ex. TokenizationPage),
# por isso o build na raiz quebrava com UNRESOLVED_IMPORT.
COPY imovken/package.json imovken/pnpm-lock.yaml ./
RUN pnpm install --no-frozen-lockfile
COPY imovken/ ./
RUN pnpm build
ENV NODE_ENV=production DB_PATH=/data/imovken.db
VOLUME /data
EXPOSE 3000
CMD ["node", "server/index.ts"]
