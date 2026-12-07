# --- build stage: compile TypeScript and run the tests ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig*.json ./
RUN npm ci
COPY src ./src
COPY test ./test
RUN npm test && npm run build

# --- runtime stage: only the compiled CLI, no dev dependencies ---
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY --from=build /app/dist ./dist
USER node
ENTRYPOINT ["node", "dist/cli.js"]
CMD ["--help"]
