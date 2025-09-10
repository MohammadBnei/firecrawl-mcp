FROM oven/bun:latest AS base

WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile

# Build (if your project has a build step, e.g., for transpilation)
# For many Bun projects, a separate build step isn't strictly necessary
# as Bun can run TypeScript directly.
FROM base AS builder
COPY . .
COPY --from=deps /app/node_modules ./node_modules
# If you had a build step, it would go here, e.g.:
# RUN bun run build

# Final stage
FROM base
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV PORT=8080
EXPOSE 8080

CMD ["bun", "run", "index.ts"]
