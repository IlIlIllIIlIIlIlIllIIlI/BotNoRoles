FROM node:22-slim

# Install pnpm
RUN npm install -g pnpm@9

WORKDIR /app

# Copy workspace config
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json ./

# Copy libs
COPY lib/db/ lib/db/
COPY lib/api-zod/ lib/api-zod/
COPY lib/api-spec/ lib/api-spec/

# Copy api-server
COPY artifacts/api-server/ artifacts/api-server/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Build lib declarations (needed for tsc project references)
RUN pnpm --filter @workspace/db exec tsc -p tsconfig.json
RUN pnpm --filter @workspace/api-zod exec tsc -p tsconfig.json 2>/dev/null || true

# Build api-server
RUN pnpm --filter @workspace/api-server run build

EXPOSE 8080

CMD ["node", "--enable-source-maps", "/app/artifacts/api-server/dist/index.mjs"]
