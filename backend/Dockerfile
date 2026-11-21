# ---- build stage ----
FROM node:20-alpine AS build
WORKDIR /app

# bcrypt and Puppeteer need native build tooling / shared libraries.
RUN apk add --no-cache python3 make g++ \
    chromium nss freetype harfbuzz ca-certificates ttf-freefont

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# ---- runtime stage ----
FROM node:20-alpine
WORKDIR /app

RUN apk add --no-cache \
    chromium nss freetype harfbuzz ca-certificates ttf-freefont \
    && addgroup -S nodejs && adduser -S -G nodejs nodejs

ENV NODE_ENV=production \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

COPY --from=build --chown=nodejs:nodejs /app /app

RUN npm prune --omit=dev

USER nodejs

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1

CMD ["node", "index.js"]
