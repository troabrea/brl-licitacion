FROM node:22-bookworm-slim AS dependencies
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable pnpm && corepack install

FROM dependencies AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM dependencies AS production-dependencies
RUN pnpm install --prod --frozen-lockfile

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 poppler-utils tesseract-ocr tesseract-ocr-spa && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json server.mjs auth.mjs engine.js data.js expediente-data.js ./
COPY platform ./platform
COPY expediente/bases/ ./expediente/bases/
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
