FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder --chown=node:node /app/dist ./dist
RUN mkdir -p /app/public/generated /app/public/templates /app/public/fonts \
    && chown -R node:node /app/public

EXPOSE 8080

USER node

CMD ["node", "dist/src/main"]
